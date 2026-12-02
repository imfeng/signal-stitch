# Functional Requirements

## Record Format and Validation

**REQ-1**: Handoff records must be 6-element arrays with structure `[1, asset, source, revision, timestamp, note]`.

**REQ-2**: Format version at index 0 must always be 1.

**REQ-3**: Asset, source, and note fields must be non-empty strings after whitespace trim, with no control characters (U+0000–U+001F, U+007F) or unpaired surrogates (U+D800–U+DFFF).

**REQ-4**: Revision field must be a safe integer between 1 and 999999 inclusive.

**REQ-5**: Timestamp field must be a Unix timestamp in milliseconds, a safe integer between 0 and 8,640,000,000,000,000.

**REQ-6**: Serialized JSON record must not exceed 200 bytes (UTF-8 encoded).

**REQ-7**: The note field is mandatory and cannot be empty; it describes the status or condition of the handoff.

## Audio Encoding and Decoding

**REQ-8**: Audio must be encoded as RIFF/WAVE PCM files with mono channel, 16-bit signed samples, and sample rate of 48 kHz on send and either 48 kHz or 44.1 kHz on receive.

**REQ-9**: Audio content must be AFSK-modulated at 1200 baud using 1200 Hz (mark) and 2200 Hz (space) frequencies.

**REQ-10**: Audio must be framed with a 4-byte sync pattern `[0x55, 0x55, 0xD3, 0x91]` for frame detection.

**REQ-11**: Frame body must include version byte (0x01), length byte, payload (0–200 bytes), SHA-256 digest, and CRC-16-CCITT.

**REQ-12**: SHA-256 digest must be computed over the frame body (version + length + payload) for payload integrity.

**REQ-13**: CRC-16-CCITT must be computed over the entire frame body for transport integrity detection.

**REQ-14**: Received audio must be demodulated using energy-detection filtering to recover frame bytes.

**REQ-15**: Received frames must pass CRC-16 validation; corruption is detected and reported.

**REQ-16**: Received payload digest must match computed SHA-256; mismatch indicates corruption and is reported.

**REQ-17**: Decoded payload must be valid UTF-8 and must parse as valid JSON representing a handoff record.

## Storage and Persistence

**REQ-18**: Records must be stored persistently in IndexedDB under database `signal-stitch`, object store `timeline`, with key `"records"`.

**REQ-19**: IndexedDB schema must auto-upgrade on first use to create the `timeline` object store.

**REQ-20**: Read and merge operations must be atomic within a single IndexedDB transaction; validation failure must abort the transaction with no partial writes.

**REQ-21**: Timestamps must be Unix milliseconds (Date.now() values) for record creation.

## Merge and Deduplication

**REQ-22**: Merge operations must validate all incoming records before proceeding; validation error must reject the entire merge.

**REQ-23**: Incoming records must be deduplicated against existing records using the canonical JSON representation (`JSON.stringify(record)`) as the key.

**REQ-24**: Identical records (by canonical JSON) must result in a single copy in the merged timeline; last write wins.

**REQ-25**: Records with the same asset ID and revision but different sources, timestamps, or notes must all be retained as conflicts.

**REQ-26**: Merged records must be sorted primarily by timestamp (descending, newest first) and secondarily by canonical JSON key (ascending) for deterministic ordering.

**REQ-27**: Merge must be order-independent; `merge(a, b) === merge(b, a)` for any inputs a and b.

**REQ-28**: Merge must be idempotent; `merge(result, []) === result` and `merge(result, result) === result`.

## Import and Export

**REQ-29**: Export must produce JSON with structure `{format: "signal-stitch/1", records: [...]}`; all records must be valid.

**REQ-30**: Import must accept JSON backup files with the correct format identifier and structure.

**REQ-31**: Import must validate all records before merging; invalid records must cause import to fail.

**REQ-32**: Reimporting an unchanged backup leaves the timeline intact.

## User Interface

**REQ-33**: Timeline display must show all handoff records sorted by timestamp (newest first).

**REQ-34**: Each timeline entry must display asset ID, revision, source, timestamp, and note.

**REQ-35**: Entries with same-asset same-revision conflicts must be displayed with conflict indicator (red highlighting).

**REQ-36**: Form inputs must include asset ID, source location, revision number, and note fields.

**REQ-37**: Form validation must show byte count of serialized JSON record and enforce 200-byte limit.

**REQ-38**: Composing a handoff must generate a WAV file, download it, and add the record to the timeline.

**REQ-39**: Receiving a WAV file (via file picker or drag-drop) must decode it, validate, merge into timeline, and display result or rejection reason.

**REQ-40**: Conflicts must be manually resolved by the operator (no automatic resolution); higher-revision records eventually supersede lower revisions.

## Offline and Caching

**REQ-41**: Service worker must pre-cache shell files (HTML, CSS, JS, samples) on installation.

**REQ-42**: Service worker must serve cached content for GET requests matching the app origin.

**REQ-43**: IndexedDB records must be accessible offline; no network required for local read/write.

**REQ-44**: Initial app load may require network to download shell; subsequent loads use cache.

## Cross-Tab Synchronization

**REQ-45**: Write operations must emit an "updated" message on the BroadcastChannel `"stitch-update"` to notify other tabs.

**REQ-46**: Other tabs listening on the same channel must receive the message and refresh their UI.

**REQ-47**: Tab refresh must re-read from IndexedDB and re-render the timeline.

**REQ-48**: Window focus event must also trigger a refresh to sync tabs when BroadcastChannel is unavailable.
