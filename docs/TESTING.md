# PiCloud V0.1.0 verification

Test date: 28 November 2026. Source uses no framework or runtime dependencies.

## Automated checks

Final automated result: **40 tests passed**.

Run `node scripts/check.mjs` from the project directory. The check performs JavaScript syntax validation, verifies local HTML asset references and manifest metadata, and rejects application code that attempts real network or personal-file access. It then runs all `tests/*.test.mjs` files.

The model/operation tests check naming, duplicate conflicts, nested copy/move integrity, prevention of folder cycles, atomic multi-item moves, parent/child deletion order, preservation of earlier independent deletions, restore after parent removal, persistence and paused simulation recovery. Upload completion validates its destination again.

The service-worker harness executes the actual `sw.js` in an isolated Node VM. It verifies precaching against real bundled files, offline entry-page and module responses, online navigation, root and `/project/` paths, ignored external/Pi/non-GET/unlisted requests, scoped cache cleanup, installation failure when an asset is missing, and PNG/manifest dimensions. These are automated cache/network simulations, not an actual Safari offline test.

## Browser checks performed

Tested with the Codex in-app Chromium browser at its desktop viewport and at a 390 × 844 iPhone-size viewport:

- Home rendering, sample storage meter and disconnected Pi status.
- Files tab and list, folder creation, rename, global search, copy to another folder, deletion to Recently deleted, restore and state persistence after reload.
- Real browser navigation at `/preview/picloud/` confirmed working project-subdirectory paths.
- Bundled sample upload, progress, pause/resume and simulated completion.
- Settings, dark/light appearance, example server saving and explicit simulated connection status.
- APK backup-category toggle and source/destination folder-mapping creation.
- Photos tab, bundled illustration gallery and responsive bottom navigation.
- No browser console errors observed during these checks.

Local preview initially failed because of a trailing-separator containment check in the preview server. That bug was corrected; the browser successfully loaded and tested the corrected server. Preview binds only to loopback.

## Verification limits

- No physical iPhone or iOS Safari was available. Home-screen installation, iOS standalone mode, actual offline relaunch and iOS storage eviction behavior remain unverified on a device.
- No Android emulator/runtime test was performed. APK inspection was static and read-only.
- No Raspberry Pi, USB drive, router or existing PiCloud service was accessed or changed. Real network connectivity, authentication, transfers, backup, streaming and native permissions are outside V0.1.0.
- The APK’s Pi-provided web panels are not bundled in the APK. Full server-feature parity cannot be verified.

## iPhone acceptance checklist

1. Open the successful public GitHub Pages HTTPS address in Safari.
2. Confirm all five tabs, sample preview, search and dark/light appearance.
3. Create/rename a sample folder; copy/move a sample, delete it and restore it.
4. Run a sample upload, pause/resume, cancel another, and confirm all statuses say simulated/demo.
5. Close/reopen Safari and confirm local preferences and demo changes persist.
6. Use Share → Add to Home Screen → Add; launch the icon.
7. After an online visit has finished caching, enable airplane mode and relaunch the installed app. Confirm the app shell and bundled art appear. GitHub Pages does not add application sign-in.
8. Reset the demo in Settings when finished.
