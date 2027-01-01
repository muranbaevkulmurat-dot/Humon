export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const contents = req.body.messages.map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: typeof m.content === "string"
      ? m.content
      : m.content.map(c => c.text || "").join("") }],
  }));
  const r = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({ contents }),
    }
  );
  const data = await r.json();
  console.log("GEMINI", r.status, JSON.stringify(data));
  if (!r.ok) return res.status(r.status).json(data);
  const text = (data.candidates?.[0]?.content?.parts || [])
    .map(p => p.text || "").join("");
  res.json({ content: [{ type: "text", text }] });
}
