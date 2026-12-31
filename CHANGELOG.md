## [1.0.0] - 2026-12-31 - iBooth Kiosk 1.0: Secure Payments, Template Sync & Operator Reprint

### Payments & Booth Passes
- Bound every paid kiosk session to a server-issued booth pass created after a confirmed QRIS payment or a redeemed voucher. The Booth screen re-checks that pass before a session can start.
- Persisted the active guest session and its booth pass on disk so an in-progress session can be restored after a restart, and discarded it once the session timer or pass has expired.
- Cleared guest entitlements, booth passes, and pending vouchers between sessions so the next guest always starts from the configured first kiosk step.
- Redeemed free vouchers only when the guest actually proceeds, and granted a booth pass from the voucher redemption result.
- Enforced voucher usage limits on the server so concurrent payments cannot push a voucher past its maximum number of uses.
- Re-checked payment status when the QRIS countdown reaches zero or a payment is cancelled, so a last-second payment still unlocks the booth.
- Took paid or free-event mode, session price, reprint price, and QRIS timeout from iBooth Dash, applied device price overrides at registration, and aligned the displayed reprint price with Dash.
- Scoped legacy Midtrans payments to their tenant, prevented paid records from being overwritten, added rate limiting, and restricted payment tables to the service role.
- Limited the Electron Dash API proxy to normalized `/api` paths.

### Printing & Export
- Added operator-only reprint in Event Mode: after the first print, hold the **Printed** button or press `Ctrl+Shift+P`, then enter the settings PIN.
- Added a Dash remote command to reprint the last guest photo.
- Applied Dash export settings to photo prints and test prints, including print bleed, PPI, and colour mode. RGB prints now stay RGB, and the CMYK gamut pass runs only when CMYK is selected.

### Dash Sync & Device Control
- Added two-way template sync with Dash: managed templates and their frames are downloaded and cached locally, and local template edits and deletions are pushed back to Dash.
- Added catalog refresh controls, including one beside Template Cloud, to resync templates on demand, and kept **Template Baru** visible outside an active kiosk session.
- Reported QR-shared booth outputs and their storage metadata to Dash so shared links can be listed there.
- Added device operating hours in WIB, including overnight schedules, and locked the kiosk outside those hours.
- Serialized hardware and branding commands from Dash, acknowledged commands after applying them, and stopped commands that expire remotely.
- Reloaded kiosk settings from storage on each heartbeat and prevented a heartbeat requested by a running command from deadlocking the command queue.
- Kept logout local to the kiosk so signing out of the dashboard no longer ends the booth session.
- Allowed only one app instance and focused the existing window when a second instance is launched.

### Kiosk Experience
- Added a shared on-screen virtual keyboard for voucher entry and template search in kiosk mode.
- Locked **Back to Booth** in kiosk mode once a guest prints, generates a QR code, or downloads photos, and cleared in-memory session media when a session resets.
- Unified the welcome, splash, terms, and payment screens with shared kiosk headers, footers, buttons, language toggle, voucher sheet, code field, and keypad.
- Made the main kiosk UI accent colour follow the welcome screen accent colour.
- Fixed the booth countdown sound not playing in the packaged app by decoding asset file names that contain spaces.

### Platform
- Removed the hosted marketing site, Download, Products, and Info pages, SEO metadata, sitemap, and Vercel analytics now that iBooth runs as an Electron kiosk app.
- Opened the catalog directly at the home route and redirected unknown routes back to it.
- Switched the default `dev`, `build`, and `preview` scripts to Electron and added automated tests to CI.
- Updated the Supabase configuration and deploy workflow for Supabase CLI v3.
- Added Windows ARM64 support with an x64 FFmpeg fallback, packaged target-architecture native binaries per release installer, and served the built renderer over the local server during production previews.
- Released version `1.0.0`.

## [0.0.9] - 2026-12-26 - Security Hardening, Voucher Redesign & Performance

### Security
- Required authentication for the Midtrans QRIS function.
- Restricted the Electron local server to its own host and limited local media access to image files inside the app's template and session folders.
- Protected the desktop OAuth callback with a single-use, expiring nonce.
- Generated share session IDs on the server, signed upload content headers, and rate-limited share upload requests.
- Added shared server-side rate limiting and counted voucher usage when a payment completes.
- Re-locked Settings when a remote unlock expires, showed a notice before remote camera tests, and expired camera test snapshots after 2 minutes.

