#!/usr/bin/env node
/**
 * RAUFZEN License Tool (owner-only)
 *
 * Usage:
 *   node tools/license.js keygen
 *   node tools/license.js issue --name "User" --days 30 [--host vps-name] [--out license/license.json]
 *   node tools/license.js manifest
 *   node tools/license.js verify
 *
 * Private key kabhi repo/zip me na rakho. Default path:
 *   ~/.config/raufzen/license/ed25519-private.pem
 * Env override: RZ_LICENSE_KEY
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { CORE_FILES, canonical, sha256File } from '../lib/licensing.js';

const HOME = process.env.HOME || os.homedir();
const PRIVATE_KEY_PATH = process.env.RZ_LICENSE_KEY || path.join(HOME, '.config/raufzen/license/ed25519-private.pem');
const PUBLIC_KEY_PATH = process.env.RZ_LICENSE_PUB || path.resolve('license/public.pem');
const LICENSE_PATH = path.resolve('license/license.json');
const MANIFEST_PATH = path.resolve('license/manifest.json');

function ensureDir(file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
}

function keygen(force = false) {
    if (fs.existsSync(PRIVATE_KEY_PATH) && !force) {
        console.log(`Private key already exists: ${PRIVATE_KEY_PATH}`);
    } else {
        const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
        ensureDir(PRIVATE_KEY_PATH);
        fs.writeFileSync(PRIVATE_KEY_PATH, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
        ensureDir(PUBLIC_KEY_PATH);
        fs.writeFileSync(PUBLIC_KEY_PATH, publicKey.export({ type: 'spki', format: 'pem' }));
        console.log(`Private key: ${PRIVATE_KEY_PATH} (mode 600)`);
    }
    const priv = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');
    const pub = crypto.createPublicKey(priv).export({ type: 'spki', format: 'pem' });
    ensureDir(PUBLIC_KEY_PATH);
    fs.writeFileSync(PUBLIC_KEY_PATH, pub);
    console.log(`Public key : ${PUBLIC_KEY_PATH}`);
}

function loadPrivateKey() {
    if (!fs.existsSync(PRIVATE_KEY_PATH)) {
        throw new Error(`Private key not found: ${PRIVATE_KEY_PATH} (run: node tools/license.js keygen)`);
    }
    return fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');
}

function sign(payload) {
    const priv = loadPrivateKey();
    const sig = crypto.sign(null, Buffer.from(canonical(payload)), crypto.createPrivateKey(priv));
    return { payload, sig: sig.toString('base64') };
}

function parseArgs(argv) {
    const out = {};
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a.startsWith('--')) {
            const key = a.slice(2);
            const next = argv[i + 1];
            if (next && !next.startsWith('--')) { out[key] = next; i++; }
            else out[key] = true;
        }
    }
    return out;
}

function issue(opts) {
    const days = Number(opts.days || 30);
    if (!opts.name) throw new Error('--name required');
    if (!Number.isFinite(days) || days <= 0) throw new Error('--days must be a positive number');
    const now = new Date();
    const exp = new Date(now.getTime() + days * 86400000);
    const payload = {
        id: opts.id || crypto.randomBytes(8).toString('hex'),
        name: String(opts.name),
        plan: opts.plan || 'standard',
        issued: now.toISOString(),
        expires: exp.toISOString()
    };
    if (opts.host) payload.host = String(opts.host);
    const doc = sign(payload);
    const out = path.resolve(opts.out || LICENSE_PATH);
    ensureDir(out);
    fs.writeFileSync(out, JSON.stringify(doc, null, 2));
    console.log(`License issued for ${payload.name} (${days} days) -> ${out}`);
    console.log(JSON.stringify(doc));
}

function manifest() {
    const files = {};
    for (const rel of CORE_FILES) {
        if (!fs.existsSync(rel)) throw new Error(`Missing core file: ${rel}`);
        files[rel] = sha256File(rel);
    }
    const doc = sign({ files });
    ensureDir(MANIFEST_PATH);
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(doc, null, 2));
    console.log(`Manifest signed -> ${MANIFEST_PATH}`);
    for (const [k, v] of Object.entries(files)) console.log(`  ${v.slice(0, 12)}…  ${k}`);
}

async function verify() {
    process.env.LICENSE_ENFORCE = 'true';
    const { deploymentStatus } = await import('../lib/licensing.js');
    const s = deploymentStatus();
    console.log(JSON.stringify({
        ok: s.ok,
        enforce: s.enforce,
        reason: s.reason,
        license: s.license.reason,
        manifest: s.manifest.reason
    }, null, 2));
    process.exit(s.ok ? 0 : 1);
}

const [, , cmd, ...rest] = process.argv;
const opts = parseArgs(rest);

try {
    switch (cmd) {
        case 'keygen': keygen(Boolean(opts.force)); break;
        case 'issue': issue(opts); break;
        case 'manifest': manifest(); break;
        case 'verify': await verify(); break;
        default:
            console.log(`RAUFZEN license tool\n\nCommands:\n  keygen\n  issue --name "User" --days 30 [--host name] [--out file]\n  manifest\n  verify`);
            process.exit(1);
    }
} catch (error) {
    console.error('ERROR:', error.message);
    process.exit(1);
}
