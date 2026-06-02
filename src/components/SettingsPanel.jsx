import { AnimatePresence, motion } from 'framer-motion'
import { Bot, Check, SlidersHorizontal, X } from 'lucide-react'

const toneOptions = ['Friendly', 'Professional', 'Funny', 'Strict', 'Motivational', 'JARVIS']

function SettingsPanel({ isOpen, settings, onChange, onClose }) {
  const handleNameChange = (event) => {
    onChange({
      ...settings,
      name: event.target.value,
    })
  }

  const handleToneChange = (tone) => {
    onChange({
      ...settings,
      tone,
    })
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.button
            className="settings-backdrop"
            type="button"
            aria-label="Close assistant settings"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.aside
            className="settings-panel"
            initial={{ x: 420, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 420, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            aria-label="Assistant settings"
          >
            <div className="settings-header">
              <div className="settings-mark" aria-hidden="true">
                <SlidersHorizontal size={19} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="eyebrow">System Settings</p>
                <h2>Assistant Profile</h2>
              </div>
              <button className="icon-button" type="button" onClick={onClose} aria-label="Close assistant settings">
                <X size={19} />
              </button>
            </div>

            <label className="settings-field">
              <span>Assistant name</span>
              <input
                type="text"
                value={settings.name}
                onChange={handleNameChange}
                maxLength={28}
                placeholder="Assistant name"
                aria-label="Assistant name"
              />
            </label>

            <div className="settings-group">
              <div>
                <span className="settings-label">Tone</span>
                <p>Replies stay short and useful, but the personality changes.</p>
              </div>

              <div className="tone-grid">
                {toneOptions.map((tone) => {
                  const isActive = settings.tone === tone

                  return (
                    <button
                      key={tone}
                      className={`tone-option ${isActive ? 'is-active' : ''}`}
                      type="button"
                      onClick={() => handleToneChange(tone)}
                      aria-pressed={isActive}
                    >
                      <Bot size={15} />
                      <span>{tone}</span>
                      {isActive ? <Check size={15} /> : null}
                    </button>
                  )
                })}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

export default SettingsPanel