### Payments & Vouchers
- Redesigned the voucher flow with a touch keypad, clear and backspace controls, and an animated price breakdown on the payment screen.
- Added animated payment status feedback and prevented stale payment attempts from updating the screen.
- Placed the QRIS logo below the payment QR code and removed the maintenance-screen icon.
- Applied the paywall only while kiosk mode is running, so desktop mode on a registered device stays free.
- Showed the reprint price configured in Dash instead of the local default.
- Pushed local printer, camera, and export setting changes to Dash right away, and resent hardware configuration only when it changes or every 10 minutes.

### Performance & Desktop
- Lazy-loaded non-kiosk screens, preloaded Settings and the Editor while the kiosk is idle, and split vendor code into separate chunks for the web build.
- Throttled Booth effect thumbnails and paused them during capture, and removed backdrop blur from kiosk screens.
- Skipped the cookie consent dialog in the Electron app and accepted consent by default.
- Updated release metadata and download links to `0.0.9`.

## [0.0.8] - 2026-12-25 - iBooth Dash Integration, Remote Control & Vouchers

### iBooth Dash
- Integrated iBooth Dash so a kiosk can sign in to a tenant account, register the machine, and send a heartbeat every 30 seconds.
- Stored the tenant session in encrypted desktop storage and added a **Remember Me** option that keeps the session and tenant email after the app closes.
- Added live device updates for license status and maintenance mode, with a lock screen when the device is unlicensed or under maintenance.
- Added remote commands for granting free sessions and forcing logout, and fixed forced logout so the command is acknowledged before the session ends and stale commands are ignored.
- Expanded remote control with UI reload, app restart, reset to idle, test print, camera test, temporary Settings unlock, and hardware setting updates.
- Synced export, kiosk, and branding options from Dash and reported printer and camera configuration back to it.
- Reported device telemetry, including app version, operating system, free disk space, uptime, and printer name.
- Added per-device paid or free-event mode and price overrides.
- Added the iBooth Dash core database schema for tenants, devices, transactions, commands, vouchers, and usage logs.

### Payments & Vouchers
- Connected kiosk payments to Dash QRIS and merged the payment settings into the Dash device settings.
- Skipped payment for free-event mode and for free sessions granted from Dash.
- Routed reprint payments through Dash so they appear in the dashboard transaction log.
- Added voucher redemption from the welcome screen and the payment screen for discounted or free sessions.

### Booth & Settings
- Added drag-and-drop photo swapping between Booth slots (by @Ramaaaadevs).
- Fixed stale state in Booth keyboard shortcuts and ignored shortcuts while typing, holding modifier keys, or during capture (by @Ramaaaadevs).
- Added a device status section showing connection status, merchant, session price, and print counter, and localized the tenant settings in English and Indonesian.
- Refined the Settings layout and hardened the camera test with a timeout and a fallback camera.
- Renamed the cookie consent component so ad blockers do not block it during development (by @Ramaaaadevs).
- Updated dependencies and added security overrides for transitive packages.

## [0.0.7] - 2026-12-24 - Midtrans QRIS, Paid Reprints, Update Checker & Linux ARM64

### Payments
- Replaced the QRIS payment mockup with live Midtrans QRIS payments backed by server-side charge and webhook functions.
- Added a payment countdown, order ID, expired and error states, a button to generate a new QR code, and a cancel action.
- Added configurable QRIS acquirer and payment timeout settings, plus sandbox tools for testing payments.
- Showed a confirming state before marking a payment as received and waited 3 seconds after confirmation before continuing.
- Verified payment status directly with Midtrans when a webhook signature did not match.
- Added paid reprints on the Preview screen with a separate reprint price and a notice showing the reprint cost.

### Updates & Localization
- Replaced `electron-updater` with a notify-only check against GitHub Releases that opens the release page.
- Added an **Updates** page in Settings with a manual update check and a changelog version dropdown.
- Translated the Template Creation Wizard into English and Indonesian.

### Linux & Web
- Added native Linux ARM64 builds as `AppImage` and `deb` packages.
- Loaded the `sharp` image library on demand and fell back to standard image handling when it is unavailable.
- Added multi-size Linux app icons and Linux download options on the Download page.
- Installed Vercel Web Analytics on the website.

## [0.0.6] - 2026-12-23 - HIG Settings, Linux Build Support & UI Polish

