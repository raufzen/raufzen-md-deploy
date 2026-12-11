# SECURITY — RAUFZEN MD BOT

## Deployment control (owner ke liye)

Bot me **license + anti-tamper** system hai. Iska maqsad sirf ye hai ki
bina permission bot na chale aur modified core code na chale.

### Kya hota hai

- **License**: Ed25519 signed `license/license.json`.
  - `LICENSE_ENFORCE=true` (default) → license na ho, expire ho, ya host mismatch ho to bot start nahi hota.
  - Private key sirf owner ke paas (`~/.config/raufzen/license/ed25519-private.pem`).
- **Anti-tamper**: `license/manifest.json` core files ke SHA-256 rakhta hai.
  - Core file modify → bot start nahi hota ("core file modified").
- **Owner Telegram panel** (`lib/telegram-admin.js`):
  - Sirf owner ke server par chalta hai jab `.env` me `TG_TOKEN` + `TG_CHAT` set ho.
  - Commands: `/status`, `/license`, `/key <name> <days> [host]`, `/manifest`.
  - Distributed zip me token khaali hota hai.

### Kya collect NAHI hota

- `.env` / passwords / VPS credentials / email
- API keys, session, chats, contacts
- Koi bhi user ka secret ya personal data

Owner panel sirf ye bhejta hai: hostname, OS, node/bot version, uptime, RAM,
plugin count, license status — aur wo bhi **sirf owner ke apne server par**,
jahan token configured hai.

### Honest limitation

Client-side license/tamper check ko koi bhi determined user code edit karke
bypass kar sakta hai (har offline check aisa hi hota hai). Isliye:

- License keys **short expiry** (7–30 din) rakho, taaki revoke ka kaam expiry kare.
- Jise host dena ho, license me `--host <name>` bind karo.
- Managed VPS tumhare paas ho to panel se logs/suspend/backup use karo — code me
  backdoor ki zaroorat nahi.

### Kya kabhi nahi karenge

Chupke se user ka data collect/forward karna (spyware/backdoor) — ye illegal hai
aur is project me deliberately nahi hai.
