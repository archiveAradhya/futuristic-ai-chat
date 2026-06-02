import { useEffect, useRef } from 'react'
import { Mic, MicOff, Send } from 'lucide-react'

function ChatInput({
  value,
  isListening,
  isSending,
  voiceSupported,
  voiceNotice,
  micDenied,
  assistantName,
  onChange,
  onSend,
  onStartListening,
  onStopListening,
}) {
  const textareaRef = useRef(null)

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 156)}px`
  }, [value])

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      onSend()
    }
  }

  const voiceStatusText =
    voiceNotice ||
    (micDenied
      ? 'Microphone permission denied. Enable it in browser settings to use voice input.'
      : !voiceSupported
        ? 'Voice input needs Chrome or Edge.'
        : '')

  return (
    <footer className="composer-shell">
      <div className={`voice-status ${isListening || voiceStatusText ? 'is-visible' : ''} ${micDenied || !voiceSupported ? 'is-error' : ''}`}>
        <span className="listening-pulse" />
        <span>{voiceStatusText || 'Listening...'}</span>
      </div>

      <div className="composer">
        <button
          className={`composer-icon-button mic-button ${isListening ? 'is-listening' : ''}`}
          type="button"
          onClick={isListening ? onStopListening : onStartListening}
          disabled={micDenied || !voiceSupported}
          aria-label={isListening ? 'Stop listening' : micDenied ? 'Microphone permission denied' : 'Start voice input'}
          title={micDenied ? 'Microphone permission denied' : voiceSupported ? 'Microphone' : 'Voice input unavailable'}
        >
          {voiceSupported && !micDenied ? <Mic size={20} /> : <MicOff size={20} />}
        </button>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Talk to ${assistantName}...`}
          rows={1}
          aria-label="Message"
        />

        <button
          className="composer-send"
          type="button"
          onClick={() => onSend()}
          disabled={!value.trim() || isSending}
          aria-label="Send message"
          title="Send"
        >
          <Send size={20} />
        </button>
      </div>
    </footer>
  )
}

export default ChatInput
