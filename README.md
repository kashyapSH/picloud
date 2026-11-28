# PiCloud V0.1.0

PiCloud is an installable, iOS-inspired Progressive Web App. It runs as ordinary static HTML, CSS and JavaScript on GitHub Pages. No platform sign-in, API key, package installation, paid domain or application server is required to use the published app.

V0.1.0 is the **interactive frontend demo** specified in the project handover. Local file management and preferences work. Pi connections, transfers and backups are clearly labeled simulations. Your existing PiCloud hardware and service are not contacted or changed.

## Publish on GitHub Pages

Publication status: a GitHub Pages URL has not yet been verified for this export. Use the actual URL reported by a successful deployment; no example URL below claims to be live.

This source includes `.github/workflows/deploy-pages.yml`, which checks the app and deploys `dist/` without a build step.

1. Create or select a public GitHub repository for this app. GitHub Pages is available for public repositories on GitHub Free. Publishing this source exposes the bundled sample app; do not add personal files, secrets or the original APK.
2. Put this project's files at the repository root, keeping `dist/`, `scripts/`, `tests/` and `.github/workflows/deploy-pages.yml` in their current positions.
3. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the deployment source.
4. Push or upload the files to the **main** branch. Alternatively, open **Actions → Deploy PiCloud to GitHub Pages → Run workflow**.
5. Wait for the workflow to finish successfully. Open the URL shown by the deployment's **github-pages** environment or **Settings → Pages**.

A project repository normally publishes at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`. Use the actual successful deployment URL reported by GitHub. The workflow does not create an account or repository and cannot publish until repository Pages permissions are available.

All app URLs are relative, including the manifest scope and service-worker registration, so GitHub Pages repository subdirectories work without source edits. Navigation uses URL fragments; no SPA rewrite rules are needed. `dist/.nojekyll` is included. Keep the manifest, service worker and modules as their own files; do not redirect them to `index.html`.

The app has no backend, database, environment variables, API keys or runtime dependencies. HTTPS is required for iPhone installation and service-worker caching outside localhost. A deployable web ZIP is also supplied with `index.html` at its root. For the included GitHub Actions workflow, use the full source project so tests and the workflow remain available.

## Install on an iPhone

1. Open the successful public HTTPS deployment URL in **Safari**.
2. Tap **Share**.
3. Select **Add to Home Screen**.
4. Enable **Open as Web App** if offered, then tap **Add**.
5. Launch PiCloud from the new home-screen icon.

Let the app load completely once online before trying offline. The app shell and bundled illustrations are cached; personal cloud files are not. Safari may evict cached website data. Physical iPhone installation and offline relaunch have not been tested in this environment.

## Use the app

- **Home:** sample SSD meter (328 GB of 1 TB, 672 GB free), disconnected Pi status, category shortcuts, recent files, folder creation and sample upload.
- **Files:** nested folders, global search, sorting, list/grid views, multi-select, sample preview/details, rename, recursive copy/move, favorites, delete, restore and permanent removal from the demo. Conflicting names and moving a folder inside itself are prevented.
- **Photos:** original bundled illustrations, favorites, video placeholders and a saved camera-backup preference.
- **Transfers:** simulated upload, download and backup progress with pause, resume, cancel, sample duplicate handling and history. A completed sample upload creates a local demo entry; no file bytes are transferred.
- **Settings:** editable home/away addresses, simulated test/discovery, a disposable fake access-key control, sample Pi targets/dashboard, backup categories, Wi-Fi/charging/instant/existing-file preferences, folder mappings, light/dark/system appearance, three accent palettes, installation help and reset.

Changes are stored in this browser's `localStorage` under `picloud-v010`. Clearing website data removes them. Running simulations reopen paused after a reload. If local storage is blocked or full, the app explains that changes last only for the current session. **Reset demo workspace** restores the original sample data.

## Preview on Windows, Linux or macOS

Install a current Node.js version, open a terminal in this extracted project and run:

```sh
node scripts/serve.mjs
```

Open `http://127.0.0.1:4173` on that computer. For another port, run `node scripts/serve.mjs 4387`. The `/preview/picloud/` path exercises project-subdirectory deployment. No package installation or build is needed.

Optional Python preview: `python -m http.server 4173 --bind 127.0.0.1 --directory dist`.

Do not double-click `index.html`; JavaScript modules and service workers need an HTTP/HTTPS origin. A computer's `127.0.0.1` URL is not an iPhone URL. Your iPhone uses the public HTTPS deployment; no router or Pi configuration is necessary.

## Test

```sh
node scripts/check.mjs
```

The check validates JavaScript syntax, local asset references, manifest metadata and local-only behavior, then runs all tests. The automated suite covers file-operation integrity, persistence, transfer-destination handling and actual service-worker code at root and project-subdirectory paths in an isolated cache/network harness. See `docs/TESTING.md` for browser checks and verification limits.

## Source and updates

- `dist/`: deployable source app, manifest, service worker and bundled assets.
- `scripts/`: local server, source checks and optional asset generator.
- `tests/`: Node tests; no test dependencies.
- `docs/`: static APK audit and QA details.
- `.github/workflows/deploy-pages.yml`: automated GitHub Pages deployment.

Before publishing changed app assets, increment the cache suffix in `dist/sw.js`, then deploy all files together. The activated service worker deletes only old caches belonging to this app scope. Regenerate icons/illustrations with `python scripts/generate_assets.py` if needed; Python/Pillow is required only for generation. Assets are already included.

## APK review and scope

The supplied PiCloud Sync 1.4.1 APK was reviewed statically, without executing it. Its equivalent demo controls and limitations are documented in `docs/APK-FEATURES.md`. Additional file-browser/dashboard pages are loaded from the Pi at runtime and are absent from the APK, so full server-feature parity cannot be verified from that package alone.

This app does not scan personal phone folders, request real photo/file access, contact a Raspberry Pi or upload local data. Server address fields do not send network requests. Use only made-up values in the disposable access-key demonstration.

Real connectivity, authentication, personal-file uploads/downloads, streaming, actual duplicate checks, cluster fallback, offline personal-file access and automatic backup require a separate approved backend project. Android background services/all-files access, unrestricted iOS background photo backup, native Face ID and system storage expansion are not available in this static V0.1.0 app.

All bundled landscape illustrations and icons are original assets. There are no external fonts, CDNs, analytics or media services. Application code does not send local demo state to the host.
