# GRAM Miner — updated Telegram Mini App

## What changed
- Home screen shows GRAM only; demo USDT display and referral dollar bonus were removed.
- New users start at `0.00000000` GRAM.
- Mining does not start automatically. The user must join `@gram_miner_news` and tap **Check subscription & Start mining**.
- Channel membership is checked through Telegram `getChatMember`. Add your bot as an administrator of the channel so Telegram can verify membership.
- `/start` sends a welcome message with **Join Gram Miner News** and **Start App** buttons.
- The amount animates smoothly in the Mini App.
- Referral links pass the inviter ID through Telegram `/start`; the bot stores a pending attribution and confirms it only when a new Telegram user opens the Mini App. The inviter receives `0.4 GRAM` in their in-app balance, and the Friends tab shows the invited-user count and total referral rewards.
- Withdrawals are explicitly marked as unavailable; this version does not send cryptocurrency.

## Render environment variables
Keep your existing `BOT_TOKEN`, `BOT_USERNAME`, and `DATABASE_URL` values. Keep `DEV_MODE=false`.
Add:
- `WEBHOOK_SECRET`: a random secret containing only letters, numbers, `_` or `-` (at least 32 characters).
- `PUBLIC_URL`: `https://gram-miner.onrender.com` (optional; Render can also provide `RENDER_EXTERNAL_URL`).

Never put bot tokens, database passwords, or webhook secrets in GitHub or send them in chat.

## Deploy
Upload the updated `main.py`, `requirements.txt`, and `static/index.html` to the existing GitHub repository, preserving the `static` folder. Render should redeploy from `main`.

## Channel setup
Add your Telegram bot as an administrator of `@gram_miner_news`. It does not need posting permissions; admin status is needed so Telegram can reliably answer membership checks.

## Important
This is still a simulated in-app mining demo. It is not connected to TON mining hardware or a blockchain payout system. Do not advertise the in-app balance as real TON/GRAM or promise withdrawals until a real mining and payout system exists.
