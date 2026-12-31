window.IBOOTH_SEARCH_INDEX = [
  // 1. Beranda
  {
    page: 'Beranda',
    section: 'Ikhtisar',
    title: 'Dokumentasi iBooth Kiosk v1.0.0',
    url: './index.html#ikhtisar',
    keywords: 'ibooth kiosk electron react photobooth qris dash',
    excerpt: 'Aplikasi desktop photobooth sumber terbuka (AGPL-3.0-only) untuk kiosk berbayar maupun acara gratis.'
  },
  {
    page: 'Beranda',
    section: 'Fitur Utama',
    title: 'Fitur Utama iBooth Kiosk',
    url: './index.html#fitur-utama',
    keywords: 'kiosk mode qris booth pass live strip lut duotone editor sync',
    excerpt: 'Mode kiosk terkunci, pembayaran QRIS & voucher, filter LUT/Duo Tone, editor Konva, dan kendali jarak jauh Dash.'
  },
  {
    page: 'Beranda',
    section: 'Alur Tamu',
    title: 'Ringkasan Alur Tamu (Guest Flow)',
    url: './index.html#alur-ringkas',
    keywords: 'welcome terms qris splash catalog booth preview',
    excerpt: 'Tahapan tamu dari Welcome, Terms & Privacy, Pembayaran QRIS, Splash Timer, Katalog, Booth, hingga Preview cetak & QR.'
  },
  {
    page: 'Beranda',
    section: 'Tech Stack',
    title: 'Stack Teknologi & Versi Paket',
    url: './index.html#tech-stack',
    keywords: 'electron 43 react 19 vite 8 konva zustand supabase sharp ffmpeg',
    excerpt: 'Daftar pustaka inti dari package.json termasuk Electron 43.2.0, React 19.2.7, Konva 10.14.0, Sharp 0.35.3, dan ffmpeg-static 5.3.0.'
  },

  // 2. Instalasi & Setup Awal
  {
    page: 'Instalasi & Setup Awal',
    section: 'Installer',
    title: 'Unduh & Installer Per Platform',
    url: './installation.html#unduh-installer',
    keywords: 'dmg exe nsis appimage deb macos windows linux arm64 x64',
    excerpt: 'Artefak rilis untuk macOS Apple Silicon/Intel, Windows x64/ARM64, dan Linux x64/ARM64.'
  },
  {
    page: 'Instalasi & Setup Awal',
    section: 'macOS Gatekeeper',
    title: 'Mengatasi macOS "App is damaged" atau "Unidentified Developer"',
    url: './installation.html#macos-gatekeeper',
    keywords: 'xattr quarantine codesign gatekeeper macos damaged',
    excerpt: 'Perintah xattr -rd com.apple.quarantine dan codesign ad-hoc lokal untuk build macOS tanpa tanda tangan.'
  },
  {
    page: 'Instalasi & Setup Awal',
    section: 'Setup Awal',
    title: 'Pengaturan Awal Kiosk (5 Langkah)',
    url: './installation.html#setup-kiosk',
    keywords: 'pin 6 digit hardware test print test camera sign in connect machine',
    excerpt: 'Membuat PIN 6-digit, menguji printer dan kamera, menghubungkan mesin ke iBooth Dash, dan mengaktifkan Kiosk Mode.'
  },
  {
    page: 'Instalasi & Setup Awal',
    section: 'Pembaruan',
    title: 'Pemeriksaan Pembaruan & Single-Instance Lock',
    url: './installation.html#pembaruan-app',
    keywords: 'github releases api update check 6 jam single instance lock',
    excerpt: 'Pengecekan rilis otomatis setiap 6 jam (notify-only) dan penguncian satu instance aplikasi aktif.'
  },

  // 3. Mode Kiosk & Operator
  {
    page: 'Mode Kiosk & Operator',
    section: 'Alur Tamu',
    title: 'Alur Tamu & Logika Gate',
    url: './kiosk-mode.html#alur-tamu',
    keywords: 'getFirstKioskGate getNextKioskGate welcome terms payment splash active',
    excerpt: 'Diagram alur tamu, auto-return 2 menit saat inaktif, serta pengecualian paywall di mode event gratis.'
  },
  {
    page: 'Mode Kiosk & Operator',
    section: 'Session Timer',
    title: 'Siklus Timer Sesi & Grace Period',
    url: './kiosk-mode.html#session-timer',
    keywords: 'timer 120 menit peringatan 2m 1m grace period 60 detik guest-session.json',
    excerpt: 'Pengaturan durasi sesi 0-120 menit, peringatan sisa waktu, grace period 60 detik di Preview, dan auto-pause di Settings.'
  },
  {
    page: 'Mode Kiosk & Operator',
    section: 'Penguncian OS',
    title: 'Penguncian Jendela & Pintasan Operator',
    url: './kiosk-mode.html#kontrol-operator',
    keywords: 'ctrl shift s ctrl shift p reprint 1200ms alwaysOnTop fullscreen kiosk',
    excerpt: 'Full-screen lock, Ctrl/Cmd+Shift+S untuk Settings, tahan tombol Printed 1200ms atau Ctrl/Cmd+Shift+P untuk reprint.'
  },
  {
    page: 'Mode Kiosk & Operator',
    section: '20 Kontrol Kiosk',
    title: 'Referensi Lengkap 20 Kontrol Kiosk',
    url: './kiosk-mode.html#kontrol-kiosk',
    keywords: 'disableEditing disableLogin disablePrinting disableQrShare allowDirectDownload disableEffects',
    excerpt: 'Semua 20 opsi pembatasan UI tamu dalam 4 kategori sesuai DEFAULT_KIOSK_SETTINGS.'
  },
  {
    page: 'Mode Kiosk & Operator',
    section: 'Branding & Tema',
    title: 'Kustomisasi Welcome Screen & Branding UI',
    url: './kiosk-mode.html#branding-ui',
    keywords: 'welcomeTitle welcomeAccentColor mainUiAccentColor mainUiTheme css variables',
    excerpt: 'Pengaturan logo, latar belakang, overlay opacity, warna aksen dinamis, dan tema terang/gelap pada mode kiosk.'
  },
  {
    page: 'Mode Kiosk & Operator',
    section: 'Jadwal & Maintenance',
    title: 'Jam Operasional (WIB), Maintenance & Lisensi',
    url: './kiosk-mode.html#jadwal-operasional',
    keywords: 'wib utc+7 operatingHours maintenanceMode license_status overnight',
    excerpt: 'Kunci otomatis di luar jam operasional WIB (termasuk jadwal lintas tengah malam), maintenance mode, dan status lisensi.'
  },

  // 4. Booth, Filter, Cetak & QR
  {
    page: 'Booth, Filter, Cetak & QR',
    section: 'Pengambilan Foto',
    title: 'Alur Pengambilan Foto & Pintasan Booth',
    url: './booth-and-output.html#capture-flow',
    keywords: 'space r arrowleft arrowright enter auto capture drag drop swap retake',
    excerpt: 'Countdown audio, auto capture, drag-and-drop swap antar slot, retake tanpa hapus klip live, dan shortcut keyboard.'
  },
  {
    page: 'Booth, Filter, Cetak & QR',
    section: '24 Efek & Filter',
    title: '24 Efek & Filter (LUT .cube, Duo Tone & CSS)',
    url: './booth-and-output.html#efek-filter',
    keywords: 'kodachrome disposable g200 golden p400 vice duotone coral night cyberpunk jakarta tokyo',
    excerpt: '6 Film 3D LUT WebGL, Duo Tone dengan 10 preset + color picker kustom, dan 17 filter CSS/overlay.'
  },
  {
    page: 'Booth, Filter, Cetak & QR',
    section: 'Output Media',
    title: 'Pipeline Live Strip MP4, Reel & Loop GIF',
    url: './booth-and-output.html#output-media',
    keywords: 'ffmpeg libx264 crf 21 yuv420p webcodecs mp4-muxer gifenc palettegen',
    excerpt: 'Encoding video dan GIF via FFmpeg native dengan fallback WebCodecs dan gifenc Web Worker.'
  },
  {
    page: 'Booth, Filter, Cetak & QR',
    section: 'Cetak & Warna',
    title: 'Pipeline Cetak, CMYK, Bleed & macOS CUPS',
    url: './booth-and-output.html#cetak-warna',
    keywords: 'printer ppi 150 300 600 cmyk sharp bleed doubleStripCanvas lpoptions ppd 4x6.fullbleed',
    excerpt: 'Pengaturan PPI, konversi CMYK via sharp, bleed tepi luar, silent print PDF via lp di macOS, dan printer virtual.'
  },
  {
    page: 'Booth, Filter, Cetak & QR',
    section: 'Berbagi QR',
    title: 'Berbagi QR via Cloudflare R2',
    url: './booth-and-output.html#berbagi-qr',
    keywords: 'r2-presign sigv4 manifest.json shared-outputs qr code 24 jam',
    excerpt: 'Unggah presigned PUT ke Cloudflare R2, pembuatan manifest.json 24 jam, dan pelaporan output ke iBooth Dash.'
  },

  // 5. Editor Template & Sync
  {
    page: 'Editor Template & Sync',
    section: 'Canvas Presets',
    title: '5 Preset Kanvas & Metadata Template',
    url: './template-editor.html#canvas-presets',
    keywords: 'strip-51x152 strip-2x6 print-4x6-portrait print-4x6-landscape square-4x4 300 dpi',
    excerpt: 'Dimensi piksel dan milimeter untuk 5 preset kanvas standar, 12 tema, dan 4 gaya warna template.'
  },
  {
    page: 'Editor Template & Sync',
    section: 'Sistem Layer',
    title: 'Sistem Layer Konva & Blend Mode',
    url: './template-editor.html#sistem-layer',
    keywords: 'slot rect ellipse star polygon line arrow text image group konva blend mode',
    excerpt: '10 tipe layer Konva, 6 blend mode, gradient linear, bayangan, flip, kunci layer, dan 7 Google Fonts.'
  },
  {
    page: 'Editor Template & Sync',
    section: 'Fitur Editor',
    title: 'Alat Tata Letak, Wizard & Deteksi Slot AI',
    url: './template-editor.html#fitur-editor',
    keywords: 'rulers guides snapping rotasi 15 derajat template creation wizard frameSlotAi',
    excerpt: 'Ruler, guide, snapping, rotasi presisi, undo/redo, menu macOS, dan deteksi slot otomatis pada frame transparan/opaque.'
  },
  {
    page: 'Editor Template & Sync',
    section: 'Sinkronisasi Dash',
    title: 'Sinkronisasi Template Dua Arah dengan iBooth Dash',
    url: './template-editor.html#sync-dash',
    keywords: 'syncManagedTemplates dirtyForDash deleted_ids.json 10 mb dash_ cache',
    excerpt: 'Unduh frame terkelola ke cache lokal, dorong perubahan dan penghapusan ke Dash, serta tombol refresh katalog.'
  },

  // 6. iBooth Dash, QRIS & Remote
  {
    page: 'iBooth Dash, QRIS & Remote',
    section: 'Koneksi & Heartbeat',
    title: 'Integrasi Mesin, Registrasi & Heartbeat',
    url: './dash-and-payments.html#koneksi-dash',
    keywords: 'register heartbeat 30 detik hardwareConfig deviceId dashApiRequest',
    excerpt: 'Registrasi perangkat, heartbeat setiap 30 detik beserta telemetri, dan sinkronisasi konfigurasi hardware.'
  },
  {
    page: 'iBooth Dash, QRIS & Remote',
    section: 'Pembayaran QRIS',
    title: 'Pembayaran QRIS & Server-Issued Booth Pass',
    url: './dash-and-payments.html#pembayaran-qris',
    keywords: 'qris create status cancel booth-pass issue verify revoke',
    excerpt: 'Siklus pembayaran QRIS dari pembuatan QR hingga verifikasi dan pencabutan booth pass di server.'
  },
  {
    page: 'iBooth Dash, QRIS & Remote',
    section: 'Voucher & Mode',
    title: 'Voucher, Mode Event Gratis & Reprint Berbayar',
    url: './dash-and-payments.html#voucher-mode',
    keywords: 'voucher dryRun redeem free_event paid reprintPriceIdr',
    excerpt: 'Penukaran voucher dari layar Welcome/Payment, batas pemakaian server, mode event gratis, dan tarif reprint.'
  },
  {
    page: 'iBooth Dash, QRIS & Remote',
    section: 'Remote Control',
    title: '11 Perintah Remote Control dari iBooth Dash',
    url: './dash-and-payments.html#remote-commands',
    keywords: 'grant_free_session reset_to_idle test_print reprint_last reload_ui restart_app unlock_settings test_camera update_hardware_settings sync_local_templates force_logout',
    excerpt: 'Daftar lengkap seluruh 11 command_type yang dieksekusi kiosk secara berurutan dan ter-acknowledge.'
  },

  // 7. Arsitektur & IPC Bridge
  {
    page: 'Arsitektur & IPC Bridge',
    section: 'Arsitektur Sistem',
    title: 'Diagram Arsitektur Main, Preload & Renderer',
    url: './architecture.html#diagram-arsitektur',
    keywords: 'electron main preload contextBridge renderer local server',
    excerpt: 'Pemisahan proses Electron yang terisolasi, local HTTP server, dan integrasi dengan OS serta cloud.'
  },
  {
    page: 'Arsitektur & IPC Bridge',
    section: 'Struktur Proyek',
    title: 'Struktur Direktori & Modul Utama',
    url: './architecture.html#struktur-direktori',
    keywords: 'electron src supabase scripts tests build public docs',
    excerpt: 'Pohon lengkap folder dan file kunci di dalam repositori iBooth-Kiosk.'
  },
  {
    page: 'Arsitektur & IPC Bridge',
    section: 'Local Server & Storage',
    title: 'Local HTTP Server & Penyimpanan userData',
    url: './architecture.html#local-server-storage',
    keywords: '127.0.0.1 local-media auth callback device.json auth-vault.json guest-session.json',
    excerpt: 'Penyajian bundle produksi, endpoint /local-media, OAuth callback, dan berkas JSON di userData.'
  },
  {
    page: 'Arsitektur & IPC Bridge',
    section: 'Routing UI',
    title: 'Tabel Rute Aplikasi (React Router)',
    url: './architecture.html#routing-aplikasi',
    keywords: 'catalog editor booth preview profile auth s/sessionId',
    excerpt: 'Semua rute halaman di src/App.jsx beserta guard ProtectedRoute, disableEditing, dan onboarding PIN.'
  },
  {
    page: 'Arsitektur & IPC Bridge',
    section: 'IPC Bridge',
    title: 'Referensi Lengkap window.electronAPI',
    url: './architecture.html#ipc-bridge',
    keywords: 'electronAPI templates print sync kiosk media auth updater editor',
    excerpt: 'Dokumentasi seluruh 10 namespace dan method IPC pada electron/preload/index.js.'
  },

  // 8. API Dash, Database & Edge
  {
    page: 'API Dash, Database & Edge',
    section: 'Dash API',
    title: '15 Endpoint API iBooth Dash',
    url: './api-and-database.html#dash-api',
    keywords: '/api/devices/register /api/devices/heartbeat /api/qris/create /api/booth-pass/issue /api/vouchers/redeem',
    excerpt: 'Referensi lengkap endpoint HTTP yang dipanggil kiosk melalui proxy aman main process.'
  },
  {
    page: 'API Dash, Database & Edge',
    section: 'Database Supabase',
    title: '18 Tabel Database & Kebijakan RLS',
    url: './api-and-database.html#database-schema',
    keywords: 'tenants kiosk_devices device_commands transactions vouchers kiosk_booth_passes shared_outputs tenant_templates',
    excerpt: 'Skema PostgreSQL di supabase/migrations/, trigger proteksi kolom lisensi, dan Row-Level Security.'
  },
  {
    page: 'API Dash, Database & Edge',
    section: 'Edge Functions',
    title: '4 Supabase Edge Functions',
    url: './api-and-database.html#edge-functions',
    keywords: 'r2-presign share midtrans-qris midtrans-webhook deno',
    excerpt: 'Detail fungsi R2 presign, Open Graph bot share, serta fungsi pembayaran Midtrans legacy.'
  },

  // 9. Pengembangan, Build & CI/CD
  {
    page: 'Pengembangan, Build & CI/CD',
    section: 'Environment Variables',
    title: 'Setup Lokal & 8 Variabel Lingkungan (.env)',
    url: './development.html#env-vars',
    keywords: 'VITE_SUPABASE_URL VITE_SUPABASE_PUBLISHABLE_KEY VITE_DASH_API_URL VITE_R2_PUBLIC_URL',
    excerpt: 'Konfigurasi .env untuk pengembangan lokal dan catatan penting export VITE_DASH_API_URL di shell.'
  },
  {
    page: 'Pengembangan, Build & CI/CD',
    section: 'NPM Scripts',
    title: 'Perintah NPM & Native Binary Scripts',
    url: './development.html#npm-scripts',
    keywords: 'npm run dev npm test npm run electron:dist install-ffmpeg.cjs prepare-arch-natives.cjs',
    excerpt: 'Daftar script dev, build, packaging lintas platform, dan persiapan binary native sharp serta ffmpeg.'
  },
  {
    page: 'Pengembangan, Build & CI/CD',
    section: 'Unit Tests',
    title: '11 Suite Unit Test (node --test)',
    url: './development.html#unit-tests',
    keywords: 'dash-api-path device-schedule export-compose kiosk-booth-pass midtrans-paid renderer-static-path',
    excerpt: 'Cakupan pengujian unit Node.js untuk keamanan path, jadwal WIB, bleed export, booth pass, dan cetak.'
  },
  {
    page: 'Pengembangan, Build & CI/CD',
    section: 'CI/CD & Hosting',
    title: 'GitHub Actions Workflows & Hosting GitHub Pages',
    url: './development.html#cicd-github-pages',
    keywords: 'ci.yml release.yml deploy-supabase.yml keep-supabase-alive.yml deploy-docs.yml github pages',
    excerpt: 'Otomatisasi CI, rilis multi-platform, deploy Supabase, dan panduan hosting dokumentasi di GitHub Pages.'
  },

  // 10. Keamanan & Lisensi
  {
    page: 'Keamanan & Lisensi',
    section: 'Arsitektur Keamanan',
    title: 'Lapisan Keamanan Electron & Penyimpanan',
    url: './security.html#keamanan-electron',
    keywords: 'sandbox contextIsolation safeStorage auth-vault.json pin sha-256 0o600',
    excerpt: 'Isolasi renderer, enkripsi token OS via safeStorage, hashing PIN 6-digit, dan izin file ketat.'
  },
  {
    page: 'Keamanan & Lisensi',
    section: 'Validasi Jaringan',
    title: 'Keamanan Local Server, OAuth Nonce & Dash Proxy',
    url: './security.html#keamanan-jaringan',
    keywords: 'nonce timingSafeEqual realpathSync resolveDashApiUrl path traversal',
    excerpt: 'Perlindungan host header, nonce OAuth sekali pakai, pembatasan direktori media, dan normalisasi URL Dash.'
  },
  {
    page: 'Keamanan & Lisensi',
    section: 'Pembayaran & R2',
    title: 'Keamanan Pembayaran, Rate Limit & Presigned R2',
    url: './security.html#keamanan-pembayaran',
    keywords: 'kiosk_booth_passes api_rate_limits sha-512 sigv4 content-length',
    excerpt: 'Otorisasi booth pass sisi server, rate limiting persisten, dan penandatanganan ukuran/tipe file R2.'
  },
  {
    page: 'Keamanan & Lisensi',
    section: 'Pelaporan & Lisensi',
    title: 'Kebijakan Keamanan & Lisensi AGPL-3.0-only',
    url: './security.html#pelaporan-lisensi',
    keywords: 'security.md vulnerability agpl-3.0-only 1.x',
    excerpt: 'Prosedur pelaporan kerentanan privat untuk versi 1.x dan ketentuan lisensi AGPL-3.0-only.'
  },

  // 11. Pemecahan Masalah & FAQ
  {
    page: 'Pemecahan Masalah & FAQ',
    section: 'macOS & Printer',
    title: 'Masalah macOS Gatekeeper & Printer CUPS Hang',
    url: './troubleshooting.html#masalah-macos-printer',
    keywords: 'damaged quarantine brother cups connected to printer lpoptions',
    excerpt: 'Solusi aplikasi terblokir Gatekeeper dan driver printer CUPS yang macet saat silent print di macOS.'
  },
  {
    page: 'Pemecahan Masalah & FAQ',
    section: 'Koneksi & Pembayaran',
    title: 'Untrusted Dash Origin, QRIS Pending & Kunci Jadwal WIB',
    url: './troubleshooting.html#masalah-dash-qris',
    keywords: 'untrusted dash api origin qris timeout maintenance wib schedule',
    excerpt: 'Mengatasi origin Dash ditolak, pembayaran detik terakhir, dan layar kunci jadwal operasional WIB.'
  },
  {
    page: 'Pemecahan Masalah & FAQ',
    section: 'Media & Build',
    title: 'Error Sharp/FFmpeg, Audio Build & Reset PIN Lokal',
    url: './troubleshooting.html#masalah-media-pin',
    keywords: 'sharp ffmpeg-static shutter beep reset pin localstorage userdata',
    excerpt: 'Memulihkan modul native, suara countdown, dan cara mereset PIN operator dari penyimpanan lokal.'
  },

  // 12. Riwayat Rilis
  {
    page: 'Riwayat Rilis',
    section: 'v1.0.0',
    title: 'v1.0.0 — Secure Payments, Template Sync & Operator Reprint',
    url: './changelog.html#v1-0-0',
    keywords: '1.0.0 booth pass template sync operator reprint wib operating hours windows arm64',
    excerpt: 'Rilis 1.0.0 dengan booth pass server-side, sinkronisasi template dua arah, reprint operator, dan Windows ARM64.'
  },
  {
    page: 'Riwayat Rilis',
    section: 'v0.0.8 - v0.0.9',
    title: 'v0.0.9 & v0.0.8 — Security Hardening & iBooth Dash',
    url: './changelog.html#v0-0-9',
    keywords: '0.0.9 0.0.8 dash remote control voucher security hardening',
    excerpt: 'Integrasi penuh iBooth Dash, kontrol jarak jauh, voucher, dan penguatan keamanan nonce serta R2.'
  },
  {
    page: 'Riwayat Rilis',
    section: 'v0.0.5 - v0.0.7',
    title: 'v0.0.7, v0.0.6 & v0.0.5 — Midtrans QRIS, HIG Settings & Kiosk Controls',
    url: './changelog.html#v0-0-7',
    keywords: '0.0.7 0.0.6 0.0.5 midtrans hig settings linux appimage deb 20 kiosk controls',
    excerpt: 'Pembayaran Midtrans QRIS, desain Apple HIG Settings, dukungan Linux, dan 20 kontrol kiosk.'
  },
  {
    page: 'Riwayat Rilis',
    section: 'v0.0.1 - v0.0.4',
    title: 'v0.0.4 hingga v0.0.1-alpha — Fondasi Kiosk, Editor Konva & Live Photo',
    url: './changelog.html#v0-0-4',
    keywords: '0.0.4 0.0.3 0.0.2 0.0.1 kiosk mode konva editor live photo lut',
    excerpt: 'Sejarah awal peluncuran mode kiosk, perombakan editor Konva, Live Photo, QR sharing, dan rilis alpha.'
  }
];
