```javascript
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const idToken = (req.headers.authorization || '').replace('Bearer ', '');

    if (!idToken) {
      return res.status(401).json({ error: 'Login required' });
    }

    const who = await fetch(
      'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' +
      process.env.FIREBASE_API_KEY,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );

    if (!who.ok) {
      return res.status(401).json({ error: 'Invalid login' });
    }

    const user = (await who.json()).users?.[0];
    const email = user?.email?.toLowerCase();

    const allowed = (process.env.ALLOWED_EMAILS || '')
      .toLowerCase().split(',').map(x => x.trim());

    if (!email || !allowed.includes(email)) {
      return res.status(403).json({ error: 'Email not allowed' });
    }

    const { messages, image } = req.body || {};

    if (!Array.isArray(messages) || !messages.length) {
      return res.status(400).json({ error: 'Messages required' });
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
            ? last.content : 'Analyze this image.'
        }
      ];
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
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
Always answer in the same language as the user's latest message.
Support Kazakh, Russian, English and as many other languages as possible.
Give helpful, clear and accurate answers.
Analyze images when users send them.
Do not claim to generate images unless an image generation tool is connected.`,
        messages,
        tools: [{
          type: 'web_search_20250305',
          name: 'web_search',
          max_uses: 3
        }]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Anthropic error:', data);
      return res.status(response.status).json({ error: data });
    }

    const blocks = (data.content || []).filter(x => x.type === 'text');

    const sources = blocks
      .flatMap(x => x.citations || [])
      .filter(x => x.url)
      .map(x => ({ url: x.url, title: x.title }));

    return res.status(200).json({
      text: blocks.map(x => x.text).join(''),
      sources,
      truncated: data.stop_reason === 'max_tokens'
    });

  } catch (error) {
    console.error('Humon error:', error);
    return res.status(500).json({ error: error.message });
  }
}
```
