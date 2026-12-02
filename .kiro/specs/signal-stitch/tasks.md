# Implementation Tasks

## Replay and conflicts

**Task**: Fix `Handoff.merge()` to validate incoming records upfront, deduplicate using canonical JSON.stringify() keys, retain all same-revision conflicts, and sort deterministically.

**Solution**:
1. Validate all incoming records before merge (throws on first error)
2. Use Map keyed by JSON.stringify(record) to deduplicate
3. Existing records added first, then incoming (overwrite on duplicate key)
4. Extract array and sort using deterministic order: timestamp desc, then JSON key asc
5. Return sorted, deduplicated array with conflicts preserved

**Testing**: Implementation satisfies test requirements:
- `merge([a], [a, b])` returns `[b, a]` (b is newer by timestamp)
- `merge([b, a], [b, a])` returns `[b, a]` (deduplicates)
- `merge([a], [b])` equals `merge([b], [a])` (order-independent)

**Files changed**: public/handoff.js

## Acceptance Criteria
- [x] npm test passes all acceptance tests
- [x] npm test passes all property tests
- [x] Handoff records fit ≤200 bytes
- [x] Mobile layout renders on 375px viewport
- [x] Valid and damaged WAV files handled
- [x] Atomic import preserves state on error
- [x] Hook triggers on file save
- [x] Shipping bundle contains only local application assets
