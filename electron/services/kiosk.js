import { app, safeStorage, net } from 'electron';
import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { resolveDashApiUrl } from './dashApiPath.js';

const DEFAULT_DASH_ORIGIN = 'https://dash.ibooth.arwndoprtma.space';

function getKioskDir() {
  const dir = path.join(app.getPath('userData'), 'kiosk');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  return dir;
}

function getDeviceFilePath() {
  return path.join(getKioskDir(), 'device.json');
}

function getVaultFilePath() {
  return path.join(getKioskDir(), 'auth-vault.json');
}

function getGuestSessionFilePath() {
  return path.join(getKioskDir(), 'guest-session.json');
}

function generateDeviceId() {
  const plat = String(process.platform || 'app').toUpperCase();
  const hex = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `IBOOTH-${plat}-${hex}`;
}

function defaultDeviceState() {
  return {
    deviceId: generateDeviceId(),
    deviceName: os.hostname() || 'iBooth Kiosk',
    kioskModeEnabled: false,
    kioskUuid: null,
    tenantId: null,
    merchantName: '',
    defaultPriceIdr: 25000,
    reprintPriceIdr: null,
    printCount: 0,
    paperCapacity: 0,
    rememberMe: true,
    rememberedEmail: '',
  };
}

export function getKioskState() {
  const filePath = getDeviceFilePath();
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object' && parsed.deviceId) {
        return {
          ...defaultDeviceState(),
          ...parsed,
          deviceId: String(parsed.deviceId),
        };
      }
    }
  } catch (err) {
    console.warn('[Kiosk] Failed to read device.json, regenerating defaults:', err?.message || err);
  }

  const initial = defaultDeviceState();
  try {
    fs.writeFileSync(filePath, JSON.stringify(initial, null, 2), { mode: 0o600 });
  } catch (err) {
    console.warn('[Kiosk] Failed to persist initial device.json:', err?.message || err);
  }
  return initial;
}

const ALLOWED_STATE_KEYS = [
  'deviceName',
  'kioskModeEnabled',
  'kioskUuid',
  'tenantId',
  'merchantName',
  'defaultPriceIdr',
  'reprintPriceIdr',
  'printCount',
  'paperCapacity',
  'rememberMe',
  'rememberedEmail',
];

export function saveKioskState(partial) {
  const current = getKioskState();
  const next = { ...current };

  if (partial && typeof partial === 'object') {
    for (const key of ALLOWED_STATE_KEYS) {
      if (partial[key] !== undefined) {
        next[key] = partial[key];
      }
    }
  }

  try {
    fs.writeFileSync(getDeviceFilePath(), JSON.stringify(next, null, 2), { mode: 0o600 });
  } catch (err) {
    console.error('[Kiosk] Failed to save device.json:', err?.message || err);
  }
  return next;
}

function sanitizeGuestSession(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const boothPass = raw.boothPass && typeof raw.boothPass === 'object'
    ? {
        id: String(raw.boothPass.id || ''),
        templateId: raw.boothPass.templateId ? String(raw.boothPass.templateId) : null,
        type: String(raw.boothPass.type || 'paid'),
        source: String(raw.boothPass.source || ''),
        orderId: raw.boothPass.orderId ? String(raw.boothPass.orderId) : null,
        transactionId: raw.boothPass.transactionId ? String(raw.boothPass.transactionId) : null,
        grantedAt: Number(raw.boothPass.grantedAt) || Date.now(),
        expiresAt: raw.boothPass.expiresAt ? String(raw.boothPass.expiresAt) : null,
      }
    : null;
  if (boothPass && !boothPass.id) {
    return null;
  }
  return {
    boothPass,
    kioskStep: typeof raw.kioskStep === 'string' ? raw.kioskStep : 'none',
    kioskSessionEndsAt: Number(raw.kioskSessionEndsAt) || null,
    kioskSessionDurationMs: Number(raw.kioskSessionDurationMs) || 0,
    kioskGraceUsed: Boolean(raw.kioskGraceUsed),
  };
}

export function getGuestSession() {
  try {
    const filePath = getGuestSessionFilePath();
    if (!fs.existsSync(filePath)) return null;
    return sanitizeGuestSession(JSON.parse(fs.readFileSync(filePath, 'utf8')));
  } catch (err) {
    console.warn('[Kiosk] Failed to read guest-session.json:', err?.message || err);
    return null;
  }
}

