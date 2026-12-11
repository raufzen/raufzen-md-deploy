/**
 * RAUFZEN MD BOT — Owner Telegram control panel
 *
 * Sirf OWNER ke server par chalta hai (TG_TOKEN/TG_CHAT .env me).
 * Distributed zip me TG_TOKEN khaali hota hai, isliye users ka bot
 * owner ke panel se connect nahi hota aur na hi koi secret bhejta hai.
 *
 * Kya bhejta hai: hostname, OS, node version, bot version, uptime,
 * plugin count, license status. Kya NAHI bhejta: .env, passwords,
 * API keys, session, chats.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import axios from 'axios';
import { canonical, checkLicense } from './licensing.js';

const TOKEN = () => String(process.env.TG_TOKEN || '').trim();
const OWNER_CHAT = () => String(process.env.TG_CHAT || '').trim();
const OFFSET_FILE = path.resolve('./data/tg-offset.json');
const PRIVATE_KEY_PATH = process.env.RZ_LICENSE_KEY || path.join(process.env.HOME || os.homedir(), '.config/raufzen/license/ed25519-private.pem');

let running = false;
let offset = 0;

export function telegramEnabled() {
    return Boolean(TOKEN() && OWNER_CHAT());
}

function allowedIds() {
    const ids = new Set();
    if (OWNER_CHAT()) ids.add(OWNER_CHAT());
    for (const id of String(process.env.TG_ADMIN_IDS || '').split(',')) {
        const v = id.trim();
        if (v) ids.add(v);
    }
    return ids;
}

function api(method) {
    return `https://api.telegram.org/bot${TOKEN()}/${method}`;
}

export async function sendMessage(chatId, text) {
    const res = await axios.post(api('sendMessage'), {
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
    }, { timeout: 8000 });
    return res.data;
}

/** Owner ko ek alert bhejo (na ho sakay to chup rehna) */
export async function notifyOwner(text) {
    if (!telegramEnabled()) return false;
    try {
        await sendMessage(OWNER_CHAT(), text);
        return true;
    } catch (error) {
        console.error('[telegram] notify failed:', error.message);
        return false;
    }
}

function loadOffset() {
    try {
        const doc = JSON.parse(fs.readFileSync(OFFSET_FILE, 'utf8'));
        if (Number.isFinite(doc.offset)) offset = doc.offset;
    } catch { /* first run */ }
}

function saveOffset() {
    try {
        fs.mkdirSync(path.dirname(OFFSET_FILE), { recursive: true });
        fs.writeFileSync(OFFSET_FILE, JSON.stringify({ offset }));
    } catch { /* ignore */ }
}

function loadPrivateKey() {
    if (!fs.existsSync(PRIVATE_KEY_PATH)) return null;
    return fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');
}

function signPayload(payload) {
    const priv = loadPrivateKey();
    if (!priv) throw new Error(`private key missing: ${PRIVATE_KEY_PATH}`);
    const sig = crypto.sign(null, Buffer.from(canonical(payload)), crypto.createPrivateKey(priv));
    return { payload, sig: sig.toString('base64') };
}

function botVersion() {
    try {
        return JSON.parse(fs.readFileSync('./package.json', 'utf8')).version || 'unknown';
    } catch {
        return 'unknown';
    }
}

function statusText(ctx) {
    const lic = checkLicense();
    const mem = (process.memoryUsage().rss / 1024 / 1024).toFixed(0);
    return [
        '<b>RAUFZEN MD BOT — status</b>',
        `Host: <code>${os.hostname()}</code>`,
        `OS: ${os.platform()} ${os.arch()}`,
        `Node: ${process.version}`,
        `Bot: v${botVersion()}`,
        `Uptime: ${Math.floor(process.uptime() / 60)} min`,
        `RAM: ${mem} MB`,
        `Plugins: ${ctx?.commandHandler?.commands?.size ?? '?'}`,
        `License: ${lic.ok ? 'valid' : 'INVALID'} (${lic.reason})`
    ].join('\n');
}

