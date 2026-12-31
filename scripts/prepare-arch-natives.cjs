const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const args = process.argv.slice(2);
let platform = process.platform;
let arch = '';

for (const arg of args) {
  if (arg.startsWith('--platform=')) {
    platform = arg.slice('--platform='.length).trim();
  } else if (arg.startsWith('--arch=')) {
    arch = arg.slice('--arch='.length).trim();
  }
}

if (!arch) {
  console.error('Usage: node scripts/prepare-arch-natives.cjs --arch=<x64|arm64> [--platform=<darwin|win32|linux>]');
  process.exit(1);
}

const rootDir = path.resolve(__dirname, '..');

// Step A: Ensure target-architecture ffmpeg-static binary
const ffmpegResult = spawnSync(
  process.execPath,
  [path.join(__dirname, 'install-ffmpeg.cjs'), `--platform=${platform}`, `--arch=${arch}`, '--force'],
  { cwd: rootDir, stdio: 'inherit' }
);
if (ffmpegResult.error) {
  console.error(ffmpegResult.error);
  process.exit(1);
}
if ((ffmpegResult.status ?? 1) !== 0) {
  process.exit(ffmpegResult.status ?? 1);
}

// Step B: Ensure target-architecture @img/sharp-* optional packages
const sharpPkgPath = path.join(rootDir, 'node_modules', 'sharp', 'package.json');
if (!fs.existsSync(sharpPkgPath)) {
  console.error(`[prepare-arch-natives] sharp package.json not found at ${sharpPkgPath}`);
  process.exit(1);
}

const sharpPkg = JSON.parse(fs.readFileSync(sharpPkgPath, 'utf8'));
const optDeps = sharpPkg.optionalDependencies || {};

const candidateNames = [
  `@img/sharp-${platform}-${arch}`,
  `@img/sharp-libvips-${platform}-${arch}`,
];

const requiredPackages = candidateNames
  .filter((name) => typeof optDeps[name] === 'string' && optDeps[name].length > 0)
  .map((name) => ({
    name,
    subName: name.slice('@img/'.length),
    version: optDeps[name],
  }));

if (requiredPackages.length === 0) {
  console.error(`[prepare-arch-natives] No sharp optionalDependencies matched ${platform}-${arch}`);
  process.exit(1);
}

const imgDir = path.join(rootDir, 'node_modules', '@img');
const existingEntries = fs.existsSync(imgDir) ? fs.readdirSync(imgDir) : [];
const existingSharpDirs = existingEntries.filter((entry) => entry.startsWith('sharp-'));
const requiredSubNames = new Set(requiredPackages.map((p) => p.subName));

const alreadyMatches =
  existingSharpDirs.length === requiredPackages.length &&
  existingSharpDirs.every((subName) => requiredSubNames.has(subName)) &&
  requiredPackages.every((pkg) => {
    const pkgJson = path.join(imgDir, pkg.subName, 'package.json');
    if (!fs.existsSync(pkgJson)) return false;
    try {
      const parsed = JSON.parse(fs.readFileSync(pkgJson, 'utf8'));
      return parsed.version === pkg.version;
    } catch {
      return false;
    }
  });

if (alreadyMatches) {
  console.log(`[prepare-arch-natives] @img/sharp-* already prepared for ${platform}-${arch}`);
  process.exit(0);
}

for (const subName of existingSharpDirs) {
  fs.rmSync(path.join(imgDir, subName), { recursive: true, force: true });
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ibooth-sharp-'));
try {
  for (const pkg of requiredPackages) {
    const spec = `${pkg.name}@${pkg.version}`;
    console.log(`[prepare-arch-natives] Packing ${spec}...`);
    const packResult = spawnSync('npm', ['pack', spec, '--silent'], {
      cwd: tmpDir,
      shell: process.platform === 'win32',
      encoding: 'utf8',
    });

    if (packResult.error) {
      throw packResult.error;
    }
    if ((packResult.status ?? 1) !== 0) {
      throw new Error(`npm pack ${spec} failed: ${packResult.stderr || packResult.stdout}`);
    }

    const tgzName = String(packResult.stdout || '')
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .pop();

    const tgzFiles = fs.readdirSync(tmpDir).filter((f) => f.endsWith('.tgz'));
    const resolvedTgz = tgzName && fs.existsSync(path.join(tmpDir, tgzName))
      ? path.join(tmpDir, tgzName)
      : tgzFiles.length > 0
        ? path.join(tmpDir, tgzFiles[0])
        : null;

    if (!resolvedTgz || !fs.existsSync(resolvedTgz)) {
      throw new Error(`Packed tarball not found for ${spec}`);
    }

    const destDir = path.join(rootDir, 'node_modules', ...pkg.name.split('/'));
    fs.mkdirSync(destDir, { recursive: true });

    // Git Bash's GNU tar on Windows treats drive-letter paths as remote hosts.
    // Use Windows' built-in bsdtar so absolute paths like C:\... extract correctly.
    const tarBinary = process.platform === 'win32'
      ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe')
      : 'tar';
    const tarResult = spawnSync(tarBinary, ['-xzf', resolvedTgz, '--strip-components=1', '-C', destDir], {
      stdio: 'inherit',
    });
    if (tarResult.error) {
      throw tarResult.error;
    }
    if ((tarResult.status ?? 1) !== 0) {
      throw new Error(`tar extraction failed for ${spec}`);
    }

    fs.rmSync(resolvedTgz, { force: true });

    if (!fs.existsSync(path.join(destDir, 'package.json'))) {
      throw new Error(`Expected package.json missing after extracting ${spec}`);
    }
  }
  console.log(`[prepare-arch-natives] Prepared ${platform}-${arch} native binaries successfully.`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
