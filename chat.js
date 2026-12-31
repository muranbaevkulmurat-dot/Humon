```javascript
// Сервер Vercel: AI кілті тек серверде сақталады
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).end();
  }

  try {
    const idToken = (req.headers.authorization || '').replace('Bearer ', '');

    const who = await fetch(
      'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' +
      process.env.FIREBASE_API_KEY,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );

    if (!who.ok) return res.status(401).end();

    const userData = await who.json();
    const email = userData.users[0].email.toLowerCase();

    // Тек рұқсат берілген электрондық пошталар
    const allowed = (process.env.ALLOWED_EMAILS || '')
      .toLowerCase()
      .split(',')
      .map(x => x.trim());

    if (!allowed.includes(email)) {
      return res.status(403).end();
    }

    const { messages, image } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages are required' });
    }

    if (image) {
      const last = messages[messages.length - 1];

      last.content = [
        {
          type: 'image',
          source: {
            type: 'base64',
            media_type: image.type,
            data: image.data
          }
        },
        {
          type: 'text',
          text: typeof last.content === 'string'
            ? last.content
            : 'Please analyze this image.'
        }
      ];
    }

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5-6',
        max_tokens: 4000,

        system: `You are Humon, a multilingual AI assistant.
Detect the language of the user's latest message and reply in that same language.
Support as many languages as possible, including Kazakh, Russian, English, Chinese, Arabic, French
