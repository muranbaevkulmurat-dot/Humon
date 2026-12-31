```javascript
// HUMON AI - Vercel API
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Firebase пайдаланушысын тексеру
    const idToken = (req.headers.authorization || '').replace('Bearer ', '');

    if (!idToken) {
      return res.status(401).json({ error: 'Authentication required' });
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
      return res.status(401).json({ error: 'Invalid Firebase token' });
    }

    const userData = await who.json();
    const email = userData.users?.[0]?.email?.toLowerCase();

    if (!email) {
      return res.status(401).json({ error: 'User email not found' });
    }

    // Рұқсат берілген аккаунттарды тексеру
    const allowed = (process.env.ALLOWED_EMAILS || '')
      .toLowerCase()
      .split(',')
      .map(x => x.trim());

    if (!allowed.includes(email)) {
      return res.status(403).json({ error: 'Email not allowed' });
    }

    const { messages, image } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Messages are required' });
    }

    // Суретті талдау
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
            : 'Analyze this image.'
        }
      ];
    }

    // Anthropic AI сұранысы
    const response = await fetch(
      'https://api.anthropic.com/v1/messages',
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-5-6',
          max_tokens: 4000,

          system: `You are Humon, a powerful multilingual AI assistant.
Always reply in the same language as the user's latest message.
Support Kazakh, Russian, English, Chinese, Arabic, French, Spanish, German and as many other languages as possible.
If the user changes language, change your response language too.
Give helpful, accurate and detailed answers.
Understand and analyze images when users send them.
Never claim to generate images unless an image-generation tool is connected.`,

          messages,

          tools: [
            {
              type: 'web_search_20250305',
              name: 'web_search',
              max_uses: 3
            }
          ]
        })
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Anthropic error:', error);
      return res.status(response.status).json({
        error: 'AI service error',
        details: error
      });
    }

    const data = await response.json();

    const blocks = data.content.filter(
      item => item.type === 'text'
    );

    const sources = blocks
      .flatMap(item => item.citations || [])
      .filter(item => item.url)
      .map(item => ({
        url: item.url,
        title: item.title
      }));

    return res.status(200).json({
      text: blocks.map(item => item.text).join(''),
      sources: [
        ...new Map(sources.map(item => [item.url, item])).values()
      ],
      truncated: data.stop_reason === 'max_tokens'
    });

  } catch (error) {
    console.error('Humon error:', error);

    return res.status(500).json({
      error: 'Server error',
      details: error.message
    });
  }
}
```
