import "dotenv/config"

const token = process.env.DISCORD_TOKEN
const id = process.env.DISCORD_CLIENT_ID

if (!token || !id) {
  console.error("Need DISCORD_TOKEN and DISCORD_CLIENT_ID in .env")
  process.exit(1)
}

const res = await fetch(`https://discord.com/api/v10/applications/${id}/commands`, {
  method: "PUT",
  headers: {
    Authorization: `Bot ${token}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify([
    {
      name: "hagrid",
      description: "Talk to Hagrid in the hut",
      options: [
        {
          type: 3,
          name: "say",
          description: "What yeh want to tell Hagrid",
          required: true,
        },
      ],
    },
  ]),
})

const body = await res.text()
if (!res.ok) {
  console.error(res.status, body)
  process.exit(1)
}

console.log("Slash command /hagrid registered.")
