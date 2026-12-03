# Entry status · 2026-12-03, Asia/Taipei

**Local build ready. Public release and submission pending.** The deployable directory is `public/`. No runtime dependencies, sign-in, paid API, database server or build step are required.

## Verified locally

| Check | Result |
|---|---|
| Unit and replay property | Six tests passed, including 150 generated asset/revision variations. |
| Channel regression | 1,206 generated messages, four recovery conditions (4,824 byte-exact results) and seven damage/severe-noise conditions (8,442 rejections). Zero wrong decodes. [Fresh measurements](docs/channel-run.json) |
| Google Chrome 158.0.8127.91 and Firefox 159.0 | Two isolated profiles on one Mac, cached shell, simulated disconnection, offline reload, actual WAV download and file input, corrupted drag-and-drop, replay, accepted sample, JSON export, atomic rejection, conflict preservation, revision history and persistence. Receiver width 375 CSS pixels. |
| Safari 26.6.2 on macOS | Native Safari ran a local in-page integration harness. It exercised the live form, captured its WAV Blob, received the replay, accepted the clean sample, rejected the corrupted one, exported and reimported the timeline at a narrow viewport. WebDriver remote automation was disabled. Safari's OS file picker, on-disk download and disconnected reload were outside this run. |
| Kiro and license | Tracked spec, steering, real save hook, test and fix, MIT license. Final Kiro Free estimate 46.09 credits. [Kiro evidence](KIRO-EVIDENCE.md) |

The browser tests use separate profiles on one computer. Physical device transfers and venue trials remain unverified.

## Kiroween rules checklist

Reviewed on December 3, 2026 against the [official rules, §§1, 3–4, 6, 8](https://kiroween.devpost.com/rules) and the [event submission requirements](https://kiroween.devpost.com/).

| Requirement | Result and evidence |
|---|---|
| New project and reuse disclosure | PASS for repository evidence. The December 2 prototype, its reused files, and new application work are identified in the README. The individual entrant confirms ownership and eligibility before submission. |
| Source, assets, install and testing instructions | PASS. The README describes the purpose, target browser, local startup, transfer procedure, tests, scope and provenance. The rules require these materials in the repository and specify no fixed README headings. |
| Open source | PASS locally. Root LICENSE uses the [OSI-approved MIT license](https://opensource.org/license/mit). GitHub detection remains to be verified after publication. |
| Root Kiro artifacts | PASS. Five tracked files under .kiro include requirements, design, tasks, steering and the save hook. Git ignore rules permit all five. |
| Category and Kiro use | PASS. Frankenstein combines an audio modem and an offline equipment ledger. The Kiro write-up traces an actual failing replay test, its fix and hook runs. Best Demo is open to eligible entries under §6. |
| Public GitHub and functional HTTPS demo | FAIL until published and tested as an anonymous visitor. |
| English video under 3 minutes | FAIL until rendered and checked. Show actual operation on the desktop browser, including the end-to-end handoff. Use original footage, authorized audio and English captions. The rules specify no fixed time for the Kiro segment. |
| Synthetic narration | PASS for the planned approach. The reviewed rules contain no voice-over restriction or human-narrator requirement. Rights to contributed material still apply. |
| Public YouTube link and submission | FAIL until the entrant uploads the video as Public, pastes the link and submits from their own Devpost account. |
| Access through judging | Owner must keep the app and links available free through January 30, 2027 at 05:00 Taipei (January 29 at 13:00 Pacific). |
| Deadline | December 5, 2026 at 06:00 Taipei (December 4 at 14:00 Pacific). |

Personal eligibility, rights and the final entry declarations belong to the entrant. Individual prizes are payable to the eligible individual after verification.
