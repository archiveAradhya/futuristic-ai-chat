import { motion } from 'framer-motion'
import { Bot, Shield, Sparkles, Zap } from 'lucide-react'

const prompts = [
  'Design a premium SaaS dashboard',
  'Explain browser voice APIs',
  'Plan a Vercel launch checklist',
]

function EmptyState({ assistantName, assistantTone, onPromptSelect }) {
  return (
    <div className="empty-state">
      <motion.div
        className="orbital-core"
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        aria-hidden="true"
      >
        <Bot size={44} />
        <span className="orbit orbit-one" />
        <span className="orbit orbit-two" />
      </motion.div>

      <motion.div
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, delay: 0.1 }}
        className="empty-copy"
      >
        <p className="eyebrow">Browser Native Intelligence</p>
        <h2>{assistantName} is standing by.</h2>
        <p>
          A compact command interface with local memory, voice input, speech output, and a {assistantTone.toLowerCase()}{' '}
          response profile.
        </p>
      </motion.div>

      <div className="system-strip" aria-label="System status">
        <span>
          <Sparkles size={15} />
          Demo AI
        </span>
        <span>
          <Shield size={15} />
          Local Storage
        </span>
        <span>
          <Zap size={15} />
          No Backend
        </span>
      </div>

      <div className="prompt-grid">
        {prompts.map((prompt) => (
          <button key={prompt} className="prompt-chip" type="button" onClick={() => onPromptSelect(prompt)}>
            {prompt}
          </button>
        ))}
      </div>
    </div>
  )
}

export default EmptyState
