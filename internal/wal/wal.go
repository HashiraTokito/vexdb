package wal

import (
	"bufio"
	"encoding/binary"
	"errors"
	"fmt"
	"hash/crc32"
	"io"
	"os"
	"sync"
)

// OpType identifies the mutation type stored in a WAL record.
type OpType byte

const (
	// OpPut represents a key-value insert or update.
	OpPut OpType = 1
	// OpDelete represents a tombstone marking a key as deleted.
	OpDelete OpType = 2

	// headerSize is the fixed binary header size per WAL frame:
	// CRC32 (4B) + Op (1B) + KeyLen (4B) + ValLen (4B) = 13 bytes.
	headerSize = 13
)

var (
	// ErrEmptyKey is returned when attempting to log a record with an empty key.
	ErrEmptyKey = errors.New("wal: key cannot be empty")
	// ErrCorruptedRecord is returned when a WAL frame fails CRC32 or op validation.
	ErrCorruptedRecord = errors.New("wal: corrupted record detected")
)

// Record represents a single decoded mutation from the Write-Ahead Log.
type Record struct {
	Op    OpType
	Key   []byte
	Value []byte
}

// WAL is an append-only, crash-safe Write-Ahead Log protected by CRC32 checksums.
//
// On-disk binary frame layout (Little-Endian):
//
//	+------------+---------+------------+------------+-----------+-------------+
//	| CRC32 (4B) | Op (1B) | KeyLen(4B) | ValLen(4B) | Key Bytes | Value Bytes |
//	+------------+---------+------------+------------+-----------+-------------+
//
// The CRC32 checksum covers all bytes following the checksum field:
// [Op | KeyLen | ValLen | Key | Value].
type WAL struct {
	mu   sync.Mutex
	file *os.File
	path string
}

// Open opens an existing WAL file at path or creates a new one if it does not exist.
func Open(path string) (*WAL, error) {
	f, err := os.OpenFile(path, os.O_CREATE|os.O_RDWR|os.O_APPEND, 0o644)
	if err != nil {
		return nil, fmt.Errorf("wal: open %q: %w", path, err)
	}
	return &WAL{
		file: f,
		path: path,
	}, nil
}

// Append durably appends a Put(key, value) record to the WAL and syncs to disk.
func (w *WAL) Append(key, value []byte) error {
	return w.appendRecord(OpPut, key, value)
}

// AppendDelete durably appends a Delete(key) tombstone record to the WAL and syncs to disk.
func (w *WAL) AppendDelete(key []byte) error {
	return w.appendRecord(OpDelete, key, nil)
}

func (w *WAL) appendRecord(op OpType, key, value []byte) error {
	if len(key) == 0 {
		return ErrEmptyKey
	}

	frame := encodeRecord(op, key, value)

	w.mu.Lock()
	defer w.mu.Unlock()

	if _, err := w.file.Write(frame); err != nil {
		return fmt.Errorf("wal: write frame: %w", err)
	}
	if err := w.file.Sync(); err != nil {
		return fmt.Errorf("wal: fsync: %w", err)
	}
	return nil
}

// Recover replays all valid records from the WAL in append order.
//
// If a partial/truncated tail record is encountered (e.g., due to a crash mid-write),
// Recover safely truncates the WAL back to the last valid record boundary and returns
// all committed records. If a complete frame fails CRC32 verification, ErrCorruptedRecord
// is returned.
func (w *WAL) Recover() ([]Record, error) {
	w.mu.Lock()
	defer w.mu.Unlock()

	rf, err := os.Open(w.path)
	if err != nil {
		return nil, fmt.Errorf("wal: open for recovery: %w", err)
	}

	reader := bufio.NewReader(rf)
	var records []Record
	var validOffset int64
	truncatedTail := false

	var header [headerSize]byte
	for {
		_, err := io.ReadFull(reader, header[:])
		if err == io.EOF {
			break
		}
		if err == io.ErrUnexpectedEOF {
			truncatedTail = true
			break
		}
		if err != nil {
			_ = rf.Close()
			return nil, fmt.Errorf("wal: read header at offset %d: %w", validOffset, err)
		}

		expectedCRC := binary.LittleEndian.Uint32(header[0:4])
		op := OpType(header[4])
		keyLen := binary.LittleEndian.Uint32(header[5:9])
		valLen := binary.LittleEndian.Uint32(header[9:13])

		if op != OpPut && op != OpDelete {
			_ = rf.Close()
			return nil, fmt.Errorf("%w: unknown op %d at offset %d", ErrCorruptedRecord, op, validOffset)
		}

		payloadLen := uint64(keyLen) + uint64(valLen)
		payload := make([]byte, payloadLen)
		if _, err := io.ReadFull(reader, payload); err != nil {
			if err == io.EOF || err == io.ErrUnexpectedEOF {
				truncatedTail = true
				break
			}
			_ = rf.Close()
			return nil, fmt.Errorf("wal: read payload at offset %d: %w", validOffset, err)
		}

		crc := crc32.NewIEEE()
		_, _ = crc.Write(header[4:headerSize])
		_, _ = crc.Write(payload)
		if crc.Sum32() != expectedCRC {
			_ = rf.Close()
			return nil, fmt.Errorf("%w: checksum mismatch at offset %d", ErrCorruptedRecord, validOffset)
		}

		key := make([]byte, keyLen)
		copy(key, payload[:keyLen])

		var val []byte
		if valLen > 0 {
			val = make([]byte, valLen)
			copy(val, payload[keyLen:])
		}

		records = append(records, Record{
			Op:    op,
			Key:   key,
			Value: val,
		})
		validOffset += int64(headerSize) + int64(payloadLen)
	}

	if err := rf.Close(); err != nil {
		return nil, fmt.Errorf("wal: close recovery reader: %w", err)
	}

	if truncatedTail {
		if err := w.file.Truncate(validOffset); err != nil {
			return nil, fmt.Errorf("wal: truncate partial tail at offset %d: %w", validOffset, err)
		}
		if err := w.file.Sync(); err != nil {
			return nil, fmt.Errorf("wal: fsync after truncate: %w", err)
		}
	}

	return records, nil
}

// Close flushes and closes the underlying WAL file.
func (w *WAL) Close() error {
	w.mu.Lock()
	defer w.mu.Unlock()

	if err := w.file.Sync(); err != nil {
		_ = w.file.Close()
		return fmt.Errorf("wal: sync on close: %w", err)
	}
	return w.file.Close()
}

func encodeRecord(op OpType, key, value []byte) []byte {
	keyLen := uint32(len(key))
	valLen := uint32(len(value))
	frame := make([]byte, headerSize+len(key)+len(value))

	frame[4] = byte(op)
	binary.LittleEndian.PutUint32(frame[5:9], keyLen)
	binary.LittleEndian.PutUint32(frame[9:13], valLen)
	copy(frame[headerSize:headerSize+len(key)], key)
	copy(frame[headerSize+len(key):], value)

	checksum := crc32.ChecksumIEEE(frame[4:])
	binary.LittleEndian.PutUint32(frame[0:4], checksum)
	return frame
}
