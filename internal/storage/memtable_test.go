package storage

import (
	"bytes"
	"errors"
	"fmt"
	"sync"
	"testing"
)

func TestMemTable_PutGetOverwrite(t *testing.T) {
	mt := NewMemTable()

	if err := mt.Put([]byte("user:2"), []byte("bob")); err != nil {
		t.Fatalf("Put user:2 failed: %v", err)
	}
	if err := mt.Put([]byte("user:1"), []byte("alice")); err != nil {
		t.Fatalf("Put user:1 failed: %v", err)
	}
	if err := mt.Put([]byte("user:1"), []byte("alice-v2")); err != nil {
		t.Fatalf("Overwrite user:1 failed: %v", err)
	}

	val, deleted, found := mt.Get([]byte("user:1"))
	if !found || deleted || !bytes.Equal(val, []byte("alice-v2")) {
		t.Fatalf("Get(user:1) = (%q, deleted=%v, found=%v), want (alice-v2, false, true)", val, deleted, found)
	}

	if mt.Len() != 2 {
		t.Fatalf("Len() = %d, want 2", mt.Len())
	}

	_, deleted, found = mt.Get([]byte("missing"))
	if found || deleted {
		t.Fatalf("Get(missing) = (deleted=%v, found=%v), want (false, false)", deleted, found)
	}
}

func TestMemTable_EmptyKeyRejected(t *testing.T) {
	mt := NewMemTable()

	if err := mt.Put(nil, []byte("v")); !errors.Is(err, ErrEmptyKey) {
		t.Fatalf("Put(nil) = %v, want ErrEmptyKey", err)
	}
	if err := mt.Delete([]byte{}); !errors.Is(err, ErrEmptyKey) {
		t.Fatalf("Delete(empty) = %v, want ErrEmptyKey", err)
	}
}

func TestMemTable_DeleteTombstoneSemantics(t *testing.T) {
	mt := NewMemTable()

	_ = mt.Put([]byte("k1"), []byte("val1"))
	if err := mt.Delete([]byte("k1")); err != nil {
		t.Fatalf("Delete(k1) failed: %v", err)
	}
	// Deleting a key not yet in MemTable must still write a tombstone to shadow SSTables.
	if err := mt.Delete([]byte("k-on-disk")); err != nil {
		t.Fatalf("Delete(k-on-disk) failed: %v", err)
	}

	for _, k := range []string{"k1", "k-on-disk"} {
		val, deleted, found := mt.Get([]byte(k))
		if !found || !deleted || val != nil {
			t.Fatalf("Get(%q) = (%v, deleted=%v, found=%v), want (nil, true, true)", k, val, deleted, found)
		}
	}

	// Re-inserting after delete should resurrect the key.
	_ = mt.Put([]byte("k1"), []byte("resurrected"))
	val, deleted, found := mt.Get([]byte("k1"))
	if !found || deleted || !bytes.Equal(val, []byte("resurrected")) {
		t.Fatalf("Get(k1) after resurrect = (%q, deleted=%v, found=%v)", val, deleted, found)
	}
}

func TestMemTable_SortedScanAndEntries(t *testing.T) {
	mt := NewMemTable()

	inputs := []string{"delta", "alpha", "charlie", "bravo", "echo"}
	for _, k := range inputs {
		_ = mt.Put([]byte(k), []byte("v-"+k))
	}
	_ = mt.Delete([]byte("charlie"))

	// Scan [bravo, echo) must return bravo and delta (skipping tombstone charlie, excluding echo).
	scanned := mt.Scan([]byte("bravo"), []byte("echo"))
	wantKeys := []string{"bravo", "delta"}
	if len(scanned) != len(wantKeys) {
		t.Fatalf("Scan returned %d entries, want %d", len(scanned), len(wantKeys))
	}
	for i, wk := range wantKeys {
		if string(scanned[i].Key) != wk {
			t.Errorf("scanned[%d].Key = %q, want %q", i, scanned[i].Key, wk)
		}
	}

	// Entries() must return all 5 keys in strict sorted order, including the charlie tombstone.
	all := mt.Entries()
	wantAll := []string{"alpha", "bravo", "charlie", "delta", "echo"}
	if len(all) != len(wantAll) {
		t.Fatalf("Entries() returned %d entries, want %d", len(all), len(wantAll))
	}
	for i, wk := range wantAll {
		if string(all[i].Key) != wk {
			t.Errorf("all[%d].Key = %q, want %q", i, all[i].Key, wk)
		}
	}
	if !all[2].Deleted {
		t.Errorf("expected charlie entry to have Deleted=true")
	}
}

func TestMemTable_DefensiveCopyIsolation(t *testing.T) {
	mt := NewMemTable()

	key := []byte("mutable-key")
	val := []byte("original-val")
	_ = mt.Put(key, val)

	// Mutate caller slices after Put.
	key[0] = 'X'
	val[0] = 'Y'

	got, deleted, found := mt.Get([]byte("mutable-key"))
	if !found || deleted || !bytes.Equal(got, []byte("original-val")) {
		t.Fatalf("caller mutation leaked into MemTable: got %q", got)
	}

	// Mutate returned slice and confirm MemTable stays intact.
	got[0] = 'Z'
	gotAgain, _, _ := mt.Get([]byte("mutable-key"))
	if !bytes.Equal(gotAgain, []byte("original-val")) {
		t.Fatalf("returned slice mutation leaked into MemTable: got %q", gotAgain)
	}
}

func TestMemTable_SizeBytesTracking(t *testing.T) {
	mt := NewMemTable()

	_ = mt.Put([]byte("k1"), []byte("1234")) // 2 + 4 = 6
	if mt.SizeBytes() != 6 {
		t.Fatalf("SizeBytes = %d, want 6", mt.SizeBytes())
	}

	_ = mt.Put([]byte("k1"), []byte("12345678")) // 2 + 8 = 10
	if mt.SizeBytes() != 10 {
		t.Fatalf("SizeBytes after overwrite = %d, want 10", mt.SizeBytes())
	}

	_ = mt.Delete([]byte("k1")) // 2 + 0 = 2
	if mt.SizeBytes() != 2 {
		t.Fatalf("SizeBytes after delete = %d, want 2", mt.SizeBytes())
	}
}

func TestMemTable_ConcurrentReadWrite(t *testing.T) {
	mt := NewMemTable()

	const writers = 8
	const keysPerWriter = 50
	var wg sync.WaitGroup

	// Concurrent writers
	for w := 0; w < writers; w++ {
		wg.Add(1)
		go func(id int) {
			defer wg.Done()
			for i := 0; i < keysPerWriter; i++ {
				k := []byte(fmt.Sprintf("w%02d-k%03d", id, i))
				v := []byte(fmt.Sprintf("val-%d-%d", id, i))
				if err := mt.Put(k, v); err != nil {
					t.Errorf("Put failed: %v", err)
				}
			}
		}(w)
	}

	// Concurrent readers & scanners exercising RWMutex under -race
	for r := 0; r < 4; r++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < 40; i++ {
				_, _, _ = mt.Get([]byte(fmt.Sprintf("w00-k%03d", i)))
				_ = mt.Scan(nil, nil)
			}
		}()
	}

	wg.Wait()

	if mt.Len() != writers*keysPerWriter {
		t.Fatalf("Len() = %d, want %d", mt.Len(), writers*keysPerWriter)
	}
}
