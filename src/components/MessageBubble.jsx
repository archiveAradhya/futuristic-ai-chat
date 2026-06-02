import { motion } from 'framer-motion'
import { Bot, Check, Copy, Pause, Play, Square, User, Volume2 } from 'lucide-react'

const formatMessageTime = (timestamp) =>
  new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(timestamp))

function MessageBubble({
  message,
  isCopied,
  speechState,
  speechSupported,
  assistantName,
  onCopy,
  onSpeak,
  onPauseSpeaking,
  onResumeSpeaking,
  onStopSpeaking,
}) {
  const isUser = message.role === 'user'
  const isActiveSpeech = speechState.messageId === message.id
  const isPaused = isActiveSpeech && speechState.status === 'paused'

  return (
    <motion.article
      className={`message-row ${isUser ? 'is-user' : 'is-ai'}`}
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
    >
      <div className="message-avatar" aria-hidden="true">
        {isUser ? <User size={18} /> : <Bot size={18} />}
      </div>

      <div className={`message-bubble ${isActiveSpeech ? 'is-speaking' : ''}`}>
        <div className="message-meta">
          <span>{isUser ? 'You' : assistantName}</span>
          <time dateTime={message.timestamp}>{formatMessageTime(message.timestamp)}</time>
        </div>

        <p>{message.content}</p>

        <div className="message-actions">
          <button className="message-action" type="button" onClick={onCopy} aria-label="Copy message" title="Copy">
            {isCopied ? <Check size={16} /> : <Copy size={16} />}
          </button>

          {!isUser && (
            <>
              {!isActiveSpeech ? (
                <button
                  className="message-action"
                  type="button"
                  onClick={onSpeak}
                  disabled={!speechSupported}
                  aria-label="Read response aloud"
                  title={speechSupported ? 'Read aloud' : 'Voice output unavailable'}
                >
                  <Volume2 size={16} />
                </button>
              ) : (
                <>
                  <button
                    className="message-action is-live"
                    type="button"
                    onClick={isPaused ? onResumeSpeaking : onPauseSpeaking}
                    aria-label={isPaused ? 'Resume speaking' : 'Pause speaking'}
                    title={isPaused ? 'Resume' : 'Pause'}
                  >
                    {isPaused ? <Play size={16} /> : <Pause size={16} />}
                  </button>
                  <button
                    className="message-action"
                    type="button"
                    onClick={onStopSpeaking}
                    aria-label="Stop speaking"
                    title="Stop"
                  >
                    <Square size={15} />
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </motion.article>
  )
}

export default MessageBubble
