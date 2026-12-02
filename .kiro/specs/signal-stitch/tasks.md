# Signal Stitch — Implementation Tasks

## Phase 1: Core Engine (MVP)

### Task 1.1: Set up project structure
- Initialize package.json with test script: `npm test`
- Create src/, public/, test/, .kiro/ directories
- Add dependencies: fast-check (property testing), node-wav (WAV handling)

### Task 1.2: Implement handoff engine
- File: src/handoff.js
- Parse compact JSON array `[1, asset, source, revision, timestamp, note]`
- Validate 200-byte size constraint
- Store in normalized, sorted order
- Export: `parseHandoff(array)`, `storeHandoff(record)`, `getAll()`

### Task 1.3: Implement conflict detection
- File: src/conflict.js
- Detect: Same asset + revision, different source/note/timestamp
- Flag conflicts with metadata (which versions conflict)
- Exact repeat detection: Ignore duplicates by hash
- Export: `detectConflicts(records)`, `flagConflict(record1, record2)`

### Task 1.4: Implement atomic importer
- File: src/importer.js
- Read JSON backup (array of handoff records)
- Validate structure before state merge
- Rollback on error
- Export: `importBackup(jsonString)`, `exportBackup()`

### Task 1.5: WAV handler
- File: src/wav-handler.js
- Validate WAV headers (RIFF, WAVE signatures)
- Handle corrupted files gracefully (log error, skip)
- Export: `validateWAV(buffer)`, `extractMetadata(buffer)`

## Phase 2: UI & Offline

### Task 2.1: Mobile-responsive UI
- File: public/index.html
- Display handoff records in table/grid format
- Show conflicts with visual indicator
- Mobile layout: Stacked on small screens, grid on large
- Include: Asset list, source, revision, timestamp, notes

### Task 2.2: Handoff application logic
- File: public/app.js
- Load from localStorage or backup JSON
- Render table with sorting/filtering
- Import backup file (drag-drop or file input)
- Export current state as JSON

### Task 2.3: Offline shell cache
- File: public/cache-loader.sh
- Generate: Pre-computed JSON + inline HTML
- Load: `source cache-loader.sh` to restore state
- Size: Keep <50KB for mobile-friendly distribution

## Phase 3: Testing

### Task 3.1: Acceptance tests
- File: test/acceptance.cjs
- Test valid handoff parsing
- Test conflict detection accuracy
- Test import/export round-trip
- Test WAV validation (valid + damaged samples)
- Test 200-byte size enforcement
- Minimum 5 test cases

### Task 3.2: Deterministic property tests
- File: test/deterministic.cjs
- Use fast-check for input generation
- Property: `identical(input) === identical(input)`
- Property: Sorting is stable and consistent
- Property: Conflicts always reproducible
- Minimum 10 property tests

### Task 3.3: Test fixtures
- test/fixtures/valid.wav (sample valid WAV)
- test/fixtures/damaged.wav (corrupted WAV)
- test/fixtures/sample.json (3-5 valid handoff records)

## Phase 4: Integration

### Task 4.1: Hook configuration
- File: .kiro/hooks/test.json
- Trigger: PostFileSave on public/*.js and test/*.cjs
- Action: Run `npm test`
- Provide early feedback during development

### Task 4.2: Steering documentation
- File: .kiro/steering/handoff.md
- Purpose: Guide for equipment handoff operators
- Steps: How to export, import, review conflicts
- Safety: Data retention, backup procedures

### Task 4.3: Final verification
- All five core files authored
- Tests pass: acceptance + deterministic
- Size check: Handoff records ≤200 bytes
- Mobile layout verified
- WAV handling confirmed

## Acceptance Criteria
- [ ] npm test passes all acceptance tests
- [ ] npm test passes all property tests
- [ ] Handoff records fit ≤200 bytes
- [ ] Mobile layout renders on 375px viewport
- [ ] Valid and damaged WAV files handled
- [ ] Atomic import preserves state on error
- [ ] Hook triggers on file save
- [ ] Zero temporary files in workspace