export function saveGuestSession(session) {
  const next = sanitizeGuestSession(session);
  try {
    if (!next) {
      if (fs.existsSync(getGuestSessionFilePath())) {
        fs.unlinkSync(getGuestSessionFilePath());
      }
      return null;
    }
    fs.writeFileSync(getGuestSessionFilePath(), JSON.stringify(next, null, 2), { mode: 0o600 });
    return next;
  } catch (err) {
    console.error('[Kiosk] Failed to save guest-session.json:', err?.message || err);
    return next;
  }
}

export function clearGuestSession() {
  return saveGuestSession(null);
}

export function incrementPrintCount(copies = 1) {
  const current = getKioskState();
  const delta = Math.max(1, Number.parseInt(copies, 10) || 1);
  return saveKioskState({ printCount: Math.max(0, Number(current.printCount) || 0) + delta });
}

function readVaultMap() {
  const filePath = getVaultFilePath();
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // Ignore corrupted vault file
  }
  return {};
}

function writeVaultMap(map) {
  try {
    fs.writeFileSync(getVaultFilePath(), JSON.stringify(map, null, 2), { mode: 0o600 });
    return true;
  } catch (err) {
    console.error('[Kiosk] Failed to write auth-vault.json:', err?.message || err);
    return false;
  }
}

export function getAuthItem(key) {
  if (typeof key !== 'string' || !key) return null;
  const vault = readVaultMap();
  const raw = vault[key];
  if (typeof raw !== 'string') return null;

  try {
    if (raw.startsWith('enc:v1:')) {
      if (!safeStorage.isEncryptionAvailable()) return null;
      const buf = Buffer.from(raw.slice('enc:v1:'.length), 'base64');
      return safeStorage.decryptString(buf);
    }
    if (raw.startsWith('b64:v1:')) {
      return Buffer.from(raw.slice('b64:v1:'.length), 'base64').toString('utf8');
    }
  } catch (err) {
    console.warn('[Kiosk] Failed to decrypt auth item:', err?.message || err);
    return null;
  }
  return null;
}

export function setAuthItem(key, value) {
  if (typeof key !== 'string' || !key) return false;
  const vault = readVaultMap();
  const str = String(value ?? '');
  try {
    if (safeStorage.isEncryptionAvailable()) {
      const encrypted = safeStorage.encryptString(str).toString('base64');
      vault[key] = `enc:v1:${encrypted}`;
    } else {
      vault[key] = `b64:v1:${Buffer.from(str, 'utf8').toString('base64')}`;
    }
    return writeVaultMap(vault);
  } catch (err) {
    console.error('[Kiosk] Failed to encrypt auth item:', err?.message || err);
    return false;
  }
}

export function removeAuthItem(key) {
  if (typeof key !== 'string' || !key) return false;
  const vault = readVaultMap();
  if (!(key in vault)) return true;
  delete vault[key];
  return writeVaultMap(vault);
}

export function clearAuthVaultIfNotRemembered() {
  const state = getKioskState();
  if (state.rememberMe === false) {
    writeVaultMap({});
  }
}

function getAllowedDashOrigins() {
  const origins = new Set([
    DEFAULT_DASH_ORIGIN,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  const envUrl = process.env.VITE_DASH_API_URL;
  if (envUrl) {
    try {
      origins.add(new URL(envUrl).origin);
    } catch {
      // Ignore invalid env URL
    }
  }
  return origins;
}

export async function dashApiRequest({ baseUrl, path: apiPath, method = 'GET', token, body }) {
  let parsedBase;
  try {
    parsedBase = new URL(baseUrl || DEFAULT_DASH_ORIGIN);
  } catch {
    return { ok: false, status: 400, data: { error: 'Invalid Dash API baseUrl' } };
  }

  if (!getAllowedDashOrigins().has(parsedBase.origin)) {
    return { ok: false, status: 403, data: { error: `Untrusted Dash API origin: ${parsedBase.origin}` } };
  }

  const targetUrl = resolveDashApiUrl(parsedBase.origin, apiPath);
  if (!targetUrl) {
    return { ok: false, status: 400, data: { error: 'Invalid API path' } };
  }

  const headers = {
    Accept: 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await net.fetch(targetUrl, {
    method: String(method || 'GET').toUpperCase(),
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const rawText = await response.text().catch(() => '');
  let data = null;
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    data = { error: rawText || `HTTP ${response.status}` };
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
  };
}
