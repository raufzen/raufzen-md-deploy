import yts from 'yt-search';
import fs from 'node:fs';
import { downloadYouTube } from '../lib/ytdlp.js';

const audioMime = (ext) => ext === 'm4a' ? 'audio/mp4' : ext === 'webm' ? 'audio/webm' : (ext === 'ogg' || ext === 'opus') ? 'audio/ogg' : 'audio/mpeg';

export default {
    command: 'song',
    aliases: ['audio', 'mp3'],
    category: 'music',
    description: 'Download song from YouTube',
    usage: '.song <song name | youtube link>',
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        const query = args.join(' ').trim();
        if (!query) {
            return sock.sendMessage(chatId, { text: '🎵 *Song Downloader*\n\nUsage:\n.song <song name | YouTube link>' }, { quoted: message });
        }
        let media;
        try {
            let video;
            if (query.includes('youtube.com') || query.includes('youtu.be')) {
                video = { url: query, title: query };
            } else {
                const { videos } = await yts(query);
                if (!videos?.length) return sock.sendMessage(chatId, { text: '❌ No results found.' }, { quoted: message });
                video = videos[0];
            }
            if (video.thumbnail) {
                await sock.sendMessage(chatId, {
                    image: { url: video.thumbnail },
                    caption: `🎶 *${video.title || query}*\n⏱ ${video.timestamp || ''}\n\n⏳ Downloading...`
                }, { quoted: message });
            }
            media = await downloadYouTube(video.url, { audio: true });
            if (media.size > 60 * 1024 * 1024) throw new Error('File too large');
            await sock.sendMessage(chatId, {
                audio: fs.readFileSync(media.file),
                mimetype: audioMime(media.ext),
                fileName: `${media.title}.${media.ext || 'm4a'}`,
                ptt: false
            }, { quoted: message });
        } catch (err) {
            console.error('Song plugin error:', err.message);
            await sock.sendMessage(chatId, { text: `❌ Failed: ${err.message}` }, { quoted: message });
        } finally {
            if (media) try { media.cleanup(); } catch { /* ignore */ }
        }
    }
};
