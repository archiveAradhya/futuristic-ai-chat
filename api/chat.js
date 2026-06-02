import { Buffer } from 'node:buffer'
import process from 'node:process'

const GEMINI_MODEL = 'gemini-2.5-flash'
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

const SYSTEM_INSTRUCTION = `You are a smart helpful AI assistant like ChatGPT. Answer naturally, clearly, and accurately. Do not repeat user text. Give direct useful answers. Adapt to selected assistant name and tone.`

const allowedTones = new Set(['Friendly', 'Professional', 'Funny', 'Strict', 'Motivational', 'JARVIS'])

const sendJson = (response, statusCode, payload) => {
  response.statusCode = statusCode
  response.setHeader('Content-Type', 'application/json')
  response.end(JSON.stringify(payload))
}

const readBody = async (request) => {
  if (request.body && typeof request.body === 'object') {
    return request.body
  }

  const chunks = []

  for await (const chunk of request) {
    chunks.push(Buffer.from(chunk))
  }

  const rawBody = Buffer.concat(chunks).toString('utf8')
  return rawBody ? JSON.parse(rawBody) : {}
}

const cleanText = (value, fallback = '') => {
  if (typeof value !== 'string') return fallback
  return value.replace(/\s+/g, ' ').trim()
}

const normalizeRole = (role) => (role === 'assistant' || role === 'model' ? 'model' : 'user')

const normalizeHistory = (history) => {
  if (!Array.isArray(history)) return []

  return history
    .slice(-10)
    .map((message) => ({
      role: normalizeRole(message.role),
      text: cleanText(message.content || message.text),
    }))
    .filter((message) => message.text)
}

const buildContents = ({ userMessage, history, assistantName, tone }) => {
  const recentHistory = normalizeHistory(history).filter(
    (message, index, messages) =>
      !(index === messages.length - 1 && message.role === 'user' && message.text === userMessage),
  )
  const context = [
    `Assistant name: ${assistantName}.`,
    `Assistant tone: ${tone}.`,
    'Use the recent conversation only as context. Do not copy or repeat the user message.',
  ].join(' ')

  return [
    {
      role: 'user',
      parts: [{ text: context }],
    },
    {
      role: 'model',
      parts: [{ text: `Understood. I will answer as ${assistantName} with a ${tone} tone.` }],
    },
    ...recentHistory.map((message) => ({
      role: message.role,
      parts: [{ text: message.text }],
    })),
    {
      role: 'user',
      parts: [{ text: userMessage }],
    },
  ]
}

const extractGeminiText = (payload) => {
  const parts = payload?.candidates?.[0]?.content?.parts || []
  return parts.map((part) => part.text || '').join('').trim()
}

export const createChatResponse = async ({ userMessage, history, assistantName, tone }) => {
  const apiKey = process.env.GEMINI_API_KEY

  if (!apiKey || apiKey === 'your_key_here') {
    return {
      statusCode: 500,
      payload: {
        error: 'Missing Gemini API key. Add GEMINI_API_KEY to .env or your deployment environment.',
      },
    }
  }

  const safeUserMessage = cleanText(userMessage)
  const safeAssistantName = cleanText(assistantName, 'JARVIS').slice(0, 40) || 'JARVIS'
  const safeTone = allowedTones.has(tone) ? tone : 'Professional'

  if (!safeUserMessage) {
    return {
      statusCode: 400,
      payload: { error: 'Message is required.' },
    }
  }

  const geminiResponse = await fetch(GEMINI_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents: buildContents({
        userMessage: safeUserMessage,
        history,
        assistantName: safeAssistantName,
        tone: safeTone,
      }),
      generationConfig: {
        temperature: safeTone === 'Strict' || safeTone === 'Professional' ? 0.45 : 0.7,
        topP: 0.9,
        maxOutputTokens: 700,
      },
    }),
  })

  const payload = await geminiResponse.json().catch(() => ({}))

  if (!geminiResponse.ok) {
    return {
      statusCode: geminiResponse.status,
      payload: {
        error: payload?.error?.message || 'Gemini request failed.',
      },
    }
  }

  const reply = extractGeminiText(payload)

  if (!reply) {
    return {
      statusCode: 502,
      payload: { error: 'Gemini returned an empty response.' },
    }
  }

  return {
    statusCode: 200,
    payload: { reply },
  }
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    sendJson(response, 405, { error: 'Method not allowed.' })
    return
  }

  try {
    const body = await readBody(request)
    const result = await createChatResponse(body)
    sendJson(response, result.statusCode, result.payload)
  } catch (error) {
    sendJson(response, 500, {
      error: error?.message || 'Unexpected server error.',
    })
  }
}
