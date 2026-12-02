# Signal Stitch design

## Data Flow

### Sending (Compose)

```
User input (asset, source, revision, note)
  ↓ [validate]
Handoff record [1, asset, source, revision, timestamp, note]
  ↓ [JSON.stringify]
JSON text
  ↓ [codec.encode]
WAV file (RIFF + PCM + AFSK modulation)
  ↓ [download]
User's Downloads folder
```

### Receiving (Receive)

```
WAV file (selected or dropped)
  ↓ [codec.decode]
JSON text + metadata (rate, CRC)
  ↓ [JSON.parse + validate]
Handoff record
  ↓ [updateTimeline]
IndexedDB (atomic merge)
  ↓ [render]
UI timeline with conflict markers
```

### Synchronization

```
Tab 1: updateTimeline([record])
  ↓ [IndexedDB write]
Database updated
  ↓ [BroadcastChannel "updated"]
Tab 2: receives message
  ↓ [refresh]
Read from IndexedDB
  ↓ [render]
UI synced
```

## Offline Operation

1. **Initial load**: Browser downloads shell files, service worker caches
2. **Compose & Receive**: All local (IndexedDB, codec, no network)
3. **Import/Export**: File I/O, no network required
4. **Samples**: Both bundled WAVs are cached with the shell.

**Cache expiry**: Manual; deploy new version with updated cache name to invalidate

## Static Deployment

No backend required:
- All logic runs in browser
- IndexedDB provides local persistence
- Service worker enables offline use
- No server-side storage, authentication, or processing
- Handoffs transferred via WAV files or backup JSON files

The `merge(existing, incoming)` function implements deterministic, order-independent deduplication and ordering.

### Algorithm Steps

1. **Validate incoming**: Map `validate()` over all incoming records; throws on first error
2. **Build canonical map**: Create Map keyed by `JSON.stringify(record)` for each existing record
3. **Merge incoming**: For each validated incoming record, add to map (last write wins if key exists)
4. **Sort records**: Extract array from map and sort by `order(a, b)` comparator
5. **Return**: Sorted array with duplicates removed

#
