<div align="center">
  <img src="public/logo.png" width="256" alt="iBooth Logo" />
  <h1>iBooth Kiosk</h1>
  <p><b>Open-source desktop photobooth software for paid kiosks and free events.</b></p>

  [![Made with React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
  [![Made with Electron](https://img.shields.io/badge/Electron-191970?style=for-the-badge&logo=Electron&logoColor=white)](https://www.electronjs.org)
  [![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev)
  [![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
</div>

---

iBooth Kiosk is an Electron app for running a self-service photobooth. Guests pick a template, take photos, print their strip, and download it with a QR code. Operators manage devices, pricing, templates, and branding from [iBooth Dash](https://github.com/anywindo/iBooth-Dash).

## Features

### Kiosk
- **Locked kiosk mode**: Full-screen guest mode with a configurable welcome screen, terms acceptance, session timer, and automatic reset for the next guest.
- **QRIS payments and vouchers**: Guests pay with QRIS or redeem a voucher. Each paid session is tied to a server-issued booth pass.
- **Free event mode**: Skip payment for events and limit how many copies each guest can print.
- **Branding and restrictions**: Customize the welcome screen, logo, accent colour, and theme, and hide the controls guests should not use.
- **Touch-friendly UI**: On-screen keypad and virtual keyboard, available in Indonesian and English.

### Booth and output
- **Live capture**: Countdown, auto capture, mirroring, retakes, film LUT filters, and a customizable Duo Tone filter.
- **Printing**: Silent printing through the operating system printer, with PPI, bleed, and RGB or CMYK export settings.
- **Live outputs**: Live Strip video, Live Photo reel, and loop GIF.
- **QR sharing**: Session media is uploaded to Cloudflare R2 and opened from a mobile download page.

### Templates
- **Template editor**: Layer-based editor with rulers, guides, snapping, and automatic photo slot detection.
- **Dash sync**: Templates sync both ways with iBooth Dash and are cached locally on the kiosk.

### Device management
- **Remote control**: Dash can grant free sessions, reset the kiosk, restart the app, test the printer or camera, reprint the last photo, and update hardware settings.
- **Monitoring**: The kiosk reports its status to Dash every 30 seconds and locks itself during maintenance, outside operating hours (WIB), or when unlicensed.
- **Operator security**: Settings are protected by a 6-digit PIN, and the tenant session is stored in encrypted desktop storage.

## Guest flow

1. **Welcome** screen, with optional voucher entry.
2. **Terms & Privacy** acceptance.
3. **QRIS payment** when the kiosk is in paid mode.
4. **Session start** screen when a session timer is set.
5. **Catalog** → **Booth** → **Preview**, where the guest prints and shares the result.

The steps before the catalog are optional. Welcome, terms, and the session timer are configured in Settings, and payment follows the mode set in iBooth Dash.

## Download and install

Download the installer for your platform from the [Releases](https://github.com/anywindo/iBooth-Kiosk/releases) page, or [build it from source](#packaging).

| Platform | Installer |
| --- | --- |
| macOS (Apple Silicon) | `iBooth-x.x.x-mac-arm64.dmg` |
| macOS (Intel) | `iBooth-x.x.x-mac-x64.dmg` |
| Windows (x64) | `iBooth-x.x.x-win-x64.exe` |
| Windows (ARM64) | `iBooth-x.x.x-win-arm64.exe` |
| Linux (x64) | `iBooth-x.x.x-linux-x86_64.AppImage` or `iBooth-x.x.x-linux-amd64.deb` |
| Linux (ARM64) | `iBooth-x.x.x-linux-arm64.AppImage` or `iBooth-x.x.x-linux-arm64.deb` |

### macOS: "App is damaged" or "Unidentified Developer"

Unsigned builds may be blocked by macOS. Open **System Settings → Privacy & Security** and click **Open Anyway** next to the iBooth message.

If the app is still blocked, remove the quarantine attribute:

```bash
sudo xattr -rd com.apple.quarantine "/Applications/iBooth.app"
```

If macOS reports that the app is damaged, apply an ad-hoc signature:

```bash
sudo codesign --force --deep --sign - "/Applications/iBooth.app"
```

These commands only change the local copy of the app on your Mac.

## Setting up a kiosk

1. Launch iBooth and create a 6-digit settings PIN.
2. In **Settings → Hardware & Export**, choose the printer and camera and run **Test Print** and **Test Camera**.
3. In **Settings → Payment**, sign in with your iBooth Dash tenant account and select **Sign In & Connect Machine**.
4. Set the operation mode and pricing in iBooth Dash, then adjust the guest experience in **Settings → Kiosk Mode** and **Settings → Branding & Welcome**.
5. Select **Enter Kiosk Mode**, or **Launch Kiosk Mode** from the account menu.

Kiosk mode resumes automatically when the app restarts.

### Operator controls

| Action | How |
| --- | --- |
| Open Settings | `Ctrl+Shift+S` (`Cmd+Shift+S` on macOS), then enter the PIN |
| Reprint after printing | Hold the print button, or press `Ctrl+Shift+P` (`Cmd+Shift+P` on macOS), then enter the PIN |
| Extend or reset a session | **Settings → Kiosk Mode → Active Session Controls** |
| Leave kiosk mode | **Settings → Kiosk Mode → Exit Kiosk Mode** |

The session timer pauses while Settings is open.

## Development

### Prerequisites

- Node.js 22.12 or later
- Git

### Setup

```bash
git clone https://github.com/anywindo/iBooth-Kiosk.git
cd iBooth-Kiosk
npm install
```

Create a `.env` file in the project root:

```bash
# Required
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key

# Optional
VITE_DASH_API_URL=http://localhost:3000
VITE_TURNSTILE_SITE_KEY=
VITE_CLOUDINARY_CLOUD_NAME=
VITE_CLOUDINARY_UPLOAD_PRESET=
VITE_R2_PUBLIC_URL=
VITE_PUBLIC_APP_URL=
```

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase project used for accounts, devices, and cloud templates. |
| `VITE_DASH_API_URL` | iBooth Dash address. Defaults to `https://dash.ibooth.arwndoprtma.space`. |
| `VITE_TURNSTILE_SITE_KEY` | Cloudflare Turnstile on sign-in. |
| `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET` | Frame uploads for the cloud template catalog. |
| `VITE_R2_PUBLIC_URL` | Public address of the R2 bucket that stores shared media. |
| `VITE_PUBLIC_APP_URL` | Base address of the guest download links shown in QR codes. |

These values are embedded in the app at build time, so only put public keys in them. For a custom Dash address other than `localhost:3000` or `127.0.0.1:3000`, also export `VITE_DASH_API_URL` in the shell before starting the app so the main process allows it.

Start the app:

```bash
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Electron app with hot reload. |
| `npm test` | Run the test suite. |
| `npm run build` | Build the main, preload, and renderer bundles into `out/`. |
| `npm run preview` | Build the app and launch the production build. |

### Packaging

Installers are written to `release/`.

```bash
npm run electron:dist:mac    # macOS DMG and ZIP
npm run electron:dist:win    # Windows NSIS installer
npm run electron:dist:linux  # Linux AppImage and deb
```

Pushing a `v*` tag builds every platform and publishes the installers to GitHub Releases.

## Project structure

```text
electron/
  main/        Window management, kiosk lock, local media server, and IPC handlers
  preload/     Context-isolated bridge exposed to the UI as window.electronAPI
  services/    Printing, media encoding, local storage, kiosk state, and the Dash API proxy
src/
  screens/     Catalog, Booth, Preview, Editor, and Settings
  components/  Kiosk screens, editor panels, and shared UI
  core/        App state, Dash API client, payments, export, and capture logic
  store/       Authentication, kiosk device, and tutorial state
  locales/     Indonesian and English translations
supabase/
  migrations/  Database schema for templates, devices, payments, and vouchers
  functions/   Edge Functions for R2 uploads, template share links, and legacy Midtrans payments
tests/         Node.js unit tests
```

## Backend

`supabase/migrations/` contains the database schema shared with iBooth Dash. The `r2-presign` and `share` Edge Functions are deployed automatically when `supabase/functions/` changes on `main`.

`r2-presign` needs the Supabase secrets `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_PUBLIC_URL`. `R2_BUCKET_NAME` is optional and defaults to `ibooth`.

## Changelog and security

- See [CHANGELOG.md](CHANGELOG.md) for release notes.
- Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

iBooth Kiosk is licensed under the [GNU Affero General Public License v3.0](LICENSE) (`AGPL-3.0-only`).

Copyright (c) 2026 Arwindo Sendy Pratama. See the [contributors](https://github.com/anywindo/iBooth-Kiosk/graphs/contributors) who have helped build the project.
