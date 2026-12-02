# Entry status · 2026-12-02, Asia/Taipei

**Local build ready. Public release and submission pending.** The deployable directory is `public/`. No runtime dependencies, sign-in, paid API, database server or build step are required.

## Verified locally

| Check | Result |
|---|---|
| Unit and replay property | Six tests passed, including 150 generated asset/revision variations. |
| Channel regression | 1,206 generated messages, four recovery conditions (4,824 byte-exact results) and seven damage/severe-noise conditions (8,442 rejections). Zero wrong decodes. [Fresh measurements](docs/channel-run.json) |
| Google Chrome 158.0.8127.91 and Firefox 159.0 | Two isolated profiles on one Mac, cached shell, simulated disconnection, offline reload, actual WAV download and file input, corrupted drag-and-drop, replay, accepted sample, JSON export, atomic rejection, conflict preservation, revision history and persistence. Receiver width 375 CSS pixels. |
| Safari 26.6.2 on macOS | Native Safari ran a local in-page integration harness. It exercised the live form, captured its WAV Blob, received the replay, accepted the clean sample, rejected the corrupted one, exported and reimported the timeline at a narrow viewport. WebDriver remote automation was disabled. Safari's OS file picker, on-disk download and disconnected reload were outside this run. |
| Kiro and license | Tracked spec, steering, real save hook, test and fix, MIT license. Final Kiro Free estimate 46.09 credits. [Kiro evidence](KIRO-EVIDENCE.md) |

No physical two-device transfer or venue field trial was conducted. The local runs used real browsers. The public URL and availability throughout judging require the owner’s hosting steps below.

## Owner release and submission

1. **Cloudflare Pages** — Sign in to your own account, create a free Pages Direct Upload project, and upload the `public/` directory so that `index.html` is at the site root. Save the stable production HTTPS URL. Open it signed out, wait for **Offline ready**, receive the Gate radio sample twice, reject the damaged sample and transfer a fresh WAV into another browser. Keep the same deployment free and accessible through **2027-01-30 Asia/Taipei**. [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
2. **GitHub** — Create a public repository and push this local `main`, including its history, root `.kiro/`, license, fixture files and tests. Verify an anonymous visitor can open the README, spec and hook. Record the published URL.
3. **YouTube** — Record the actual workflow using the [2:36 English script](VIDEO-SCRIPT.md), including the 25-second Kiro segment. Upload publicly and verify signed-out playback with sound. Use original screen and audio captures.
4. **Devpost** — Join the event, choose **Frankenstein**, paste the [submission copy](SUBMISSION.md), attach the site, GitHub and public video links, and use the [station screenshot](docs/station.png). Check personal eligibility and submit before **2026-12-05 06:00 Asia/Taipei**. Verify the submission receipt and the judge-facing links. [Official rules](https://kiroween.devpost.com/rules)

No public repository, hosting deployment, video upload or Devpost entry has been created by this local build.
