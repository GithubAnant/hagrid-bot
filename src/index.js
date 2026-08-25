import "dotenv/config"
import http from "node:http"
import {
  Client,
  Events,
  GatewayIntentBits,
  Partials,
} from "discord.js"
import { SYSTEM_PROMPT, fallbackReply } from "./hagrid.js"

const token = process.env.DISCORD_TOKEN
const apiKey = process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY
const baseUrl = (process.env.OPENAI_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/$/, "")
const model = process.env.OPENAI_MODEL || "openrouter/free"

if (!token) {
  console.error("Missing DISCORD_TOKEN in .env")
  process.exit(1)
}

const HISTORY_LIMIT = 16
const histories = new Map()

function historyKey(message) {
  return message.guildId
    ? `${message.guildId}:${message.channelId}`
    : `dm:${message.author.id}`
}

function pushHistory(key, role, content) {
  const list = histories.get(key) ?? []
  list.push({ role, content })
  while (list.length > HISTORY_LIMIT) list.shift()
  histories.set(key, list)
}

function shouldReply(message, client) {
  if (message.author.bot) return false
  if (!message.guild) return true
  if (message.mentions.has(client.user)) return true
  if (message.reference?.messageId) {
    const ref = message.referencedMessage
    if (ref?.author?.id === client.user.id) return true
  }
  return false
}

function userContent(message, client) {
  return message.content.replace(new RegExp(`<@!?${client.user.id}>`, "g"), "").trim()
}

async function chat(messages) {
  if (!apiKey) return null

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://github.com/anantsinghal/hagrid-bot",
      "X-Title": "Hagrid Bot",
    },
    body: JSON.stringify({
      model,
      temperature: 1.0,
      max_tokens: 280,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`LLM ${res.status}: ${err.slice(0, 200)}`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content?.trim() || null
}

function splitDiscord(text) {
  if (text.length <= 1900) return [text]
  const chunks = []
  let rest = text
  while (rest.length > 1900) {
    let cut = rest.lastIndexOf("\n", 1900)
    if (cut < 200) cut = 1900
    chunks.push(rest.slice(0, cut))
    rest = rest.slice(cut).trimStart()
  }
  if (rest) chunks.push(rest)
  return chunks
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
})

client.once(Events.ClientReady, (c) => {
  console.log(`Hagrid's in. Logged in as ${c.user.tag}`)
  if (!apiKey) {
    console.warn("No OPENROUTER_API_KEY — using canned Hagrid lines. Add a key for real chat.")
  }
})

const port = process.env.PORT
if (port) {
  http.createServer((_, res) => {
    res.writeHead(200, { "Content-Type": "text/plain" })
    res.end("hagrid's in\n")
  }).listen(Number(port), () => {
    console.log(`Health on :${port}`)
  })
}

client.on(Events.MessageCreate, async (message) => {
  try {
    if (!shouldReply(message, client)) return

    const text = userContent(message, client)
    if (!text) {
      await message.reply("Eh? Speak up, yeh daft git. I haven' got all bloody day. Fang's waitin' on his supper.")
      return
    }

    await message.channel.sendTyping()

    const key = historyKey(message)
    pushHistory(key, "user", text)

    let reply
    try {
      reply = await chat(histories.get(key))
    } catch (err) {
      console.error(err)
      reply = "Blimey. Magical wireless is actin' up. Give us a tick an' try again, eh?"
    }

    if (!reply) reply = fallbackReply(text)

    pushHistory(key, "assistant", reply)

    const chunks = splitDiscord(reply)
    await message.reply(chunks[0])
    for (const chunk of chunks.slice(1)) {
      await message.channel.send(chunk)
    }
  } catch (err) {
    console.error(err)
  }
})

client.login(token)
