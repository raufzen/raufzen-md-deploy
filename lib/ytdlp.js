// RAUFZEN MD BOT - YouTube downloader (yt-dlp)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BIN = path.join(ROOT, 'yt-dlp');
const BIN_URL = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux';

let ensuring = null;

async function ensureBinary() {
    if (fs.existsSync(BIN)) return;
    if (!ensuring) {
        ensuring = (async () => {
            console.log('[ytdlp] downloading binary...');
            const res = await fetch(BIN_URL, { signal: AbortSignal.timeout(180000) });
            if (!res.ok) throw new Error('yt-dlp binary download failed: ' + res.status);
            fs.writeFileSync(BIN, Buffer.from(await res.arrayBuffer()));
            fs.chmodSync(BIN, 0o755);
            console.log('[ytdlp] ready');
        })().finally(() => { ensuring = null; });
    }
    await ensuring;
}

function run(args, timeoutMs = 240000) {
    return new Promise((resolve) => {
        const child = spawn(BIN, args, { cwd: ROOT });
        let out = '';
        const timer = setTimeout(() => {
            child.kill('SIGKILL');
            resolve({ code: 'timeout', out });
        }, timeoutMs);
        child.stdout.on('data', (d) => { out += d.toString(); });
        child.stderr.on('data', (d) => { out += d.toString(); });
        child.on('close', (code) => { clearTimeout(timer); resolve({ code, out }); });
        child.on('error', (e) => { clearTimeout(timer); resolve({ code: 'spawn-error', out: String(e.message) }); });
    });
}

export async function downloadYouTube(url, { audio = true, maxHeight = 480 } = {}) {
    await ensureBinary();
    const base = path.join(ROOT, 'temp', 'dl');
    fs.mkdirSync(base, { recursive: true });
    const outDir = fs.mkdtempSync(path.join(base, 'r-'));

    const format = audio
        ? '140/bestaudio[ext=m4a]/bestaudio'
        : `b[height<=${maxHeight}][ext=mp4]/b[height<=${maxHeight}]/b`;

    const { code, out } = await run([
        '-f', format,
        '--no-playlist',
        '--no-warnings',
        '--no-progress',
        '--restrict-filenames',
        '--socket-timeout', '20',
        '--retries', '3',
        '-o', path.join(outDir, '%(title).70B.%(ext)s'),
        url
    ]);

    const files = fs.existsSync(outDir) ? fs.readdirSync(outDir).filter((f) => !f.endsWith('.part')) : [];
    if (!files.length) {
        fs.rmSync(outDir, { recursive: true, force: true });
        const tail = out.split('\n').filter(Boolean).slice(-2).join(' | ').slice(0, 200);
        throw new Error(code === 'timeout' ? 'Download timed out' : (tail || 'Download failed'));
    }

    const file = path.join(outDir, files[0]);
    const title = files[0].replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim() || 'media';
    return {
        file,
        title,
        ext: path.extname(files[0]).slice(1).toLowerCase(),
        size: fs.statSync(file).size,
        cleanup: () => fs.rmSync(outDir, { recursive: true, force: true })
    };
}

export default { downloadYouTube };
