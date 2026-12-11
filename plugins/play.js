import yts from 'yt-search';
import fs from 'node:fs';
import { downloadYouTube } from '../lib/ytdlp.js';

const audioMime = (ext) => ext === 'm4a' ? 'audio/mp4' : ext === 'webm' ? 'audio/webm' : (ext === 'ogg' || ext === 'opus') ? 'audio/ogg' : 'audio/mpeg';

export default {
    command: 'play',
    aliases: ['plays', 'music'],
    category: 'music',
    description: 'Search and download a song as audio from YouTube',
    usage: '.play <song name>',
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const query = args.join(' ').trim();
        if (!query) {
            return sock.sendMessage(chatId, { text: '*Which song do you want to play?*\nUsage: .play <song name>' }, { quoted: message });
        }
        let media;
        try {
            await sock.sendMessage(chatId, { text: '🔍 *Searching...*' }, { quoted: message });
            const { videos } = await yts(query);
            if (!videos?.length) {
                return sock.sendMessage(chatId, { text: '❌ *No results found!*' }, { quoted: message });
            }
            const video = videos[0];
            await sock.sendMessage(chatId, {
                text: `✅ *Found:* ${video.title}\n⏱️ ${video.timestamp}\n👤 ${video.author.name}\n\n⏳ *Downloading...*`
            }, { quoted: message });

            media = await downloadYouTube(video.url, { audio: true });
            if (media.size > 60 * 1024 * 1024) throw new Error('File too large');

            let thumbnailBuffer;
            try {
                const img = await fetch(video.thumbnail, { signal: AbortSignal.timeout(15000) });
                if (img.ok) thumbnailBuffer = Buffer.from(await img.arrayBuffer());
            } catch { /* no thumbnail */ }

            await sock.sendMessage(chatId, {
                audio: fs.readFileSync(media.file),
                mimetype: audioMime(media.ext),
                fileName: `${media.title}.${media.ext || 'm4a'}`,
                contextInfo: {
                    externalAdReply: {
                        title: media.title,
                        body: `${video.author.name} • ${video.timestamp}`,
                        thumbnail: thumbnailBuffer,
                        mediaType: 2,
                        sourceUrl: video.url
                    }
                }
            }, { quoted: message });
        } catch (err) {
            console.error('Play error:', err.message);
            await sock.sendMessage(chatId, { text: `❌ *Failed:* ${err.message}` }, { quoted: message });
        } finally {
            if (media) try { media.cleanup(); } catch { /* ignore */ }
        }
    }
};
