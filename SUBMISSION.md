# Signal Stitch

**Main category** · Frankenstein
**Tagline** · Carry an equipment handoff in a WAV file and stitch it into the next shift’s log, even offline.

## Inspiration

A UK event staffing contractor, AIB Group, described paying to replace missing radios when it could not trace who had received them. Its supplier also describes coverage gaps at some venues. That case gave us a concrete question. When connectivity drops, how can the next shift receive a piece of equipment history it can inspect and keep? [2CL’s AIB Group case study](https://www.2cl.co.uk/aib-group-case-study/)

## What it does

The dock crew enters an equipment ID, a source and a short status. Signal Stitch encodes the update as audible tones in an ordinary WAV file. Carry the file on a USB drive and the next crew can open it on a previously loaded station, hear the signal and read the update. A damaged frame gets a rejection receipt. A repeated delivery leaves one entry. If two crews report different states at the same revision, both reports stay visible. JSON export and import carry the whole timeline.

## Why Frankenstein

We stitched a two-tone software modem to an offline equipment ledger. A modem knows whether a frame arrived intact. A shift log knows whether that frame adds history, repeats an earlier report or contradicts another crew. Combining them gives the next operator an answer neither component can supply by itself.

## How we built it and used Kiro

Kiro CLI authored the project requirements, design, implementation tasks, steering and test-on-save hook. We asked it to turn the replay rule into a property test. Its first test passed a merge that still appended duplicates. We tightened the check to replay the same record alongside a conflicting one and corrected the generator’s first revision. The assertion then showed the extra dock report. Kiro changed the merge key to the full serialized record, and the hook ran the passing suite. The local history preserves both the failing assertion and the fix. [Development evidence](KIRO-EVIDENCE.md)

The audio codec and channel harness came from our December 2 feasibility spike. The static app uses Web Crypto for the digest, IndexedDB transactions for history and a service worker for offline reload. The full channel regression recovered the exact bytes in 4,824 clean, noisy and resampled trials and rejected 8,442 deliberately impaired trials. These are measurements on generated files. Field adoption and live microphone reception remain open questions.

## Try it

Choose **Gate radio** twice, then **Damaged frame**. Make a new update of your own, download the WAV and open it in a second browser profile. Compare the source, time and revision. Export the log as JSON, import it again and see how many duplicates were skipped. The demo requires no account.

**Built with** · Kiro CLI, JavaScript, PCM WAV, Web Crypto, IndexedDB, Service Workers, Node.js, FFmpeg and Playwright.
