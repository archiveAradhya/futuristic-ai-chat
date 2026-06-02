# NEXUS AI Chat

A futuristic AI chat web app built with React, Vite, Tailwind CSS, Framer Motion, and Lucide React.

## Features

- Cyberpunk glassmorphism interface with animated neon background
- Responsive desktop and mobile layout with slide-in chat history
- Local chat history stored in `localStorage`
- New chat, delete current chat, clear all chats, and chat search
- Gemini-powered AI replies through a secure `/api/chat` backend endpoint
- Assistant name and tone settings saved in `localStorage`
- Message timestamps, copy buttons, typing animation, and auto-scroll
- Speech-to-text microphone input using the browser Web Speech API
- Text-to-speech playback for AI messages with pause, resume, and stop controls
- Vercel-ready Vite project structure

## Tech Stack

- React
- Vite
- Tailwind CSS
- Framer Motion
- Lucide React

## Getting Started

Create a local `.env` file:

```bash
GEMINI_API_KEY=your_key_here
```

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

The API key is read only by the backend route. Do not create a `VITE_` Gemini key because that would expose it to the browser.

## Production Build

```bash
npm run build
```

The compiled app will be generated in `dist/`.

## Deploying to Vercel

Add `GEMINI_API_KEY` in your Vercel project environment variables. The serverless endpoint in `api/chat.js` will call Gemini without exposing the key to the frontend.

## Browser Support

Voice input depends on `SpeechRecognition` or `webkitSpeechRecognition`. Voice output depends on `speechSynthesis`. Browsers that do not expose those APIs will keep the chat UI working and disable the unavailable voice control.
