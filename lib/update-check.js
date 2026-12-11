/**
 * RAUFZEN MD BOT — update check
 * Remote version manifest se compare karta hai. Koi user data nahi bhejta.
 */
import fs from 'fs';

const DEFAULT_URL = 'https://raw.githubusercontent.com/raufzen/RAUFZEN-MD-ULTIMATE/main/package.json';

function localVersion() {
    try {
        return JSON.parse(fs.readFileSync('./package.json', 'utf8')).version || '0.0.0';
    } catch {
        return '0.0.0';
    }
}

function cmp(a, b) {
    const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
        if ((pa[i] || 0) > (pb[i] || 0)) return 1;
        if ((pa[i] || 0) < (pb[i] || 0)) return -1;
    }
    return 0;
}

export async function checkForUpdates() {
    if (!/^true$/i.test(String(process.env.UPDATE_CHECK || 'true'))) {
        return { ok: true, skipped: true, current: localVersion(), latest: null };
    }
    const url = process.env.UPDATE_URL || DEFAULT_URL;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
        const res = await fetch(url, { signal: controller.signal, headers: { 'cache-control': 'no-cache' } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const remote = await res.json();
        const current = localVersion();
        const latest = String(remote.version || '0.0.0');
        return { ok: true, current, latest, outdated: cmp(latest, current) > 0 };
    } catch (error) {
        return { ok: false, current: localVersion(), latest: null, error: error.message };
    } finally {
        clearTimeout(timer);
    }
}
