# RAUFZEN MD BOT

**All-in-one • Multi Device • Fast** — the single WhatsApp bot by **RAUFZEN**.

[![Website](https://img.shields.io/badge/website-raufzen.github.io-111?style=for-the-badge&logo=googlechrome&logoColor=white)](https://raufzen.github.io)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](./LICENSE)

---

## What is this?

One bot, every feature that used to live across separate bots. 260+ commands,
all plugins in a single codebase, one pairing, one menu.

- Multi-device pairing with **pair code** (no QR needed)
- 260+ commands with a clean plugin system
- Group admin tools — kick, promote, mute, tagall, antilink, antidelete
- AI chat, downloaders (IG, FB, TikTok, YouTube, Spotify), sticker maker,
  image tools, games, Islamic tools, tools & utilities
- Legacy command names still work (e.g. `help`, `stiker`, `ytdl`, `fbdl`, `ttdl`)
- Channel: **♛ 𝐓𝐇𝐄 𝐊𝐈𝐍𝐆 𝐎𝐅 𝐁𝐎𝐓𝐒 ♛** — <https://whatsapp.com/channel/0029Vb8cNk517EmmKv2wW41n>
- Runs on a small VPS (512 MB RAM is enough)

## Requirements

- Node.js **20 or newer**
- npm
- 512 MB RAM minimum (1 GB recommended)
- Linux / ARM64 or x86_64

## Quick start

```bash
git clone https://github.com/raufzen/RAUFZEN-MD-ULTIMATE.git
cd RAUFZEN-MD-ULTIMATE
cp sample.env .env
npm install
npm start
```

Open `.env` and fill in:

| Variable | What it is |
|---|---|
| `PAIRING_NUMBER` | WhatsApp number to pair, digits with country code |
| `OWNER_NUMBER` | Bot owner number |
| `SESSION_ID` | Existing session id, if you have one (keep it secret) |
| `BOT_NAME` | `RAUFZEN MD BOT` |
| `PREFIXES` | Command prefixes, default `.,!,/` |

> **License required:** `LICENSE_ENFORCE=true` hai, isliye `license/license.json`
> ke bina bot start nahi hoga. Owner se key lo — details: [`license/README.txt`](./license/README.txt).

Start the bot, enter the pairing code shown in the console from
**WhatsApp → Linked devices → Link with phone number**, then send `.menu`.

## Run 24/7

```bash
npm install -g pm2
pm2 start index.js --name raufzen-md
pm2 save && pm2 startup
```

## Updating

```bash
git pull && npm install && pm2 restart raufzen-md
```

## Security

- License + anti-tamper system: see [`SECURITY.md`](./SECURITY.md).
- No user secrets (`.env`, passwords, API keys) are ever collected or sent anywhere.
- Never commit `.env`, `session/` or `data/`.
- Rotate your pairing session if it ever leaks.
- Keep the bot owner number private.

## License

MIT — see [`LICENSE`](./LICENSE).

---

**RAUFZEN MD BOT** · Owner **RAUFZEN** · <https://raufzen.github.io>
