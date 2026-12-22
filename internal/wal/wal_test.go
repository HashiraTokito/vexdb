package wal

import (
	"bytes"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sync"
	"testing"
)

func TestWAL_AppendAndRecover(t *testing.T) {
	path := filepath.Join(t.TempDir(), "test.wal")

	w, err := Open(path)
	if err != nil {
		t.Fatalf("Open failed: %v", err)
	}

	if err := w.Append([]byte("user:1"), []byte("alice")); err != nil {
		t.Fatalf("Append 1 failed: %v", err)
	}
	if err := w.Append([]byte("user:2"), []byte("bob")); err != nil {
		t.Fatalf("Append 2 failed: %v", err)
	}
	if err := w.AppendDelete([]byte("user:1")); err != nil {
		t.Fatalf("AppendDelete failed: %v", err)
	}
	if err := w.Close(); err != nil {
		t.Fatalf("Close failed: %v", err)
	}

	reopened, err := Open(path)
	if err != nil {
		t.Fatalf("Reopen failed: %v", err)
	}
	defer reopened.Close()

	records, err := reopened.Recover()
	if err != nil {
		t.Fatalf("Recover failed: %v", err)
	}

	want := []Record{
		{Op: OpPut, Key: []byte("user:1"), Value: []byte("alice")},
		{Op: OpPut, Key: []byte("user:2"), Value: []byte("bob")},
		{Op: OpDelete, Key: []byte("user:1"), Value: nil},
	}

	if len(records) != len(want) {
		t.Fatalf("got %d records, want %d", len(records), len(want))
	}
	for i := range want {
		if records[i].Op != want[i].Op {
			t.Errorf("record[%d].Op = %d, want %d", i, records[i].Op, want[i].Op)
		}
		if !bytes.Equal(records[i].Key, want[i].Key) {
			t.Errorf("record[%d].Key = %q, want %q", i, records[i].Key, want[i].Key)
		}
		if !bytes.Equal(records[i].Value, want[i].Value) {
			t.Errorf("record[%d].Value = %q, want %q", i, records[i].Value, want[i].Value)
		}
	}
}

func TestWAL_EmptyRecovery(t *testing.T) {
	path := filepath.Join(t.TempDir(), "empty.wal")

	w, err := Open(path)
	if err != nil {
		t.Fatalf("Open failed: %v", err)
	}
	defer w.Close()

	records, err := w.Recover()
	if err != nil {
		t.Fatalf("Recover on empty WAL failed: %v", err)
	}
	if len(records) != 0 {
		t.Fatalf("got %d records, want 0", len(records))
	}
}

func TestWAL_EmptyKeyRejected(t *testing.T) {
	path := filepath.Join(t.TempDir(), "emptykey.wal")

	w, err := Open(path)
	if err != nil {
		t.Fatalf("Open failed: %v", err)
	}
	defer w.Close()

	if err := w.Append(nil, []byte("val")); !errors.Is(err, ErrEmptyKey) {
		t.Fatalf("Append(nil) error = %v, want ErrEmptyKey", err)
	}
	if err := w.AppendDelete([]byte{}); !errors.Is(err, ErrEmptyKey) {
		t.Fatalf("AppendDelete(empty) error = %v, want ErrEmptyKey", err)
	}
}

func TestWAL_DetectsCRC32Corruption(t *testing.T) {
	path := filepath.Join(t.TempDir(), "corrupt.wal")

	w, err := Open(path)
	if err != nil {
		t.Fatalf("Open failed: %v", err)
	}
	if err := w.Append([]byte("alpha"), []byte("payload-one")); err != nil {
		t.Fatalf("Append failed: %v", err)
	}
	if err := w.Close(); err != nil {
		t.Fatalf("Close failed: %v", err)
	}

	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("ReadFile failed: %v", err)
	}
	// Flip a bit in the last byte of the payload to simulate disk corruption.
	data[len(data)-1] ^= 0xFF
	if err := os.WriteFile(path, data, 0o644); err != nil {
		t.Fatalf("WriteFile failed: %v", err)
	}

	reopened, err := Open(path)
	if err != nil {
		t.Fatalf("Reopen failed: %v", err)
	}
	defer reopened.Close()

	_, err = reopened.Recover()
	if !errors.Is(err, ErrCorruptedRecord) {
		t.Fatalf("Recover error = %v, want ErrCorruptedRecord", err)
	}
}

