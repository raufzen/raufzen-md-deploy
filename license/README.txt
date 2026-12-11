# RAUFZEN MD BOT — License (Zaroori)

Is bot ko chalane ke liye **valid license** chahiye.

## License kaise milti hai

1. Owner **RAUFZEN** ko WhatsApp / Telegram par message karo.
2. Owner `/key <tumhara-naam> <din>` se license banayega.
3. Jo JSON mile use yahan save karo:

```
license/license.json
```

4. Bot restart karo.

## Rules

- `license/` folder ke andar `public.pem`, `manifest.json` aur `license.json` ko delete/modify mat karo.
- `index.js`, `package.json`, `lib/licensing.js`, `lib/telegram-admin.js`,
  `lib/update-check.js`, `lib/commandHandler.js`, `lib/messageHandler.js`
  ko modify karne par **"core file modified"** aayega aur bot start nahi hoga.
- Plugins add karna allowed hai (core files untouched rahen to).

## Privacy (saaf baat)

Ye bot **tumhara `.env`, password, API key, email, session ya chats kabhi collect nahi karta**
aur kisi owner ke paas nahi bhejta. Sirf license/anti-tamper check locally hota hai.

`LICENSE_ENFORCE=true` default hai. Bina license bot band rahega.
