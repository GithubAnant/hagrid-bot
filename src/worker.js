import { fallbackReply } from "./hagrid.js"
import { chat, clipDiscord } from "./llm.js"

const encoder = new TextEncoder()

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

async function verifyDiscord(body, signature, timestamp, publicKey) {
  const key = await crypto.subtle.importKey(
    "raw",
    hexToBytes(publicKey),
    { name: "Ed25519" },
    false,
    ["verify"],
  )
  return crypto.subtle.verify(
    "Ed25519",
    key,
    hexToBytes(signature),
    encoder.encode(timestamp + body),
  )
}

function sayOption(interaction) {
  const options = interaction.data?.options
  if (!Array.isArray(options)) return ""
  return String(options.find((o) => o.name === "say")?.value ?? "").trim()
}

async function editOriginal(interaction, content) {
  const appId = interaction.application_id
  const token = interaction.token
  const res = await fetch(
    `https://discord.com/api/v10/webhooks/${appId}/${token}/messages/@original`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: clipDiscord(content) }),
    },
  )
  if (!res.ok) {
    console.error("discord patch", res.status, await res.text())
  }
}

async function speak(interaction, env, text) {
  if (!text) {
    await editOriginal(
      interaction,
      "Eh? Speak up, yeh daft git. Use `/hagrid say:` an' spit it out.",
    )
    return
  }

  let reply
  try {
    reply = await chat([{ role: "user", content: text }], env)
  } catch (err) {
    console.error(err)
    reply = "Blimey. Magical wireless is actin' up. Give us a tick an' try again, eh?"
  }

  await editOriginal(interaction, reply || fallbackReply(text))
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "GET") {
      return new Response("hagrid's in\n")
    }
    if (request.method !== "POST") {
      return new Response("nope", { status: 405 })
    }

    const signature = request.headers.get("X-Signature-Ed25519")
    const timestamp = request.headers.get("X-Signature-Timestamp")
    const body = await request.text()

    if (!signature || !timestamp || !env.DISCORD_PUBLIC_KEY) {
      return new Response("bad signature", { status: 401 })
    }

    const valid = await verifyDiscord(body, signature, timestamp, env.DISCORD_PUBLIC_KEY)
    if (!valid) return new Response("bad signature", { status: 401 })

    const interaction = JSON.parse(body)

    if (interaction.type === 1) {
      return Response.json({ type: 1 })
    }

    if (interaction.type === 2) {
      ctx.waitUntil(speak(interaction, env, sayOption(interaction)))
      return Response.json({ type: 5 })
    }

    return Response.json({
      type: 4,
      data: { content: "Eh? Dunno that spell." },
    })
  },
}
