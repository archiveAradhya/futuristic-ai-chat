import { Menu, Plus, Radio, Settings, Trash2, Zap } from 'lucide-react'

function Header({ activeChat, assistantName, aiTyping, onOpenSidebar, onOpenSettings, onNewChat, onDeleteChat }) {
  return (
    <header className="topbar">
      <div className="flex min-w-0 items-center gap-3">
        <button className="icon-button sidebar-trigger" type="button" onClick={onOpenSidebar} aria-label="Open chats">
          <Menu size={20} />
        </button>

        <div className="brand-mark" aria-hidden="true">
          <Zap size={18} />
        </div>

        <div className="min-w-0">
          <p className="eyebrow">{assistantName} AI</p>
          <h1>{activeChat?.title || 'Command Console'}</h1>
        </div>
      </div>

      <div className="topbar-actions">
        <div className={`status-pill ${aiTyping ? 'is-thinking' : ''}`}>
          <span className="status-dot" />
          <Radio size={15} />
          <span>{aiTyping ? 'Synthesizing' : 'Online'}</span>
        </div>

        <button className="icon-button" type="button" onClick={onNewChat} aria-label="New chat" title="New chat">
          <Plus size={20} />
        </button>

        <button
          className="icon-button"
          type="button"
          onClick={onOpenSettings}
          aria-label="Open assistant settings"
          title="Assistant settings"
        >
          <Settings size={19} />
        </button>

        <button
          className="icon-button"
          type="button"
          onClick={onDeleteChat}
          disabled={!activeChat}
          aria-label="Delete current chat"
          title="Delete current chat"
        >
          <Trash2 size={19} />
        </button>
      </div>
    </header>
  )
}

export default Header
