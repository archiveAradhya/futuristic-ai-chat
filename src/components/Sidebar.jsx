import { AnimatePresence, motion } from 'framer-motion'
import { MessageSquare, Plus, Search, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'

const formatChatDate = (dateValue) => {
  if (!dateValue) return 'No activity'

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(dateValue))
}

function Sidebar({
  chats,
  activeChatId,
  isOpen,
  onClose,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onClearChats,
}) {
  const [query, setQuery] = useState('')

  const filteredChats = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return chats

    return chats.filter((chat) => {
      const searchable = [chat.title, ...chat.messages.map((message) => message.content)]
        .join(' ')
        .toLowerCase()

      return searchable.includes(normalizedQuery)
    })
  }, [chats, query])

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.button
            className="sidebar-backdrop"
            type="button"
            aria-label="Close chats"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <aside className={`sidebar-panel ${isOpen ? 'is-open' : ''}`}>
        <div className="sidebar-header">
          <div>
            <p className="eyebrow">Conversation Matrix</p>
            <h2>Chat History</h2>
          </div>
          <button className="icon-button close-sidebar" type="button" onClick={onClose} aria-label="Close chats">
            <X size={19} />
          </button>
        </div>

        <button className="new-chat-button" type="button" onClick={onNewChat}>
          <Plus size={18} />
          <span>New Chat</span>
        </button>

        <label className="search-box">
          <Search size={17} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search chats"
            aria-label="Search chats"
          />
        </label>

        <div className="chat-list">
          {filteredChats.length ? (
            filteredChats.map((chat) => {
              const lastMessage = chat.messages[chat.messages.length - 1]
              const isActive = chat.id === activeChatId

              return (
                <div
                  key={chat.id}
                  className={`chat-history-item ${isActive ? 'is-active' : ''}`}
                >
                  <button className="chat-history-main" type="button" onClick={() => onSelectChat(chat.id)}>
                    <span className="history-icon" aria-hidden="true">
                      <MessageSquare size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="history-title">{chat.title}</span>
                      <span className="history-preview">{lastMessage?.content || 'New conversation'}</span>
                    </span>
                    <span className="history-date">{formatChatDate(chat.updatedAt)}</span>
                  </button>
                  <button
                    className="history-delete"
                    type="button"
                    onClick={() => onDeleteChat(chat.id)}
                    aria-label={`Delete ${chat.title}`}
                    title="Delete chat"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              )
            })
          ) : (
            <div className="empty-history">
              <MessageSquare size={20} />
              <span>No saved chats</span>
            </div>
          )}
        </div>

        <div className="sidebar-footer">
          <button className="clear-button" type="button" onClick={onClearChats} disabled={!chats.length}>
            <Trash2 size={17} />
            <span>Clear All Chats</span>
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
