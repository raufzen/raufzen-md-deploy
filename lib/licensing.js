/**
 * RAUFZEN MD BOT — Deployment control (license + tamper detection)
 *
 * Ye module sirf license aur code-integrity check karta hai.
 * Kisi user ka .env, password, API key ya email kabhi collect nahi karta.
 *
 * Control model:
 *  - License Ed25519 signed hota hai (private key sirf owner ke paas).
 *  - LICENSE_ENFORCE=true hone par invalid/missing license → bot start nahi hota.
 *  - Signed manifest core files ke SHA-256 rakhta hai; file modify → bot start nahi hota.
 */
import fs from 'fs';
import os from 'os';
import crypto from 'crypto';

export const CORE_FILES = [
    'index.js',
    'package.json',
    'lib/licensing.js',
    'lib/telegram-admin.js',
    'lib/update-check.js',
    'lib/commandHandler.js',
    'lib/messageHandler.js'
];

/** Stable JSON stringify (sorted keys) — signature ke liye */
export function canonical(value) {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
    const keys = Object.keys(value).sort();
    return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
}

export function verifySignature(payload, signatureB64, publicKeyPem) {
    try {
        const key = crypto.createPublicKey(publicKeyPem);
        return crypto.verify(null, Buffer.from(canonical(payload)), key, Buffer.from(signatureB64, 'base64'));
    } catch {
        return false;
    }
}

export function sha256File(file) {
    return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function readJsonSafe(file) {
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
        return null;
    }
}

export function enforcementEnabled() {
    return /^true$/i.test(String(process.env.LICENSE_ENFORCE || 'false').trim());
}

export function loadPublicKey() {
    const file = process.env.LICENSE_PUBKEY || './license/public.pem';
    try {
        return fs.readFileSync(file, 'utf8');
    } catch {
        return null;
    }
}

/**
 * License check.
 * @returns {{ok:boolean, enforce:boolean, reason:string, payload:object|null}}
 */
export function checkLicense() {
    const enforce = enforcementEnabled();
    const result = { ok: true, enforce, reason: 'enforcement disabled', payload: null };
    if (!enforce) return result;

    const publicKey = loadPublicKey();
    if (!publicKey) {
        return { ok: false, enforce, reason: 'license/public.pem missing', payload: null };
    }

    const file = process.env.LICENSE_FILE || './license/license.json';
    const doc = readJsonSafe(file);
    if (!doc || !doc.payload || !doc.sig) {
        return { ok: false, enforce, reason: `license file missing/invalid (${file})`, payload: null };
    }
    if (!verifySignature(doc.payload, doc.sig, publicKey)) {
        return { ok: false, enforce, reason: 'license signature invalid', payload: null };
    }

    const p = doc.payload;
    result.payload = p;

    if (p.expires) {
        const exp = Date.parse(p.expires);
        if (!Number.isFinite(exp) || exp < Date.now()) {
            return { ok: false, enforce, reason: `license expired on ${p.expires}`, payload: p };
        }
    }
    if (p.host) {
        const host = String(os.hostname() || '').toLowerCase();
        if (!host.includes(String(p.host).toLowerCase())) {
            return { ok: false, enforce, reason: `license bound to "${p.host}", this host is "${os.hostname()}"`, payload: p };
        }
    }

    result.reason = `valid license for ${p.name || p.id || 'user'}`;
    return result;
}

/**
 * Core files tamper check (signed manifest).
 * @returns {{ok:boolean, reason:string, enforce:boolean}}
 */
export function checkManifest() {
    const enforce = enforcementEnabled();
    if (!enforce) return { ok: true, enforce, reason: 'enforcement disabled' };

    const publicKey = loadPublicKey();
    if (!publicKey) return { ok: false, enforce, reason: 'license/public.pem missing' };

    const file = process.env.LICENSE_MANIFEST || './license/manifest.json';
    const doc = readJsonSafe(file);
    const payload = doc && doc.payload;
    if (!doc || !payload || !payload.files || !doc.sig) {
        return { ok: false, enforce, reason: `manifest missing/invalid (${file})` };
    }
    if (!verifySignature({ files: payload.files }, doc.sig, publicKey)) {
        return { ok: false, enforce, reason: 'manifest signature invalid' };
    }

    for (const rel of CORE_FILES) {
        const expected = payload.files[rel];
        if (!expected) return { ok: false, enforce, reason: `manifest entry missing: ${rel}` };
        let actual;
        try {
            actual = sha256File(rel);
        } catch {
            return { ok: false, enforce, reason: `core file missing: ${rel}` };
        }
        if (actual !== expected) {
            return { ok: false, enforce, reason: `core file modified: ${rel}` };
        }
    }
    return { ok: true, enforce, reason: 'core files intact' };
}

export function deploymentStatus() {
    const license = checkLicense();
    const manifest = checkManifest();
    const ok = license.ok && manifest.ok;
    return {
        ok,
        enforce: license.enforce,
        license,
        manifest,
        reason: !license.ok ? license.reason : (!manifest.ok ? manifest.reason : license.reason)
    };
}
