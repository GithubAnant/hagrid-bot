import { SYSTEM_PROMPT } from "./hagrid.js"

export async function chat(messages, env) {
  const apiKey = env.OPENROUTER_API_KEY || env.OPENAI_API_KEY
  if (!apiKey) return null

  const baseUrl = (env.OPENAI_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/$/, "")
  const model = env.OPENAI_MODEL || "openrouter/free"

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://github.com/GithubAnant/hagrid-bot",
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

export function clipDiscord(text) {
  if (!text) return "Eh? Lost me train of thought."
  return text.length <= 1900 ? text : `${text.slice(0, 1890)}…`
}
