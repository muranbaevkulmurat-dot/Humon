// Сервер Vercel: ключ ИИ хранится только здесь
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const idToken = (req.headers.authorization || '').replace('Bearer ', '');
  const who = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + process.env.FIREBASE_API_KEY,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken }) });
  if (!who.ok) return res.status(401).end();
  const email = (await who.json()).users[0].email.toLowerCase();
  // Только разрешённые почты, чтобы чужие не тратили ваши деньги
  const allowed = (process.env.ALLOWED_EMAILS || '').toLowerCase().split(',').map(x => x.trim());
  if (!allowed.includes(email)) return res.status(403).end();

  const { messages, image } = req.body;
  if (image) {
    const last = messages[messages.length - 1];
    last.content = [
      { type: 'image', source: { type: 'base64', media_type: image.type, data: image.data } },
      { type: 'text', text: last.content }
    ];
  }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: 'claude-sonnet-5-6', max_tokens: 4000, messages,
      tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }] })
  });
  if (!r.ok) return res.status(r.status).end();
  const data = await r.json();
  const blocks = data.content.filter(b => b.type === 'text');
  const sources = blocks.flatMap(b => b.citations || []).filter(c => c.url).map(c => ({ url: c.url, title: c.title }));
  res.json({ text: blocks.map(b => b.text).join(''), sources: [...new Map(sources.map(x => [x.url, x])).values()], truncated: data.stop_reason === 'max_tokens' });
}
