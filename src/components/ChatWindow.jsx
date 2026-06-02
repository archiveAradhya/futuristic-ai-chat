import { useEffect, useRef } from 'react'
import EmptyState from './EmptyState.jsx'
import MessageBubble from './MessageBubble.jsx'
import TypingIndicator from './TypingIndicator.jsx'

function ChatWindow({
  messages,
  isTyping,
  copiedMessageId,
  speechState,
  speechSupported,
  assistantName,
  assistantTone,
  onCopyMessage,
  onSpeakMessage,
  onPauseSpeaking,
  onResumeSpeaking,
  onStopSpeaking,
  onPromptSelect,
}) {
  const windowRef = useRef(null)

  useEffect(() => {
    const chatWindow = windowRef.current
    if (!chatWindow) return

    requestAnimationFrame(() => {
      chatWindow.scrollTo({
        top: chatWindow.scrollHeight,
        behavior: 'smooth',
      })
    })
  }, [messages, isTyping])

  return (
    <section ref={windowRef} className="chat-window" aria-live="polite">
      {!messages.length ? (
        <EmptyState assistantName={assistantName} assistantTone={assistantTone} onPromptSelect={onPromptSelect} />
      ) : (
        <div className="message-stack">
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              isCopied={copiedMessageId === message.id}
              speechState={speechState}
              speechSupported={speechSupported}
              assistantName={assistantName}
              onCopy={() => onCopyMessage(message)}
              onSpeak={() => onSpeakMessage(message)}
              onPauseSpeaking={onPauseSpeaking}
              onResumeSpeaking={onResumeSpeaking}
              onStopSpeaking={onStopSpeaking}
            />
          ))}

          {isTyping && <TypingIndicator />}
        </div>
      )}
    </section>
  )
}

export default ChatWindow
