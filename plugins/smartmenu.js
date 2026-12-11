import config from '../config.js';
import CommandHandler from '../lib/commandHandler.js';
import fs from 'fs';
import path from 'path';
const menuEmojis = ['✨', '🌟', '⭐', '💫', '🎯', '🎨', '🎪', '🎭'];
const activeEmojis = ['✅', '🟢', '💚', '✔️', '☑️'];
const disabledEmojis = ['❌', '🔴', '⛔', '🚫', '❎'];
const fastEmojis = ['⚡', '🚀', '💨', '⏱️', '🔥'];
const slowEmojis = ['🐢', '🐌', '⏳', '⌛', '🕐'];
const categoryEmojis = {
    general: ['📱', '🔧', '⚙️', '🛠️'],
    owner: ['👑', '🔱', '💎', '🎖️'],
    admin: ['🛡️', '⚔️', '🔐', '👮'],
    group: ['👥', '👫', '🧑‍🤝‍🧑', '👨‍👩‍👧‍👦'],
    download: ['📥', '⬇️', '💾', '📦'],
    ai: ['🤖', '🧠', '💭', '🎯'],
    search: ['🔍', '🔎', '🕵️', '📡'],
    apks: ['📲', '📦', '💿', '🗂️'],
    info: ['ℹ️', '📋', '📊', '📄'],
    fun: ['🎮', '🎲', '🎰', '🎪'],
    stalk: ['👀', '🔭', '🕵️', '🎯'],
    games: ['🎮', '🕹️', '🎯', '🏆'],
    images: ['🖼️', '📸', '🎨', '🌄'],
    menu: ['📜', '📋', '📑', '📚'],
    tools: ['🔨', '🔧', '⚡', '🛠️'],
    stickers: ['🎭', '😀', '🎨', '🖼️'],
    quotes: ['💬', '📖', '✍️', '💭'],
    music: ['🎵', '🎶', '🎧', '🎤'],
    utility: ['📂', '🔧', '⚙️', '🛠️']
};
function getRandomEmoji(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}
function getCategoryEmoji(category) {
    const emojis = categoryEmojis[category.toLowerCase()] || ['📂', '📁', '🗂️', '📋'];
    return getRandomEmoji(emojis);
}
function formatTime() {
    const now = new Date();
    const options = {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: config.timeZone || 'UTC'
    };
    return now.toLocaleTimeString('en-US', options);
}
export default {
    command: 'smenu',
    aliases: ['shelp', 'smart', 'help2'],
    category: 'general',
    description: 'Interactive smart menu with live status',
    usage: '.smenu',
    isPrefixless: true,
    async handler(sock, message, args, context) {
        const chatId = context.chatId || message.key.remoteJid;
        try {
            const imagePath = path.join(process.cwd(), 'assets/thumb.png');
            const thumbnail = fs.existsSync(imagePath) ? fs.readFileSync(imagePath) : null;
            const categories = Array.from(CommandHandler.categories.keys());
            const stats = CommandHandler.getDiagnostics();
            // Aliases bhi menu me dikhao
            const aliasMap = new Map();
            for (const [alias, main] of CommandHandler.aliases) {
                const key = String(main).toLowerCase();
                if (!aliasMap.has(key)) aliasMap.set(key, []);
                aliasMap.get(key).push(alias);
            }
            const totalCommands = new Set([...CommandHandler.commands.keys(), ...CommandHandler.aliases.keys()]).size;
            const menuEmoji = getRandomEmoji(menuEmojis);
            const activeEmoji = getRandomEmoji(activeEmojis);
            const disabledEmoji = getRandomEmoji(disabledEmojis);
            const fastEmoji = getRandomEmoji(fastEmojis);
            const slowEmoji = getRandomEmoji(slowEmojis);
            let menuText = `${menuEmoji} *${config.botName || 'RAUFZEN MD BOT'}* ${menuEmoji}\n\n`;
            menuText += `┏━━━━━━━━━━━━━━━━┓\n`;
            menuText += `┃ 📱 *Bot:* ${config.botName || 'RAUFZEN MD BOT'}\n`;
            menuText += `┃ 🔖 *Version:* ${config.version || '6.0.0'}\n`;
            menuText += `┃ 👤 *Owner:* ${config.botOwner || 'Unknown'}\n`;
            menuText += `┃ ⏰ *Time:* ${formatTime()}\n`;
            menuText += `┃ ℹ️ *Prefix:* ${config.prefixes ? config.prefixes.join(', ') : '.'}\n`;
            menuText += `┃ 📊 *Plugins:* ${CommandHandler.commands.size}\n`;
            menuText += `┗━━━━━━━━━━━━━━━━┛\n\n`;
            const topCmds = stats.slice(0, 3).filter(s => s.usage > 0);
            if (topCmds.length > 0) {
                menuText += `🔥 *TOP COMMANDS:*\n`;
                topCmds.forEach((c, i) => {
                    const rank = i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉';
                    menuText += `${rank} .${c.command} • ${c.usage} uses\n`;
                });
                menuText += `\n`;
            }
            for (const cat of categories) {
                const catEmoji = getCategoryEmoji(cat);
                menuText += `${catEmoji} *${cat.toUpperCase()}*\n`;
                menuText += `┌─────────────────\n`;
                const catCmds = CommandHandler.getCommandsByCategory(cat);
                catCmds.forEach((cmdName, index) => {
                    const isLast = index === catCmds.length - 1;
                    const prefix = isLast ? '└' : '├';
                    const isOff = CommandHandler.disabledCommands.has(cmdName.toLowerCase());
                    const cmdStats = stats.find(s => s.command === cmdName.toLowerCase());
                    const statusIcon = isOff ? disabledEmoji : activeEmoji;
                    const aliasesForCmd = aliasMap.get(String(cmdName).toLowerCase());
                    const aliasText = aliasesForCmd && aliasesForCmd.length ? ` (${aliasesForCmd.join(', ')})` : '';
                    let speedTag = '';
                    if (cmdStats && !isOff) {
                        const ms = parseFloat(cmdStats.average_speed);
                        if (ms > 0 && ms < 100)
                            speedTag = ` ${fastEmoji}`;
                        else if (ms > 1000)
                            speedTag = ` ${slowEmoji}`;
                    }
                    menuText += `${prefix}─ ${statusIcon} .${cmdName}${aliasText}${speedTag}\n`;
                });
                menuText += `\n`;
            }
            menuText += `┌────────────────\n`;
            menuText += `├  💡 *LEGEND*\n`;
            menuText += `├─ ${activeEmoji} Active Command\n`;
            menuText += `├─ ${disabledEmoji} Disabled Command\n`;
            menuText += `├─ ${fastEmoji} Fast Response\n`;
            menuText += `├─ ${slowEmoji} Slow Response\n`;
            menuText += `⁠└────────────────`;
            const contextInfo = {
                forwardingScore: 1,
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: '120363413089062992@newsletter',
                    newsletterName: 'RAUFZEN MD BOT',
                    serverMessageId: -1
                }
            };
            // WhatsApp media caption limit ~1024 chars hai.
            // Menu lamba ho to text-only bhejo, warna commands cut ho jaate hain.
            const messageOptions = (thumbnail && menuText.length <= 900)
                ? { image: thumbnail, caption: menuText, contextInfo }
                : { text: menuText, contextInfo };
            await sock.sendMessage(chatId, messageOptions, { quoted: message });
        }
        catch (error) {
            console.error('Menu Error:', error);
            await sock.sendMessage(chatId, {
                text: `❌ *Menu Error*\n\n${error.message}`
            }, { quoted: message });
        }
    }
};