### Settings
- Ported the Apple HIG Settings design system, with a split-view sidebar, inset-grouped lists, and toggle switches, to Electron Settings.
- Moved QRIS payment options into their own **Payment** settings page.
- Standardized the settings PIN to 6 digits and required PIN setup on first launch of the desktop app.

### Desktop
- Added Linux Electron packaging for `AppImage` and `deb` on `x64`, with a dedicated `electron:dist:linux` script and release workflow support.
- Scoped the frameless title bar overlay to Windows so Linux uses a native window frame with an auto-hidden menu bar.

### Interface
- Aligned the Kiosk promo container on the Download screen with the main content grid.
- Matched the topbar **Beranda** button size with the account and login button.
- Showed the Help (`?`) button only in the catalog and enabled the catalog tutorial on `/catalog`.
- Updated release metadata and download links to `0.0.6`.

## [0.0.5] - 2026-12-23 - Kiosk Controls, Booth Filters, Mobile Portrait UI & Website Pages

### Kiosk
- Added **Launch Kiosk Mode** to the account menu and a paid or free-event payment switch.
- Locked the Back to Booth button after printing in kiosk mode.
- Reset the tutorial for each kiosk session without saving its progress.
- Added 20 kiosk controls grouped into Access & Header, Catalog & Navigation, Camera Booth, and Preview, Print & Share, covering login, language and theme switching, tutorials, cloud templates, filters, retakes, printing, QR sharing, and live outputs.
- Hid the theme toggle when kiosk branding forces a light or dark theme.
- Expanded the camera preview to full width when the effects sidebar is hidden.

### Booth
- Added the Vice LUT filter and a customizable Duo Tone filter.
- Added an in-app Duo Tone colour picker with a sticky presets panel, including Coral Night, Cyberpunk, Emerald, Rose Gold, and Monochrome.
- Disabled picture-in-picture on the camera preview.
- Fixed the per-slot mirror flag so it no longer overrides the Booth mirror toggle.
- Preserved existing live clips when retaking a photo from Preview.

### Catalog & Editor
- Added a photo placeholder preview to catalog thumbnails.
- Fixed catalog layout, dark mode button highlights, and realtime like and rating updates.
- Improved the editor rotation handle with 15° snapping and added inspector controls to set, rotate by 90°, and reset rotation.
- Improved auto-slot detection with separate passes for transparent and opaque frames and a 4px bleed.

### Interface & Website
- Added mobile portrait layouts for the catalog, Booth, profile, and sign-in screens, including a filter sheet and a front and rear camera switch. The editor now explains that it needs a desktop display.
- Added Products and Info pages, a Kiosk hero showcase, shared navigation, and a site footer.
- Relayouted the Download screen with a Kiosk promo and Phosphor icons.
- Skipped tutorial steps whose target is unavailable and enlarged the tutorial and dialog UI.
- Disabled text selection in the Electron desktop app.

### Fixes & Licensing
- Stored Supabase sessions in `localStorage` to prevent cookie overflow during Google sign-in.
- Synced the display name to the profiles table so templates no longer show Unknown User.
- Switched the project license to `AGPL-3.0-only`.
- Updated release metadata and download links to `0.0.5`.

## [0.0.4] - 2026-12-19 - Kiosk Mode, Tabbed Settings & Hardware Tests

### Kiosk Mode
- Added Kiosk Mode, which locks the app in full screen and prevents it from being minimized or closed.
- Added an option to disable template editing and hide editor actions while Kiosk Mode is active.
- Hid the profile and logout menu items during Kiosk Mode.
- Added a guest flow with a welcome screen, a scroll-to-accept Terms & Privacy screen, a QRIS payment mockup, and a session start screen.
- Added a session timer with warnings at 2 minutes and 1 minute, a 60-second grace period, and an automatic reset for the next guest.
- Added operator controls to add 2 minutes, reset to the welcome screen, and open Settings with `Ctrl/Cmd+Shift+S`, pausing the timer while Settings is open.
- Added a maximum print copy limit and locked the Print button after printing.
- Added customizable welcome screen text, logo, background, and colours, and kiosk branding for the brand name, logo, accent colour, and theme.

### Settings & Hardware
- Added a tabbed Settings layout with **Hardware & Export**, **Kiosk Mode**, **Branding & Welcome**, and **Security**, fully localized in Indonesian and English.
- Added **Test Print** and **Test Camera** controls inside Settings.
- Enforced the saved PIN length and submitted the PIN automatically once complete, and fixed an infinite loop during PIN setup and unlock.
- Localized print status messages and improved focus for the system print dialog.

