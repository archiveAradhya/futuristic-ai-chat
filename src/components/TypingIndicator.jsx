import { motion } from 'framer-motion'
import { Bot } from 'lucide-react'

function TypingIndicator() {
  return (
    <motion.div
      className="message-row is-ai"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="message-avatar" aria-hidden="true">
        <Bot size={18} />
      </div>
      <div className="typing-bubble">
        <span />
        <span />
        <span />
      </div>
    </motion.div>
  )
}

export default TypingIndicator