async function handleCommand(msg, ctx) {
    const chatId = String(msg.chat.id);
    const fromId = String(msg.from?.id || '');
    if (!allowedIds().has(chatId) && !allowedIds().has(fromId)) {
        await sendMessage(chatId, '⛔ Not authorized.');
        return;
    }

    const text = String(msg.text || '').trim();
    const [rawCmd, ...args] = text.split(/\s+/);
    const cmd = rawCmd.replace(/@\w+$/, '').toLowerCase();

    if (cmd === '/start' || cmd === '/help') {
        await sendMessage(chatId, [
            '<b>RAUFZEN owner panel</b>',
            '/status — deployment status',
            '/license — current license',
            '/key &lt;name&gt; &lt;days&gt; [host] — license issue karo',
            '/manifest — core files sign/refresh',
            '/id — chat id'
        ].join('\n'));
        return;
    }

    if (cmd === '/id') {
        await sendMessage(chatId, `chat: <code>${chatId}</code>\nuser: <code>${fromId}</code>`);
        return;
    }

    if (cmd === '/status') {
        await sendMessage(chatId, statusText(ctx));
        return;
    }

    if (cmd === '/license') {
        let doc = null;
        try {
            doc = JSON.parse(fs.readFileSync(process.env.LICENSE_FILE || './license/license.json', 'utf8'));
        } catch { /* none */ }
        if (!doc) {
            await sendMessage(chatId, 'License file nahi mila.');
            return;
        }
        const p = doc.payload || {};
        await sendMessage(chatId, [
            '<b>Current license</b>',
            `Name: ${p.name || '-'}`,
            `ID: <code>${p.id || '-'}</code>`,
            `Plan: ${p.plan || '-'}`,
            `Issued: ${p.issued || '-'}`,
            `Expires: ${p.expires || '-'}`,
            `Host: ${p.host || 'any'}`
        ].join('\n'));
        return;
    }

    if (cmd === '/key') {
        const [name, daysRaw, host] = args;
        const days = Number(daysRaw || 30);
        if (!name || !Number.isFinite(days) || days <= 0) {
            await sendMessage(chatId, 'Usage: /key &lt;name&gt; &lt;days&gt; [host]');
            return;
        }
        if (!loadPrivateKey()) {
            await sendMessage(chatId, `Private key nahi mili:\n<code>${PRIVATE_KEY_PATH}</code>`);
            return;
        }
        const now = new Date();
        const payload = {
            id: crypto.randomBytes(8).toString('hex'),
            name,
            plan: 'standard',
            issued: now.toISOString(),
            expires: new Date(now.getTime() + days * 86400000).toISOString()
        };
        if (host) payload.host = host;
        const doc = signPayload(payload);
        await sendMessage(chatId, [
            `<b>License for ${name}</b> (${days} days)`,
            'User ko ye <code>license/license.json</code> me save karne ko bolo:',
            `<pre>${JSON.stringify(doc, null, 2)}</pre>`
        ].join('\n'));
        return;
    }

    if (cmd === '/manifest') {
        try {
            const { CORE_FILES } = await import('./licensing.js');
            const { sha256File } = await import('./licensing.js');
            const files = {};
            for (const rel of CORE_FILES) files[rel] = sha256File(rel);
            const doc = signPayload({ files });
            fs.mkdirSync('./license', { recursive: true });
            fs.writeFileSync('./license/manifest.json', JSON.stringify(doc, null, 2));
            await sendMessage(chatId, `✅ Manifest signed (${Object.keys(files).length} files).`);
        } catch (error) {
            await sendMessage(chatId, `❌ Manifest failed: ${error.message}`);
        }
        return;
    }
}

async function poll(ctx) {
    if (!telegramEnabled()) return;
    try {
        const res = await axios.get(api('getUpdates'), {
            params: { offset, timeout: 25, allowed_updates: JSON.stringify(['message']) },
            timeout: 35000
        });
        for (const update of res.data?.result || []) {
            offset = update.update_id + 1;
            if (update.message) {
                await handleCommand(update.message, ctx).catch((error) => console.error('[telegram] cmd error:', error.message));
            }
        }
        if ((res.data?.result || []).length) saveOffset();
    } catch (error) {
        if (!/ECONNABORTED|timeout/i.test(error.message)) {
            console.error('[telegram] poll error:', error.message);
        }
    }
}

export function startTelegramAdmin(ctx) {
    if (!telegramEnabled() || running) return;
    running = true;
    loadOffset();
    console.log('[telegram] owner panel started');
    (async () => {
        while (running) {
            await poll(ctx);
            await new Promise((resolve) => setTimeout(resolve, 2000));
        }
    })();
}

export function stopTelegramAdmin() {
    running = false;
}
