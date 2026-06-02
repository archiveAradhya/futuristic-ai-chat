import { useEffect, useMemo, useRef, useState } from 'react'
import FuturisticBackground from './components/FuturisticBackground.jsx'
import Sidebar from './components/Sidebar.jsx'
import Header from './components/Header.jsx'
import ChatWindow from './components/ChatWindow.jsx'
import ChatInput from './components/ChatInput.jsx'
import SettingsPanel from './components/SettingsPanel.jsx'
import './App.css'

const CHAT_STORAGE_KEY = 'nexus-ai-chats-v1'
const ACTIVE_CHAT_KEY = 'nexus-ai-active-chat-v1'
const SETTINGS_STORAGE_KEY = 'nexus-ai-settings-v1'
const MIC_DENIED_STORAGE_KEY = 'nexus-ai-mic-denied-v1'
const MIC_PERMISSION_ASKED_KEY = 'nexus-ai-mic-permission-asked-v1'
const ASSISTANT_TONES = ['Friendly', 'Professional', 'Funny', 'Strict', 'Motivational', 'JARVIS']
const DEFAULT_ASSISTANT_SETTINGS = {
  name: 'JARVIS',
  tone: 'JARVIS',
}

const createId = () => crypto.randomUUID()

const readStoredChats = () => {
  try {
    const rawChats = localStorage.getItem(CHAT_STORAGE_KEY)
    if (!rawChats) return []
    const parsed = JSON.parse(rawChats)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const readStoredActiveChat = () => {
  try {
    return localStorage.getItem(ACTIVE_CHAT_KEY)
  } catch {
    return null
  }
}

const readStoredSettings = () => {
  try {
    const rawSettings = localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (!rawSettings) return DEFAULT_ASSISTANT_SETTINGS

    const parsed = JSON.parse(rawSettings)
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : DEFAULT_ASSISTANT_SETTINGS.name,
      tone: ASSISTANT_TONES.includes(parsed.tone) ? parsed.tone : DEFAULT_ASSISTANT_SETTINGS.tone,
    }
  } catch {
    return DEFAULT_ASSISTANT_SETTINGS
  }
}

const readStoredBoolean = (key) => {
  try {
    return localStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

const formatTitle = (message) => {
  const clean = message.replace(/\s+/g, ' ').trim()
  if (!clean) return 'Untitled transmission'
  return clean.length > 48 ? `${clean.slice(0, 48)}...` : clean
}

const buildUserMessage = (content) => ({
  id: createId(),
  role: 'user',
  content,
  timestamp: new Date().toISOString(),
})

const buildAiMessage = (content) => ({
  id: createId(),
  role: 'assistant',
  content,
  timestamp: new Date().toISOString(),
})

const appendAssistantMessage = (chat, userMessageId, assistantMessage) => {
  const userMessageIndex = chat.messages.findIndex((message) => message.id === userMessageId)
  if (userMessageIndex === -1) return chat

  const nextMessage = chat.messages[userMessageIndex + 1]
  if (nextMessage?.role === 'assistant') return chat

  return {
    ...chat,
    updatedAt: new Date().toISOString(),
    messages: [...chat.messages, assistantMessage],
  }
}

const prepareGeminiHistory = (messages) =>
  messages.slice(-10).map((message) => ({
    role: message.role,
    content: message.content,
  }))

const requestAssistantReply = async ({ userMessage, settings, history, signal }) => {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    signal,
    body: JSON.stringify({
      userMessage,
      history: prepareGeminiHistory(history),
      assistantName: settings.name,
      tone: settings.tone,
    }),
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.error || 'Gemini request failed.')
  }

  if (!payload.reply?.trim()) {
    throw new Error('Gemini returned an empty response.')
  }

  return payload.reply.trim()
}

const pickNaturalVoice = (voices) => {
  const preferredNames = ['Samantha', 'Google US English', 'Microsoft Aria', 'Jenny', 'Natural']
  const englishVoices = voices.filter((voice) => voice.lang?.toLowerCase().startsWith('en'))

  return (
    preferredNames
      .map((name) => englishVoices.find((voice) => voice.name.includes(name)))
      .find(Boolean) ||
    englishVoices.find((voice) => voice.default) ||
    englishVoices[0] ||
    voices[0] ||
    null
  )
}

const supportsSpeechRecognition = () => {
  if (typeof window === 'undefined') return false
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
}

const supportsSpeechSynthesis = () => {
  if (typeof window === 'undefined') return false
  return 'speechSynthesis' in window
}

function App() {
  const [chats, setChats] = useState(readStoredChats)
  const [activeChatId, setActiveChatId] = useState(() => {
    const storedChatId = readStoredActiveChat()
    const storedChats = readStoredChats()
    return storedChats.some((chat) => chat.id === storedChatId) ? storedChatId : null
  })
  const [input, setInput] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [assistantSettings, setAssistantSettings] = useState(readStoredSettings)
  const [aiTypingChatId, setAiTypingChatId] = useState(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [copiedMessageId, setCopiedMessageId] = useState(null)
  const [voiceSupported] = useState(supportsSpeechRecognition)
  const [speechSupported] = useState(supportsSpeechSynthesis)
  const [micDenied, setMicDenied] = useState(() => readStoredBoolean(MIC_DENIED_STORAGE_KEY))
  const [micPermissionAsked, setMicPermissionAsked] = useState(() => readStoredBoolean(MIC_PERMISSION_ASKED_KEY))
  const [isListening, setIsListening] = useState(false)
  const [voiceNotice, setVoiceNotice] = useState('')
  const [voices, setVoices] = useState([])
  const [speechState, setSpeechState] = useState({
    messageId: null,
    status: 'idle',
  })

  const abortControllerRef = useRef(null)
  const recognitionRef = useRef(null)
  const silenceTimeoutRef = useRef(null)
  const utteranceRef = useRef(null)
  const finalTranscriptRef = useRef('')
  const pendingReplyRef = useRef(null)

  const activeChat = useMemo(
    () => chats.find((chat) => chat.id === activeChatId) || null,
    [activeChatId, chats],
  )
  const displayAssistantName = assistantSettings.name.trim() || DEFAULT_ASSISTANT_SETTINGS.name

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chats))
    } catch {
      // Local chat history is a progressive enhancement.
    }
  }, [chats])

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(assistantSettings))
    } catch {
      // Settings remain usable for the current session even if storage is blocked.
    }
  }, [assistantSettings])

  useEffect(() => {
    try {
      localStorage.setItem(MIC_DENIED_STORAGE_KEY, String(micDenied))
    } catch {
      // The disabled mic state still works in memory.
    }
  }, [micDenied])

  useEffect(() => {
    try {
      localStorage.setItem(MIC_PERMISSION_ASKED_KEY, String(micPermissionAsked))
    } catch {
      // Permission prompting still works in memory.
    }
  }, [micPermissionAsked])

  useEffect(() => {
    try {
      if (activeChatId) {
        localStorage.setItem(ACTIVE_CHAT_KEY, activeChatId)
      } else {
        localStorage.removeItem(ACTIVE_CHAT_KEY)
      }
    } catch {
      // Ignore storage failures in private or locked-down browsers.
    }
  }, [activeChatId])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    if (!('speechSynthesis' in window)) return undefined

    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices())
    }

    loadVoices()
    window.speechSynthesis.onvoiceschanged = loadVoices

    return () => {
      window.speechSynthesis.onvoiceschanged = null
      window.speechSynthesis.cancel()
    }
  }, [])

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
      abortControllerRef.current = null
      pendingReplyRef.current = null
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current)
      }
      recognitionRef.current?.stop()
      window.speechSynthesis?.cancel()
    }
  }, [])

  const handleNewChat = () => {
    setActiveChatId(null)
    setInput('')
    setSidebarOpen(false)
  }

  const handleSettingsChange = (nextSettings) => {
    setAssistantSettings({
      name: nextSettings.name.slice(0, 28),
      tone: ASSISTANT_TONES.includes(nextSettings.tone) ? nextSettings.tone : DEFAULT_ASSISTANT_SETTINGS.tone,
    })
  }

  const handleSelectChat = (chatId) => {
    setActiveChatId(chatId)
    setSidebarOpen(false)
  }

  const handleDeleteChat = (chatId = activeChatId) => {
    if (!chatId) return

    if (chatId === activeChatId) {
      setActiveChatId(chats.find((chat) => chat.id !== chatId)?.id || null)
    }

    setChats((currentChats) => currentChats.filter((chat) => chat.id !== chatId))

    if (chatId === aiTypingChatId) {
      abortControllerRef.current?.abort()
      abortControllerRef.current = null
      pendingReplyRef.current = null
      setAiTypingChatId(null)
      setIsGenerating(false)
    }

    handleStopSpeaking()
  }

  const handleClearChats = () => {
    setChats([])
    setActiveChatId(null)
    setInput('')
    setAiTypingChatId(null)
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    pendingReplyRef.current = null
    setIsGenerating(false)
    handleStopSpeaking()
  }

  const handleSendMessage = async (rawText = input) => {
    const content = rawText.trim()
    if (!content || isGenerating || pendingReplyRef.current) return

    const userMessage = buildUserMessage(content)
    const existingChat = chats.find((chat) => chat.id === activeChatId)
    const previousMessages = existingChat?.messages || []
    const targetChatId = existingChat?.id || createId()
    const now = new Date().toISOString()
    const requestId = createId()
    const controller = new AbortController()

    setInput('')
    setVoiceNotice('')
    setActiveChatId(targetChatId)
    setSidebarOpen(false)
    setChats((currentChats) => {
      const chatExists = currentChats.some((chat) => chat.id === targetChatId)

      if (!chatExists) {
        return [
          {
            id: targetChatId,
            title: formatTitle(content),
            createdAt: now,
            updatedAt: now,
            messages: [userMessage],
          },
          ...currentChats,
        ]
      }

      return currentChats
        .map((chat) =>
          chat.id === targetChatId
            ? {
                ...chat,
                title: chat.messages.length ? chat.title : formatTitle(content),
                updatedAt: now,
                messages: [...chat.messages, userMessage],
              }
            : chat,
        )
        .sort((first, second) => new Date(second.updatedAt) - new Date(first.updatedAt))
    })

    abortControllerRef.current?.abort()
    abortControllerRef.current = controller
    setIsGenerating(true)
    setAiTypingChatId(targetChatId)
    pendingReplyRef.current = {
      requestId,
      chatId: targetChatId,
      userMessageId: userMessage.id,
    }

    try {
      const reply = await requestAssistantReply({
        userMessage: content,
        settings: assistantSettings,
        history: previousMessages,
        signal: controller.signal,
      })
      const pendingReply = pendingReplyRef.current
      if (!pendingReply || pendingReply.chatId !== targetChatId || pendingReply.userMessageId !== userMessage.id) {
        return
      }

      const aiMessage = buildAiMessage(reply)

      setChats((currentChats) => {
        if (!currentChats.some((chat) => chat.id === targetChatId)) {
          return currentChats
        }

        return currentChats
          .map((chat) =>
            chat.id === targetChatId ? appendAssistantMessage(chat, userMessage.id, aiMessage) : chat,
          )
          .sort((first, second) => new Date(second.updatedAt) - new Date(first.updatedAt))
      })
    } catch (error) {
      if (error?.name === 'AbortError') return

      const pendingReply = pendingReplyRef.current
      if (!pendingReply || pendingReply.chatId !== targetChatId || pendingReply.userMessageId !== userMessage.id) {
        return
      }

      const errorText = error?.message?.includes('Missing Gemini API key')
        ? 'Gemini is not connected yet. Add your key to .env as GEMINI_API_KEY, restart the dev server, then send again.'
        : 'I could not reach Gemini right now. Check the API key, network, or server logs, then try again.'
      const aiMessage = buildAiMessage(errorText)

      setChats((currentChats) => {
        if (!currentChats.some((chat) => chat.id === targetChatId)) {
          return currentChats
        }

        return currentChats
          .map((chat) =>
            chat.id === targetChatId ? appendAssistantMessage(chat, userMessage.id, aiMessage) : chat,
          )
          .sort((first, second) => new Date(second.updatedAt) - new Date(first.updatedAt))
      })
    } finally {
      const pendingReply = pendingReplyRef.current
      if (pendingReply?.requestId === requestId) {
        pendingReplyRef.current = null
        abortControllerRef.current = null
        setIsGenerating(false)
        setAiTypingChatId(null)
      }
    }
  }

  const handleCopyMessage = async (message) => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopiedMessageId(message.id)
      setTimeout(() => setCopiedMessageId(null), 1400)
    } catch {
      setCopiedMessageId(null)
    }
  }

  const startListening = async () => {
    if (!voiceSupported) {
      setVoiceNotice('Voice input is unavailable in this browser. Use Chrome or Edge.')
      return
    }

    if (micDenied) {
      setVoiceNotice('Microphone permission denied. Enable it in browser settings to use voice input.')
      return
    }

    try {
      recognitionRef.current?.stop()

      if (!micPermissionAsked) {
        setMicPermissionAsked(true)

        if (navigator.mediaDevices?.getUserMedia) {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            stream.getTracks().forEach((track) => track.stop())
          } catch (error) {
            if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
              setMicDenied(true)
              setVoiceNotice('Microphone permission denied. Enable it in browser settings to use voice input.')
              return
            }

            setVoiceNotice('Microphone could not start. Check your input device.')
            return
          }
        }
      }

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      const recognition = new SpeechRecognition()
      const startingText = input.trim()

      finalTranscriptRef.current = ''
      recognition.continuous = false
      recognition.interimResults = true
      recognition.lang = 'en-US'
      recognition.maxAlternatives = 1

      recognition.onstart = () => {
        setVoiceNotice('Listening...')
        setIsListening(true)
      }

      recognition.onresult = (event) => {
        let interimTranscript = ''

        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const transcript = event.results[index][0].transcript
          if (event.results[index].isFinal) {
            finalTranscriptRef.current = `${finalTranscriptRef.current} ${transcript}`.trim()
          } else {
            interimTranscript += transcript
          }
        }

        const spokenText = [finalTranscriptRef.current, interimTranscript.trim()].filter(Boolean).join(' ')
        const nextText = [startingText, spokenText].filter(Boolean).join(' ')
        setInput(nextText)
        setVoiceNotice('Listening...')

        if (silenceTimeoutRef.current) {
          clearTimeout(silenceTimeoutRef.current)
        }

        silenceTimeoutRef.current = setTimeout(() => {
          recognition.stop()
        }, 2200)
      }

      recognition.onerror = (event) => {
        let notice = 'Voice input stopped.'

        if (event.error === 'not-allowed' || event.error === 'denied') {
          setMicDenied(true)
          notice = 'Microphone permission denied. Enable it in browser settings to use voice input.'
        } else if (event.error === 'no-speech') {
          notice = 'No speech detected. Try again.'
        } else if (event.error === 'aborted') {
          notice = 'Voice input stopped.'
        }

        setVoiceNotice(notice)
        setIsListening(false)
      }

      recognition.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
        clearTimeout(silenceTimeoutRef.current)
        setTimeout(() => {
          setVoiceNotice((currentNotice) => (currentNotice === 'Listening...' ? '' : currentNotice))
        }, 900)
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch (error) {
      const isDenied = error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError'
      if (isDenied) {
        setMicDenied(true)
      }
      const message = isDenied
        ? 'Microphone permission denied. Enable it in browser settings to use voice input.'
        : 'Microphone could not start. Check your input device.'
      setVoiceNotice(message)
      setIsListening(false)
    }
  }

  const stopListening = () => {
    recognitionRef.current?.stop()
    recognitionRef.current = null
    clearTimeout(silenceTimeoutRef.current)
    setIsListening(false)
    setVoiceNotice('Voice input stopped.')
  }

  function handleSpeakMessage(message) {
    if (!speechSupported || !message?.content) return

    if (utteranceRef.current) {
      utteranceRef.current.onend = null
      utteranceRef.current.onerror = null
    }

    window.speechSynthesis.cancel()

    const utterance = new window.SpeechSynthesisUtterance(message.content)
    const selectedVoice = pickNaturalVoice(voices)

    if (selectedVoice) {
      utterance.voice = selectedVoice
    }

    const speechTone = assistantSettings.tone
    utterance.rate = speechTone === 'Strict' || speechTone === 'JARVIS' ? 0.92 : speechTone === 'Funny' ? 1.04 : 0.96
    utterance.pitch = speechTone === 'JARVIS' ? 0.86 : speechTone === 'Friendly' || speechTone === 'Motivational' ? 1.05 : 1
    utterance.volume = 1

    utterance.onstart = () => {
      setSpeechState({ messageId: message.id, status: 'speaking' })
    }

    utterance.onend = () => {
      setSpeechState({ messageId: null, status: 'idle' })
      utteranceRef.current = null
    }

    utterance.onerror = () => {
      setSpeechState({ messageId: null, status: 'idle' })
      utteranceRef.current = null
    }

    utteranceRef.current = utterance
    setSpeechState({ messageId: message.id, status: 'speaking' })
    window.speechSynthesis.speak(utterance)
  }

  function handlePauseSpeaking() {
    if (!speechSupported) return
    window.speechSynthesis.pause()
    setSpeechState((current) => ({ ...current, status: 'paused' }))
  }

  function handleResumeSpeaking() {
    if (!speechSupported) return
    window.speechSynthesis.resume()
    setSpeechState((current) => ({ ...current, status: 'speaking' }))
  }

  function handleStopSpeaking() {
    if (!speechSupported) return
    if (utteranceRef.current) {
      utteranceRef.current.onend = null
      utteranceRef.current.onerror = null
    }
    window.speechSynthesis.cancel()
    setSpeechState({ messageId: null, status: 'idle' })
    utteranceRef.current = null
  }

  return (
    <div className="app-root">
      <FuturisticBackground />

      <div className="app-frame">
        <Sidebar
          chats={chats}
          activeChatId={activeChatId}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          onDeleteChat={handleDeleteChat}
          onClearChats={handleClearChats}
        />

        <main className="chat-shell">
          <Header
            activeChat={activeChat}
            assistantName={displayAssistantName}
            aiTyping={isGenerating}
            onOpenSidebar={() => setSidebarOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onNewChat={handleNewChat}
            onDeleteChat={() => handleDeleteChat(activeChatId)}
          />

          <ChatWindow
            messages={activeChat?.messages || []}
            isTyping={isGenerating && activeChatId === aiTypingChatId}
            copiedMessageId={copiedMessageId}
            speechState={speechState}
            speechSupported={speechSupported}
            assistantName={displayAssistantName}
            assistantTone={assistantSettings.tone}
            onCopyMessage={handleCopyMessage}
            onSpeakMessage={handleSpeakMessage}
            onPauseSpeaking={handlePauseSpeaking}
            onResumeSpeaking={handleResumeSpeaking}
            onStopSpeaking={handleStopSpeaking}
            onPromptSelect={handleSendMessage}
          />

          <ChatInput
            value={input}
            isListening={isListening}
            isSending={isGenerating}
            voiceSupported={voiceSupported}
            voiceNotice={voiceNotice}
            micDenied={micDenied}
            assistantName={displayAssistantName}
            onChange={setInput}
            onSend={handleSendMessage}
            onStartListening={startListening}
            onStopListening={stopListening}
          />
        </main>

        <SettingsPanel
          isOpen={settingsOpen}
          settings={assistantSettings}
          onChange={handleSettingsChange}
          onClose={() => setSettingsOpen(false)}
        />
      </div>
    </div>
  )
}

export default App
