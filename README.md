# Signal Stitch

Signal Stitch lets event and warehouse crews carry a short equipment update to the next shift as a WAV file. The receiver opens the recording, checks its contents and adds the equipment, source, revision, time and status to a local shift log. It works after each device has opened the station once and displays **Offline ready**.

![Signal Stitch showing a decoded radio handoff](docs/station.png)

**Kiroween 2026 · Frankenstein.** The two-tone modem carries a record between isolated stations. The offline ledger tracks revisions and conflicting reports.

[Open the live station](https://imfeng.github.io/signal-stitch/)

## Try a handoff

1. Open the station in two browser profiles or on two devices. Each profile has its own timeline. The **Gate radio** sample exercises the actual receiver.
2. On the sender, enter `Radio 04`, `Dock crew`, and `Battery replaced`. Choose a revision and **Download WAV**. The sender also records the update locally. **Listen** plays the generated tones on request.
3. Carry the WAV to the receiving device using removable storage or another available file-transfer method. Drop it into **Receive a handoff** or choose it with the file picker.
4. Import the same WAV again to see the duplicate receipt. Try **Damaged frame** to see CRC rejection. Both operations preserve the timeline.
5. Send a higher revision for the same equipment to see its history. Competing reports at the same revision remain visible. Verify the situation with the crews and issue a higher revision to record the resolution.
6. **Export JSON** saves the complete timeline. **Import JSON** merges a backup after validating every record. Browser storage is local to an origin and profile. Keep a backup before clearing site data.

## Run locally

The shipping application is the contents of `public/`. There are no runtime packages, accounts or external services. From the repository root run:

```sh
python3 -m http.server 4174 --bind 127.0.0.1 --directory public
```

Open `http://localhost:4174`. For a hosted copy, use HTTPS so that Web Crypto and the offline service worker are available. Load the station on each device while it can reach the host. Cached files and local records remain available while the browser retains site data.

## Install and test

Use Node 22+ and npm for development. FFmpeg on PATH is needed for the resampling suite. The browser suite uses locally installed Google Chrome and Playwright's Firefox build. Safari's separate runner uses the installed macOS app and an isolated loopback origin.

```sh
npm ci
npm test
npm run test:channel
npx playwright install firefox
npm run test:browser
node test/safari.cjs   # macOS with Safari
```

The browser runners start their own temporary HTTP server. The channel run writes `measurements.json` locally. To regenerate the two bundled sample files, run `node test/make-samples.cjs`.

## How the pieces fit

The WAV carries a six-field JSON array in its actual PCM samples. A 1,200-baud modem uses 1,200 and 2,200 Hz tones, detects symbol energy, checks the frame length, CRC-16 and SHA-256, and decodes UTF-8. The entire serialized record fits in 200 bytes. A SHA digest checks the bytes. The source is a label supplied by the operator. Equipment IDs are case-sensitive, and timestamps come from the sending device.

The codec emits mono, 16-bit, 48 kHz PCM WAV. It also accepts the tested 44.1 kHz resampling. The supported transfer path is a file. Live speaker-to-microphone reception, field acoustic performance, and compatibility with other modem protocols have not been established.

The app merges records in one IndexedDB transaction and sorts by sender timestamp with a deterministic tie-breaker. The largest revision for an equipment ID marks its latest state. Identical records collapse to one. Equal-revision disagreements stay in the log.

## Provenance and license

The project's own feasibility prototype, `kiroween-2026-spike-a` (2026-12-02, commit `24a84b4d6f124ef44c605e9ae3e2a0c6a0be3ecc`), contributed `public/codec.js`, the seeded channel/independent-reference/property harnesses under `test/`, and the legacy corrupted codec fixture under `fixtures/`. The spike had no separate license file. The entrant authorized this port. The equipment record format, transactional timeline, deduplication, conflict history, backup flow, offline station, product samples, Kiro artifacts and cross-browser app tests were built for this entry. This repository includes an [MIT license](LICENSE).

See [Kiro development evidence](KIRO-EVIDENCE.md), [Devpost copy](SUBMISSION.md), [recording script](VIDEO-SCRIPT.md), and [release checklist](STATUS.md).
