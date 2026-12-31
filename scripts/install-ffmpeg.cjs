const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
let cliPlatform = '';
let cliArch = '';
let force = false;

for (const arg of args) {
  if (arg.startsWith('--platform=')) {
    cliPlatform = arg.slice('--platform='.length).trim();
  } else if (arg.startsWith('--arch=')) {
    cliArch = arg.slice('--arch='.length).trim();
  } else if (arg === '--force') {
    force = true;
  }
}

const ffmpegDir = path.dirname(require.resolve('ffmpeg-static/package.json'));
const env = { ...process.env };
const platform = cliPlatform || env.npm_config_platform || env.npm_config_os || process.platform;
const requestedArch = cliArch || env.npm_config_arch || env.npm_config_cpu || process.arch;

// ffmpeg-static has no Windows ARM64 build; the x64 binary runs under emulation.
const effectiveArch = platform === 'win32' && requestedArch === 'arm64' ? 'x64' : requestedArch;

env.npm_config_platform = platform;
env.npm_config_arch = effectiveArch;

const binaryName = platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
const binaryPath = path.join(ffmpegDir, binaryName);

if ((force || cliArch || cliPlatform) && fs.existsSync(binaryPath)) {
  fs.rmSync(binaryPath, { force: true });
}

const result = spawnSync(process.execPath, [path.join(ffmpegDir, 'install.js')], {
  stdio: 'inherit',
  env,
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

if ((result.status ?? 1) !== 0) {
  process.exit(result.status ?? 1);
}

if (!fs.existsSync(binaryPath)) {
  console.error(`[install-ffmpeg] Expected binary not found at ${binaryPath}`);
  process.exit(1);
}
