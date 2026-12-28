import fs from 'fs';
import { join, resolve, sep } from 'path';

// Resolve a request pathname to a file inside the built renderer directory.
// Pathnames are percent-encoded, so assets with spaces (e.g. "SHUTTER BEEP.mp3")
// must be decoded before the filesystem lookup.
export function resolveRendererStaticPath(rendererRoot, pathname) {
  const root = resolve(rendererRoot);
  const fallback = join(root, 'index.html');

  let reqPath;
  try {
    reqPath = decodeURIComponent(pathname);
  } catch {
    return fallback;
  }
  if (reqPath === '/' || reqPath.includes('\0')) return fallback;

  const staticPath = resolve(root, `.${reqPath}`);
  if (!staticPath.startsWith(root + sep)) return fallback;

  try {
    return fs.statSync(staticPath).isFile() ? staticPath : fallback;
  } catch {
    return fallback;
  }
}
