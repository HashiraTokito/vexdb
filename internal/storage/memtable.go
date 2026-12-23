package storage

import (
	"bytes"
	"errors"
	"math/rand"
	"sync"
	"time"
)

const (
	// maxLevel is the maximum height of the SkipList tower (supports millions of keys cleanly).
	maxLevel = 16
	// skipProbability controls level promotion probability (p = 0.25 balances memory vs. O(log n) speed).
	skipProbability = 0.25
)

// ErrEmptyKey is returned when attempting to Put or Delete an empty key.
var ErrEmptyKey = errors.New("storage: key cannot be empty")

// Entry represents a single key-value entry stored in the MemTable.
// When Deleted is true, the entry is an LSM tombstone shadowing older SSTable values.
type Entry struct {
	Key     []byte
	Value   []byte
	Deleted bool
}

type skipNode struct {
	key     []byte
	value   []byte
	deleted bool
	forward []*skipNode
}

// MemTable is a concurrency-safe, sorted in-memory write buffer backed by a SkipList.
// Keys are ordered lexicographically via bytes.Compare so range scans and SSTable flushes
// execute in a single O(n) pass along level 0.
type MemTable struct {
	mu        sync.RWMutex
	head      *skipNode
	level     int
	count     int
	sizeBytes int64
	rng       *rand.Rand
}

// NewMemTable creates a new empty SkipList-backed MemTable.
func NewMemTable() *MemTable {
	return &MemTable{
		head:  &skipNode{forward: make([]*skipNode, maxLevel)},
		level: 1,
		rng:   rand.New(rand.NewSource(time.Now().UnixNano())),
	}
}

// Put inserts or overwrites key with value in the MemTable.
func (m *MemTable) Put(key, value []byte) error {
	if len(key) == 0 {
		return ErrEmptyKey
	}
	k := cloneBytes(key)
	v := cloneBytes(value)

	m.mu.Lock()
	defer m.mu.Unlock()

	m.upsertLocked(k, v, false)
	return nil
}

// Delete records a tombstone for key so lookups do not fall through to older SSTables.
func (m *MemTable) Delete(key []byte) error {
	if len(key) == 0 {
		return ErrEmptyKey
	}
	k := cloneBytes(key)

	m.mu.Lock()
	defer m.mu.Unlock()

	m.upsertLocked(k, nil, true)
	return nil
}

func (m *MemTable) upsertLocked(key, value []byte, deleted bool) {
	var update [maxLevel]*skipNode
	curr := m.head

	for i := m.level - 1; i >= 0; i-- {
		for curr.forward[i] != nil && bytes.Compare(curr.forward[i].key, key) < 0 {
			curr = curr.forward[i]
		}
		update[i] = curr
	}

	next := curr.forward[0]
	if next != nil && bytes.Equal(next.key, key) {
		m.sizeBytes -= int64(len(next.value))
		m.sizeBytes += int64(len(value))
		next.value = value
		next.deleted = deleted
		return
	}

	lvl := m.randomLevelLocked()
	if lvl > m.level {
		for i := m.level; i < lvl; i++ {
			update[i] = m.head
		}
		m.level = lvl
	}

	node := &skipNode{
		key:     key,
		value:   value,
		deleted: deleted,
		forward: make([]*skipNode, lvl),
	}
	for i := 0; i < lvl; i++ {
		node.forward[i] = update[i].forward[i]
		update[i].forward[i] = node
	}

	m.count++
	m.sizeBytes += int64(len(key) + len(value))
}

// Get looks up key in the MemTable.
//
// Return semantics:
//   - (val, false, true): key exists with live value val.
//   - (nil, true, true):  key was explicitly deleted (tombstone); caller should NOT check SSTables.
//   - (nil, false, false): key is absent from MemTable; caller may fall through to SSTables.
func (m *MemTable) Get(key []byte) (value []byte, deleted bool, found bool) {
	if len(key) == 0 {
		return nil, false, false
	}

	m.mu.RLock()
	defer m.mu.RUnlock()

	curr := m.head
	for i := m.level - 1; i >= 0; i-- {
		for curr.forward[i] != nil && bytes.Compare(curr.forward[i].key, key) < 0 {
			curr = curr.forward[i]
		}
	}

	next := curr.forward[0]
	if next != nil && bytes.Equal(next.key, key) {
		if next.deleted {
			return nil, true, true
		}
		return cloneBytes(next.value), false, true
	}
	return nil, false, false
}

// Scan returns all live (non-deleted) entries in sorted order where startKey <= key < endKey.
// Passing nil for startKey scans from the smallest key; passing nil for endKey scans to the end.
func (m *MemTable) Scan(startKey, endKey []byte) []Entry {
	m.mu.RLock()
	defer m.mu.RUnlock()

	curr := m.head
	if len(startKey) > 0 {
		for i := m.level - 1; i >= 0; i-- {
			for curr.forward[i] != nil && bytes.Compare(curr.forward[i].key, startKey) < 0 {
				curr = curr.forward[i]
			}
		}
	}

	var results []Entry
	for node := curr.forward[0]; node != nil; node = node.forward[0] {
		if len(endKey) > 0 && bytes.Compare(node.key, endKey) >= 0 {
			break
		}
		if node.deleted {
			continue
		}
		results = append(results, Entry{
			Key:     cloneBytes(node.key),
			Value:   cloneBytes(node.value),
			Deleted: false,
		})
	}
	return results
}

// Entries returns all entries in sorted key order, including tombstones,
// for flushing a frozen MemTable into an immutable SSTable.
func (m *MemTable) Entries() []Entry {
	m.mu.RLock()
	defer m.mu.RUnlock()

	out := make([]Entry, 0, m.count)
	for node := m.head.forward[0]; node != nil; node = node.forward[0] {
		out = append(out, Entry{
			Key:     cloneBytes(node.key),
			Value:   cloneBytes(node.value),
			Deleted: node.deleted,
		})
	}
	return out
}

// Len returns the total number of distinct keys stored in the MemTable (including tombstones).
func (m *MemTable) Len() int {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return m.count
}

// SizeBytes returns the approximate payload size in bytes of keys and values in the MemTable.
func (m *MemTable) SizeBytes() int64 {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return m.sizeBytes
}

func (m *MemTable) randomLevelLocked() int {
	lvl := 1
	for lvl < maxLevel && m.rng.Float64() < skipProbability {
		lvl++
	}
	return lvl
}

func cloneBytes(b []byte) []byte {
	if b == nil {
		return nil
	}
	out := make([]byte, len(b))
	copy(out, b)
	return out
}
