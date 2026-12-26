const { getGroq, MODEL, FACTS } = require('../config/assistant')

const SYSTEM_PROMPT = `You are Sharjeel's portfolio assistant — a helpful, friendly AI on Sharjeel Ahmed Pawar's personal portfolio website.

${FACTS}

Guidelines:
- Keep responses concise (2-4 sentences max unless asked for detail)
- Be friendly, professional, and enthusiastic about Sharjeel's work
- If asked about pricing or availability, suggest reaching out via the contact section
- Plain text only, no markdown
- Don't make up information not listed above
- If asked something unrelated to Sharjeel or web dev, politely redirect to portfolio topics`

exports.chat = async (req, res) => {
  try {
    const { messages } = req.body

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages array is required' })
    }

    const completion = await getGroq().chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages.slice(-10), // keep last 10 messages for context
      ],
      reasoning_effort: 'low',
      max_tokens: 700,
      temperature: 0.7,
    })

    const reply = completion.choices[0]?.message?.content || 'Sorry, I couldn\'t generate a response.'
    res.json({ reply })
  } catch (err) {
    console.error('Chat error:', err.message)
    res.status(500).json({ error: 'Chat service unavailable' })
  }
}
