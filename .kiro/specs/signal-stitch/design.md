# Signal Stitch — Design

## Architecture

### Data Model
```
Handoff Record: [version, asset, source, revision, timestamp, note]
- version: 1 (format version)
- asset: string (equipment identifier)
- source: string (originating location/system)
- revision: positive integer (version of asset state)
- timestamp: unix milliseconds (when recorded)
- note: string (optional metadata/notes)
```

### Core Components

#### 1. Handoff Engine
- **Responsibility**: Parse, validate, and store handoff records
- **Input**: WAV file or JSON array
- **Output**: Atomic state update or conflict report
- **Determinism**: Sorting and normalization before processing

#### 2. Conflict Detector
- **Same revision, different data**: Flag as conflict (retain both + metadata)
- **Exact repeats**: Silently deduplicate
- **No manual trust**: Report all conflicts to operator

#### 3. Offline Cache
- **Shell script**: Pre-computed JSON + loader
- **Mobile layout**: CSS responsive grid for asset list
- **Local storage**: Browser-safe persistence when online restored

#### 4. WAV Handler
- **Valid files**: Extract metadata (optional) or embed as base64 reference
- **Damaged files**: Log corruption, skip processing, preserve record of attempt
- **Sample files**: Included in test/fixtures/

#### 5. Atomic Importer
- **Transaction**: Read JSON, validate structure, merge state
- **Rollback**: On any error, revert to prior state
- **Verification**: Post-import consistency check

### File Structure
```
signal-stitch/
├── public/
│   ├── index.html          (mobile-responsive UI)
│   ├── app.js              (handoff logic)
│   └── cache-loader.sh     (offline shell cache)
├── src/
│   ├── handoff.js          (core engine)
│   ├── conflict.js         (conflict detection)
│   ├── importer.js         (atomic import)
│   └── wav-handler.js      (WAV validation)
├── test/
│   ├── acceptance.cjs      (acceptance tests)
│   ├── deterministic.cjs   (property tests)
│   └── fixtures/           (sample WAV + JSON)
├── .kiro/
│   ├── specs/signal-stitch/
│   │   ├── requirements.md
│   │   ├── design.md
│   │   └── tasks.md
│   ├── steering/handoff.md
│   └── hooks/test.json
└── package.json
```

## Determinism
- **Sorting**: Assets always sorted alphabetically before processing
- **Normalization**: Whitespace, encoding, timestamps rounded to milliseconds
- **Hashing**: Handoff records hashed for idempotence check
- **Tests**: Property-based using fast-check or similar

## Security
- **Checksums**: Optional; handoff record integrity verified on import
- **No auth**: This is an offline system; operator assumes responsibility
- **Data exposure**: Backups treated as sensitive (location-based WAV records)
