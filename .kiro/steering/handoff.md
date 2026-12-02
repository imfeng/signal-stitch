# Signal Stitch Handoff Guide

## Overview
Signal Stitch tracks equipment handoffs via compact JSON records. Each handoff is a 5-element array containing asset ID, source location, revision number, timestamp, and optional notes. This guide covers operator workflows for static offline equipment tracking.

## Quick Start

### Export Current State
```bash
npm run export
```
Writes `backup-YYYYMMDD-HHMMSS.json` with all current handoff records.

### Import Backup
```bash
npm run import -- backup.json
```
Restores state from JSON file. Any conflicts are logged and flagged for review.

### View Handoffs
Open `public/index.html` in a browser (online or offline).
- Filter by asset, source, or revision
- See conflict indicators in red
- Mobile-friendly responsive layout

## Data Format

### Record Structure
```json
[1, "equipment-id", "location", 2, 1699564800000, "handed to Charlie"]
```
- **Index 0**: Format version (always 1)
- **Index 1**: Asset identifier (string, max 50 chars)
- **Index 2**: Source/origin (string, max 50 chars)
- **Index 3**: Revision (positive integer)
- **Index 4**: Unix timestamp (milliseconds)
- **Index 5**: Note (string, optional, max 100 chars)

### Size Constraint
Each record must not exceed 200 bytes when serialized to JSON.

## Conflict Resolution

### What Is a Conflict?
Two handoffs for the same asset at the same revision with **different** source, timestamp, or notes.

### Identifying Conflicts
When you import a backup, the UI shows conflicts in red:
```
CONFLICT: Asset "mixer-1", Revision 3
  - Source A: location-1 at 2024-01-15 10:30
  - Source B: location-2 at 2024-01-15 10:45
```

### Handling Conflicts
1. Review the conflicting records
2. Determine which is correct (timestamp, notes, source)
3. Manually update the UI to the correct state
4. Export fresh backup

**No automatic resolution**: You decide which record is accurate.

## WAV Files

### Valid WAV Handoff
If a handoff record is embedded with a WAV file:
- System validates WAV header (RIFF + WAVE signature)
- Metadata extracted (sample rate, channels, duration)
- Record stored normally if valid

### Corrupted WAV
- Error logged to console
- Handoff record skipped (not imported)
- Operator notified of skip reason

## Offline Operation

### Mobile Offline Use
1. Export backup to device
2. Load `cache-loader.sh` for minimal runtime
3. Use mobile browser to view/manage records
4. Reconnect and import updates

### Shell Cache Loader
```bash
source cache-loader.sh
handoff-view            # Display current state
handoff-add mic-1 studio2 1 "in use"  # Manual add (if implemented)
```

## Safety & Data Retention

### Backup Strategy
- Export weekly or after major handoff activity
- Store backups on external drive or cloud
- Multiple versions preserve history

### Data Sensitivity
Handoff records include location and equipment data. Treat backups as sensitive (potential security risk if exposed).

### Atomic Import
If import fails mid-operation, prior state is **not** altered. Safe to retry.

## Troubleshooting

| Issue | Resolution |
|-------|-----------|
| Import failed | Check JSON format; ensure all records are valid arrays |
| Conflicts after import | Expected; review and manually resolve in UI |
| WAV file rejected | Validate WAV header; use sample files to test |
| Mobile layout broken | Update browser; clear cache and refresh |

## Support
See `.kiro/specs/signal-stitch/` for technical details and design documentation.