### Fixes & Polish
- Added Indonesian translations of the Terms of Service and Privacy Policy and set Indonesian as the default fallback language.
- Standardized CSS accent variables across buttons and filter pills.
- Enlarged the QR download modal to `340×340` with a `480px` QR code for easier scanning.
- Updated the Windows app to use a frameless title bar overlay with a hidden menu bar and shortened the window title to `iBooth – Photobooth`.
- Unpacked `@img` native binaries so `sharp` works reliably in packaged builds.
- Fixed auto-detected slot bleed clipping in the editor and the selection box size when previewing sample photos.
- Updated release metadata and download links to `0.0.4`.

## [0.0.3] - 2026-12-19 - Editor Overhaul, Tutorial, Default Camera & Desktop Sign-In

### Editor
- Rebuilt the template editor into separate canvas, toolbar, template settings, and slot inspector panels and removed unused features.
- Added rulers, draggable guides, snapping, canvas alignment, and layout tools for margins, gaps, spacing, and matching sizes.
- Added drag-and-drop frame upload, rounded slot corners, frame opacity, and sample photo preview.
- Added a Konva-based layer system with rectangle, ellipse, star, polygon, line, arrow, text, and image or sticker layers.
- Added a layers panel and a context menu for copy, paste, duplicate, stacking order, grouping, flipping, and deleting.
- Updated the editor topbar layout.

### Booth & Guidance
- Added a first-visit tutorial covering the Catalog, Booth, and Preview screens, which can be reopened from the Help button.
- Added a Booth shot preview that shows the selected photo.
- Added a Default Camera setting that is saved and selected automatically in the Booth.
- Fixed black frames in Live Photo videos by aligning video dimensions for hardware encoders and re-compositing each frame.

### Desktop & Interface
- Opened Google sign-in in the external browser on desktop and returned to the app through a local callback.
- Replaced native dropdowns with a custom dropdown and fixed overlapping Printer Driver Options dropdowns.
- Reorganized the topbar layout and moved the account menu to the left.
- Moved the photo strip card to the top of the share page.
- Served shared media from the configured R2 public URL at `cdn.arwndoprtma.space` and normalized older `r2.dev` links.
- Updated release metadata and download links to `0.0.3`.

## [0.0.2] - 2026-12-18 - Live Photo, QR Sharing, LUT Filters, Redesign & Indonesian Localization

### Capture & Output
- Added film LUT filters for Kodachrome, Disposable, Gold 200, Golden, and Portra 400, with live previews in the effects sidebar.
- Added hands-free Auto capture and a cycling countdown timer.
- Added Live Photo capture that records a short clip around each shot and produces a Live Strip video, a Live Photo reel, and a loop GIF.
- Added QR code sharing that uploads the session to cloud storage and opens a mobile guest download page.
- Added downloads for individual photos.
- Applied bleed only around the outer edges when two strips are printed on one page.

### Printing & Settings
- Fixed multi-copy printing on desktop so every requested copy is printed, and added a copies control on the Preview screen.
- Improved silent printing on macOS by sending a borderless PDF through the system print command.
- Added Printer Driver Options with readable labels and automatic 4x6 paper selection.
- Added saved default export settings for format, PPI, colour mode, and bleed.
- Added a settings PIN lock for the desktop app.

### Interface
- Redesigned the app with a touch-friendly flat look and a `#6000FF` accent colour.
- Added template counts to the Local and Cloud catalog tabs and restored placeholder cards with a loading shimmer.
- Added a landscape viewport guard and fixed it so 16:10 and desktop landscape screens are allowed.
- Kept the selected template and discarded sessions cleanly.
- Fixed shared template links so they open the template drawer after redirecting.
- Fixed Turnstile verification reset and comma-separated template tags.

### Localization & Website
- Added Indonesian and English localization across the Catalog, Booth, Preview, Download, Share Session, Editor, Settings, Template Drawer, PIN lock, and viewport guard.
- Added SEO metadata, bilingual page metadata, `robots.txt`, a sitemap, and SEO planning documents.

### Infrastructure & Security
- Added GitHub Actions workflows for CI, Electron releases, and Supabase Edge Function deployment.
- Added a scheduled Supabase keepalive workflow and restricted workflow token permissions.
- Updated dependencies to resolve 72 security vulnerabilities.
- Updated release metadata and download links to `0.0.2`.