func TestWAL_CrashRecoveryTruncatedTail(t *testing.T) {
	path := filepath.Join(t.TempDir(), "crash.wal")

	w, err := Open(path)
	if err != nil {
		t.Fatalf("Open failed: %v", err)
	}
	if err := w.Append([]byte("k1"), []byte("v1")); err != nil {
		t.Fatalf("Append 1 failed: %v", err)
	}
	if err := w.Append([]byte("k2"), []byte("v2")); err != nil {
		t.Fatalf("Append 2 failed: %v", err)
	}
	if err := w.Close(); err != nil {
		t.Fatalf("Close failed: %v", err)
	}

	// Simulate a SIGKILL mid-write by appending half of a valid 3rd frame.
	partialFrame := encodeRecord(OpPut, []byte("k3"), []byte("uncommitted-value"))
	truncated := partialFrame[:len(partialFrame)-6]

	f, err := os.OpenFile(path, os.O_WRONLY|os.O_APPEND, 0o644)
	if err != nil {
		t.Fatalf("OpenFile for tail injection failed: %v", err)
	}
	if _, err := f.Write(truncated); err != nil {
		_ = f.Close()
		t.Fatalf("Write truncated frame failed: %v", err)
	}
	if err := f.Close(); err != nil {
		t.Fatalf("Close after tail injection failed: %v", err)
	}

	reopened, err := Open(path)
	if err != nil {
		t.Fatalf("Reopen failed: %v", err)
	}
	defer reopened.Close()

	records, err := reopened.Recover()
	if err != nil {
		t.Fatalf("Recover after crash failed: %v", err)
	}
	if len(records) != 2 {
		t.Fatalf("got %d recovered records, want 2", len(records))
	}

	// Verify WAL is healthy for subsequent writes after truncating the partial tail.
	if err := reopened.Append([]byte("k3"), []byte("recovered-ok")); err != nil {
		t.Fatalf("Append after recovery failed: %v", err)
	}
	recordsAfter, err := reopened.Recover()
	if err != nil {
		t.Fatalf("Second Recover failed: %v", err)
	}
	if len(recordsAfter) != 3 {
		t.Fatalf("got %d records after new append, want 3", len(recordsAfter))
	}
	if !bytes.Equal(recordsAfter[2].Value, []byte("recovered-ok")) {
		t.Errorf("record[2].Value = %q, want %q", recordsAfter[2].Value, "recovered-ok")
	}
}

func TestWAL_ConcurrentAppends(t *testing.T) {
	path := filepath.Join(t.TempDir(), "concurrent.wal")

	w, err := Open(path)
	if err != nil {
		t.Fatalf("Open failed: %v", err)
	}
	defer w.Close()

	const workers = 10
	const perWorker = 20

	var wg sync.WaitGroup
	errCh := make(chan error, workers*perWorker)

	for id := 0; id < workers; id++ {
		wg.Add(1)
		go func(workerID int) {
			defer wg.Done()
			for i := 0; i < perWorker; i++ {
				k := []byte(fmt.Sprintf("w%d-k%d", workerID, i))
				v := []byte(fmt.Sprintf("val-%d-%d", workerID, i))
				if err := w.Append(k, v); err != nil {
					errCh <- err
					return
				}
			}
		}(id)
	}
	wg.Wait()
	close(errCh)

	for err := range errCh {
		t.Fatalf("concurrent Append failed: %v", err)
	}

	records, err := w.Recover()
	if err != nil {
		t.Fatalf("Recover failed: %v", err)
	}
	if len(records) != workers*perWorker {
		t.Fatalf("got %d records, want %d", len(records), workers*perWorker)
	}
}
