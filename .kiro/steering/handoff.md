---
inclusion: always
---
# Handoff engineering rules

## Encoding pipeline

```
Text (UTF-8 string)
  → TextEncoder.encode() [validate <= 200 bytes]
  → makeFrame() [add sync, version, length, payload, SHA-256, CRC-16]
  → modulate() [AFSK 1200 baud, 1200/2200 Hz]
  → writeWav() [RIFF/WAVE PCM container]
  → Uint8Array (downloadable WAV file)
```

Preserve the independent reference encoder in tests. Treat equipment, source and status as untrusted text. CRC and SHA-256 establish integrity. Verify the operator separately.

## Merge rules

1. **Validate incoming**: Map `validate()` over all incoming records; throws on first error
2. **Build canonical map**: Create Map keyed by `JSON.stringify(record)` for each existing record
3. **Merge incoming**: For each validated incoming record, add to map (last write wins if key exists)
4. **Sort records**: Extract array from map and sort by `order(a, b)` comparator
5. **Return**: Sorted array with duplicates removed

Keep validation and persistence atomic. Run npm test on edits and the full channel matrix when codec behavior changes.
