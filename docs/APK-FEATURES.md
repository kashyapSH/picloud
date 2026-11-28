# Android APK review and web feature mapping

PiCloud V0.1.0 was developed from the complete `PiCloud_Web_App_Handover.md` and a read-only static review of the supplied **PiCloud Sync 1.4.1** APK. The APK was not installed or executed. No Raspberry Pi, storage device, router, network discovery or existing PiCloud endpoint was accessed or changed.

## Review evidence

- Application package: `com.picloud.sync`; label: **PiCloud Sync**.
- APK size: 5,739,502 bytes.
- SHA-256: `884c1d634715096689125386b7ffc2e91434f2c40b3526ee8a2afe8312dddb70`.
- The primary settings layout is `res/v9.xml`; the navigation menu is `res/f-.xml`. Binary XML string pools reveal the controls and explanatory text.
- App-specific class and method string references provide supporting evidence: `MainActivity`, `Prefs`, `Category`, `PhoneFolder`, `PiWebPanel`, `PiFinder`, `PiCloudApi`, `SyncScheduler`, `SyncWorker` and `UploadedStore`.
- The manifest declares Android media/all-files access, notifications, foreground data-sync services, boot handling, wake locks and battery-optimization exemption. These are native Android capabilities, not permissions this web app requests.

This is a static feature review, not a complete decompilation or an operational test of the Android app. A lightweight bytecode string scanner can produce unrelated references; the feature inventory below relies on matching UI labels and coherent app-class evidence.

## Feature-to-web mapping

| Feature observed in the APK | Evidence | PiCloud web V0.1.0 |
| --- | --- | --- |
| Home, Backup and Pi screen navigation | `res/f-.xml` | Adapted to the required Home, Files, Photos, Transfers and Settings tabs. Home and Settings open a sample Pi dashboard. |
| Home/office Pi address and optional away/Tailscale address | `res/v9.xml`, `MainActivity.saveServer`, `Prefs` | Editable fields saved in this browser. Neither address is contacted. |
| Access key | Layout, `MainActivity.saveAndTest`, bearer authorization in `PiCloudApi` | Disposable sample password control with show/hide. The value is discarded and never saved or used to authenticate. Use made-up values only. |
| Save & test; Find my Pi | Layout, `MainActivity.findPi`, `_picloud._tcp` in `PiFinder` | Explicitly simulated test and discovery. A predefined example Pi can populate the address. Real status remains Not connected. |
| Manual SYNC, backup progress, counts and status | Layout, `MainActivity.showHero/showStatus`, `SyncWorker` | Manual backup simulation, progress, pause/resume/cancel, history and local activity. All completion messages describe simulations. |
| Instant new-media backup | Layout, `Prefs.getInstantUpload`, `SyncScheduler` | Persisted preference; no background job or phone-library monitoring. |
| Include files already on the phone | Layout, `Prefs.getSince`, media scanner | Persisted preference; existing phone files are never scanned. |
| Wi-Fi only and charging only | Layout, `Prefs.getWifiOnly/getChargingOnly` | Persisted planning preferences; no real transfer policy is enforced. |
| Camera photos/videos, screenshots/recordings, WhatsApp, Telegram, other pictures/videos, music/voice recordings | `Category` | Matching demo category switches in Settings → Media & folder categories. |
| Documents, Downloads, WhatsApp documents, Telegram files, call/voice recordings | `PhoneFolder` | Matching demo folder category switches. No other app's folders are read. |
| Add/remove custom source folders and destination category mapping | `MainActivity.chooseFolderCategory/showFolders` | Add/remove source-label → destination-label mappings. These are sample labels, not actual selected directories. |
| Automatic classification and dated destination paths | Layout examples, `Category.classify` | Represented through categories and customizable mapping labels; actual server sorting is outside this release. |
| Multiple Pi upload targets and fallback | `PiCloudApi.targets`, `SyncWorker` | Sample dashboard target selector saved locally. No cluster is created or contacted. |
| Ocean, Lavender and Neon styling; auto-rotate | Theme identifiers and `res/v9.xml` | Dark/light/device appearance, three accent palettes and an illustrative rotation preference. Responsive layout follows the device; the preference does not override iOS orientation lock. |
| Embedded Pi browser, retry, file chooser, download/open, full-screen video and back handling | `PiWebPanel` | Local folder browsing and file operations, bundled illustration/text previews, simulated uploads/downloads, history and accessible dialogs. Video entries are labeled placeholders; real streaming is unavailable. |
| Duplicate checks, automatic retries and persistent uploaded-file index | `PiCloudApi.exists`, `SyncScheduler`, `UploadedStore` | Sample duplicate handling and progress illustrations only. No real file hashes, retry service or uploaded-file database. |
| Permission controls and background battery exemption | Manifest, `MainActivity.showAccess/askBatteryExemption` | Native limitations are disclosed. The app does not request Android privileges or pretend those privileges exist in Safari. |

The web release additionally includes local create/rename/copy/move/delete/restore, favorites, search, sorting, gallery filtering, reset-demo, a web manifest, app icons and a service worker for the app shell and bundled demo assets. Those frontend interactions are functional on sample records; they do not operate on personal cloud data.

## Backend behavior observed but deliberately not invoked

The APK references `/healthz`, `/api/ping`, `/api/check`, `/api/upload`, `/api/cluster/target?n=`, `/login?next=`, `/dashboard` and `/files/`. Upload metadata includes file name, category, capture time, device, SHA-256 and MIME type, with bearer authorization. These findings inform the future integration boundary; **the static V0.1.0 application does not call these endpoints**.

## Native and server limits

The handover explicitly reserves real connectivity, authenticated access, personal-file transfers, storage management, automatic backup, streaming and security controls for a later project. Accordingly, an Android control that depends on those capabilities is represented by a saved demo preference, a labeled simulation or an explanation of the limitation.

A simple static iPhone PWA cannot supply unrestricted background photo backup, Android all-files access, Android foreground services/battery exemptions, native Face ID integration, or system-wide storage expansion. Tailscale routing, automatic local-network discovery and forced orientation behavior are not implemented. Offline caching covers the app shell and bundled sample assets, not actual Pi files.

**Full APK feature parity is not claimed.** The native APK loads server-provided Pi pages at runtime. Those dashboard and file-management pages, their JavaScript, and their backend implementations are not bundled in the supplied APK, so static inspection cannot enumerate or reproduce every feature they provide. Verifying a future production integration would require separately authorized backend specifications and runtime testing; this release makes no changes to that system.
