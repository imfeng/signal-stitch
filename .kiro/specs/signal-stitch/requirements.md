# Signal Stitch — Requirements

## Purpose
Offline static equipment handoff system for audio (WAV) equipment via checked compact UTF-8 JSON arrays. Enable mobile-friendly equipment tracking with deterministic validation.

## Core Requirements

### Data Format
- **Compact JSON array**: `[1, asset, source, revision, unixMilliseconds, note]`
- **Size limit**: ≤ 200 bytes per handoff record
- **Encoding**: UTF-8
- **Validation**: Checksums or signatures for integrity

### Asset Tracking
- **Per-asset versioning**: Positive integers only; exact repeats ignored
- **Conflict handling**: Same revision with conflicting data retained and flagged
- **No manual trust**: System does not infer trust relationships; all conflicts surfaced
- **Deterministic**: Identical inputs produce identical outputs

### Offline Capability
- Operates without network connectivity
- Static asset generation and caching
- Mobile layout support (responsive design)
- Shell cache for offline reload

### WAV Handling
- Support for valid WAV files
- Graceful handling of damaged/corrupted WAV files
- Sample files included for testing

### Backup & Import
- Atomic JSON import operations
- Conflict detection during import
- State consistency guarantee

## Acceptance Criteria
1. Handoff records fit within 200-byte limit
2. Revision conflicts are detected and flagged
3. Mobile layout renders correctly
4. Deterministic property tests pass
5. Valid and damaged WAV files handled gracefully
6. Atomic backup import succeeds or fails completely
