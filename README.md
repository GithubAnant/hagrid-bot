# Hagrid bot

Text chat boy that talks like Rubeus Hagrid from Harry Potter.

Ping him in a server, reply to him, or DM him. He answers in dialect. No voice, no images.

## 1. Discord app (~4 min)

1. Open [Discord Developer Portal](https://discord.com/developers/applications) → New Application → name it `Hagrid`
2. Bot → Add Bot → Reset Token → copy token
3. Bot → enable **Message Content Intent**
4. General Information → copy **Application ID**

## 2. Invite to your server (~1 min)

Replace `YOUR_CLIENT_ID` with the Application ID:

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=274877975552&scope=bot
```

That permission set: View Channels, Send Messages, Read Message History, Embed Links.

## 3. Run locally (~2 min)

```bash
cd hagrid-bot
cp .env.example .env
```

Put these in `.env`:

```
DISCORD_TOKEN=...
DISCORD_CLIENT_ID=...
OPENROUTER_API_KEY=sk-or-v1-...
```

Then:

```bash
pnpm install
pnpm start
```

Leave the terminal open. Bot shows **online** in the member list.

In Discord: `@Hagrid hello` — he should answer.

## LLM — OpenRouter free (no OpenAI)

1. Sign up at [openrouter.ai](https://openrouter.ai)
2. Copy a key from [openrouter.ai/keys](https://openrouter.ai/keys) (`sk-or-v1-...`)
3. Paste into `.env` as `OPENROUTER_API_KEY`

Default model is `openrouter/free` — $0, auto-picks a live free model.

New accounts: ~50 free requests/day. $10 credits once → 1,000/day.

Pick a specific free model instead:

```
OPENAI_MODEL=google/gemma-4-31b-it:free
```

Live list: [openrouter.ai/models?max_price=0](https://openrouter.ai/models?max_price=0)

No key = canned Hagrid lines only.

## How he talks

- `@Hagrid yeh alright?` in a server
- Reply to one of his messages
- DM the bot (enable DMs from server members if needed)

Book Hagrid: yeh / ter / bleedin' / soddin' / bugger / mead / "I shouldn'a said that". Rough uncle, not a creep.

## 4. Deploy (Railway, ~8 min)

Bot dies when you close the laptop. Host it.

1. Push `hagrid-bot` to GitHub (this folder as the repo, or set Root Directory to `hagrid-bot`)
2. Open [railway.app](https://railway.app) → New Project → Deploy from GitHub → pick the repo
3. Variables → add:

```
DISCORD_TOKEN=...
DISCORD_CLIENT_ID=...
OPENROUTER_API_KEY=sk-or-v1-...
OPENAI_BASE_URL=https://openrouter.ai/api/v1
OPENAI_MODEL=openrouter/free
```

4. Settings → Start Command: `pnpm start`
5. Deploy. Logs should say `Hagrid's in.`

Discord: Hagrid goes **online** and stays online.

Render alternative: New → **Background Worker** (not Web Service) → same env vars → start `pnpm start`. Web Service sleeps. Worker does not.

