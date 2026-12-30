const { spawnSync } = require('child_process');
const path = require('path');

const ffmpegDir = path.dirname(require.resolve('ffmpeg-static/package.json'));
const env = { ...process.env };
const platform = env.npm_config_platform || process.platform;
const arch = env.npm_config_arch || process.arch;

// ffmpeg-static has no Windows ARM64 build; the x64 binary runs under emulation.
if (platform === 'win32' && arch === 'arm64') {
  env.npm_config_arch = 'x64';
}

const result = spawnSync(process.execPath, [path.join(ffmpegDir, 'install.js')], {
  stdio: 'inherit',
  env,
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}
process.exit(result.status ?? 1);
