const MAX_DECODE_PASSES = 3;

function fullyDecodePathname(pathname) {
  let current = pathname;
  for (let i = 0; i < MAX_DECODE_PASSES; i += 1) {
    let decoded;
    try {
      decoded = decodeURIComponent(current);
    } catch {
      return null;
    }
    if (decoded === current) return current;
    current = decoded;
  }
  return current;
}

function hasDotSegment(pathname) {
  return pathname.split('/').some((segment) => segment === '.' || segment === '..');
}

export function resolveDashApiUrl(baseOrigin, apiPath) {
  if (typeof baseOrigin !== 'string' || !baseOrigin) return null;
  if (typeof apiPath !== 'string' || !apiPath.startsWith('/')) return null;
  if (/[\\\0\r\n]/.test(apiPath)) return null;

  let resolved;
  try {
    resolved = new URL(apiPath, baseOrigin);
  } catch {
    return null;
  }

  if (resolved.origin !== baseOrigin) return null;
  if (resolved.username || resolved.password) return null;

  const decodedPath = fullyDecodePathname(resolved.pathname);
  if (!decodedPath || hasDotSegment(decodedPath)) return null;
  if (decodedPath !== '/api' && !decodedPath.startsWith('/api/')) return null;

  let normalized;
  try {
    normalized = new URL(decodedPath + resolved.search, baseOrigin);
  } catch {
    return null;
  }
  if (normalized.origin !== baseOrigin) return null;
  if (normalized.pathname !== '/api' && !normalized.pathname.startsWith('/api/')) return null;

  return normalized.href;
}