## [0.0.1-stable] - 2026-07-25 - Template Creation Wizard & Creator Dashboard

### Changelogs
- Introduced the Template Creation Wizard, a guided flow that detects photo slots in an uploaded frame and can hand the result to the Advanced Editor.
- Made the wizard available from the landing page, catalog, and profile, and fixed passing its configuration into the Advanced Editor.
- Added a creator dashboard on the profile page with total templates, likes, and uses, an activity chart, and a per-template breakdown.
- Started recording template usage events for creator analytics.
- Extracted shared catalog cards, template thumbnails, sidebar, and collapsible section components and reused them across screens.
- Allowed connections to the Gemini and GitHub APIs in the Content Security Policy.
- Updated the Privacy Policy and Terms of Service to cover likes, ratings, and session events.
- Known issue: multi-copy printing on desktop printed only one page. Fixed in `0.0.2`.
- Known issue: bleed was applied to each strip when two strips shared a page. Fixed in `0.0.2`.

## [0.0.1-beta] - 2026-07-25 - Desktop App, Cloud Integration & Community Features

### Desktop
- Introduced the Electron desktop app with local template storage, native menus, an About dialog, and update checks.
- Added a **Printer Settings** section on desktop with printer selection and silent printing.
- Added CMYK print colour mode for downloads and printing on both web and desktop.
- Added a simulated CMYK preview on the web and a borderless web print layout that matches the desktop output.
- Hardened Electron with sandboxed rendering and a local server for custom frames, and fixed a crash related to Cloudflare Turnstile.
- Fixed the desktop forward navigation button so it stays disabled until there is a page to go forward to.
- Added a Download page for the desktop installers and fixed the Windows release workflow.

### Catalog & Community
- Added a template details drawer and template metadata for description, tags, theme, and colour style.
- Added community likes with realtime updates and a 5-star rating system with average scores.
- Added catalog sorting by Most Popular, Top Rated, and Newest.
- Added rich template sharing links that show a preview when posted on social media.
- Loaded community statistics from the database instead of local storage.
- Fixed saving a customized copy of a catalog template and cleaned up template save permissions.
- Removed a template's frame image from cloud storage when the template is deleted.

### Accounts & Security
- Required email confirmation for new sign-ups.
- Required passwords of at least 8 characters with uppercase, lowercase, number, and special characters.
- Added custom email templates for welcome, password reset, magic link, and verification emails through Resend.
- Added Google sign-in.
- Replaced Google reCAPTCHA with Cloudflare Turnstile for bot protection.
- Added Terms of Service and Privacy Policy pages and a security policy.
- Removed email addresses and account details from browser console logs.
- Fixed the 404 page shown after reloading or returning from Google sign-in.

### Editor & Booth
- Added high-DPI rulers, zoom toward the cursor, and unrestricted vertical panning in the editor.
- Added more layout themes, including Graduation, Movie, Anniversary, and Retro, and synced them with Gemini metadata generation.
- Fixed double mirroring so captured photos match the mirrored preview.
- Restored the dark and light mode toggle in the Booth header.

### Interface
- Added a reusable dialog with a blurred backdrop and replaced browser `alert` and `confirm` prompts with dialogs and toasts.
- Fixed the notification sound so it plays whenever a toast appears.
- Added an infinitely looping, auto-advancing landing carousel and an interactive dotted background.
- Refreshed the Contributors Sandbox with a responsive flat design for light and dark modes.
- Fixed layout scrolling and the cookie consent dialog.
- Known issue: multi-copy printing on desktop printed only one page. Fixed in `0.0.2`.
- Known issue: bleed was applied to each strip when two strips shared a page. Fixed in `0.0.2`.

## [0.0.1-alpha] - 2026-07-15 - Initial Project Release

### Changelogs
- Launched a dark-themed home page with two columns of continuously scrolling photos and sections that animate into view.
- Added a browser-based photo strip editor for choosing colours, adjusting sizes, placing photo slots, and previewing the result before saving.
- Added automatic photo slot detection for uploaded frames.
- Added a full-screen catalog for browsing photo strip templates.
- Added a webcam Booth with a countdown timer, shutter sounds, camera mirroring, and colour filters such as Jakarta, Tokyo, Paris, and Grayscale.
- Added a Preview screen for reviewing the finished strip and configuring output size, DPI, and bleed.
- Added account sign-up, login, and password reset by email.
- Added a profile page listing the templates each user has created.
- Stored accounts and templates in a Supabase cloud database.
