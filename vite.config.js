import { Buffer } from 'node:buffer'
import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createChatResponse } from './api/chat.js'

const readRequestBody = async (request) => {
  const chunks = []

  for await (const chunk of request) {
    chunks.push(Buffer.from(chunk))
  }

  const rawBody = Buffer.concat(chunks).toString('utf8')
  return rawBody ? JSON.parse(rawBody) : {}
}

const sendJson = (response, statusCode, payload) => {
  response.statusCode = statusCode
  response.setHeader('Content-Type', 'application/json')
  response.end(JSON.stringify(payload))
}

const chatApiMiddleware = () => ({
  name: 'chat-api-middleware',
  configureServer(server) {
    server.middlewares.use('/api/chat', async (request, response) => {
      if (request.method !== 'POST') {
        sendJson(response, 405, { error: 'Method not allowed.' })
        return
      }

      try {
        const body = await readRequestBody(request)
        const result = await createChatResponse(body)
        sendJson(response, result.statusCode, result.payload)
      } catch (error) {
        sendJson(response, 500, {
          error: error?.message || 'Unexpected server error.',
        })
      }
    })
  },
})

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  process.env.GEMINI_API_KEY = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY

  return {
    plugins: [react(), chatApiMiddleware()],
  }
})
