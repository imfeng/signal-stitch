# Signal Stitch · 2 minutes 36 seconds

The recorded demo uses two isolated desktop browser profiles on one computer. All station footage comes from the [live deployment](https://imfeng.github.io/signal-stitch/). The receiving profile reloaded with its network disabled before opening the downloaded file. The English narration also appears as captions.

## 0:00–0:17 · Empty receiving station and independent sending profile

At shift change, where did Radio Four go? The next crew needs more than a guess. An event contractor described paying for missing radios when it could not trace who received them. Here are two independent browser profiles on one computer.

## 0:17–0:42 · Dock crew fills the form, downloads a WAV and plays the generated tones

The dock crew starts a handoff for Radio Four and identifies who is sending it. The message says where the spare battery is. This is the first revision for that radio. Download saves a local record and creates a WAV file. Those tones carry the update itself.

## 0:42–1:05 · Offline receiving profile reloads and opens the sender’s actual file

The receiving profile is offline. Reloading still opens the station from its local cache. We open the file we just downloaded. The modem reads its tones and verifies the frame. The next crew can now see the original source, revision, time and battery note in its own timeline.

## 1:05–1:28 · Replay, damaged sample and a second revision

What happens if the same file arrives twice? The receiver recognizes the repeat. This sample contains a changed tone. The checksum fails, and the station leaves the log intact. Gate B sends a second revision. Both crews’ reports stay in the equipment history.

## 1:28–1:48 · Timeline export, reimport and persistence

The shift lead can export the full timeline as a JSON backup. Importing that backup reports two duplicates and adds zero new records. The timeline survives a reload. Different reports at the same revision are kept for follow-up.

## 1:48–2:13 · REQ-23, failing assertion at c1bc16c, fix at 70fbb52, save hook and passing tests

Kiro’s specification calls for exact replays to collapse and disagreements to survive. The property test caught this extra Dock report. The earlier merge simply appended it. Kiro fixed the merge by using the full record as its key. The save hook runs the tests. The corrected implementation passes all one hundred and fifty generated cases.

## 2:13–2:36 · Live acceptance results and the running station

Chrome and Firefox both passed the live, offline file transfer and backup checks. Try the two samples to see an accepted handoff and a damaged frame. Then send your own update to another profile and see exactly what the next shift receives.
