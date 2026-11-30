import React from 'react'
import { Menu, LogOut } from 'lucide-react'
import EagleLogo from './EagleLogo'

const Header = ({ username = 'Admin', onLogout, onMenuClick }) => {
  return (
    <header className="app-header">
      <div className="flex" style={{ gap: 10, alignItems: 'center' }}>
        {/* Mobile Hamburger Button */}
        <button
          className="menu-toggle-btn"
          onClick={onMenuClick}
          title="பட்டி (Menu)"
          style={{ width: '34px', height: '34px', borderRadius: '4px' }}
        >
          <Menu size={18} />
        </button>

        <div className="flex" style={{ gap: 10, alignItems: 'center' }}>
          <EagleLogo size={28} />
          <div>
            <span className="header-title">Eagle Silvers</span>
            <span className="header-subtitle hidden-mobile">சிவகாசி • மொத்த நகை வணிக மேலாண்மை</span>
          </div>
        </div>
      </div>

      <div className="header-actions">
        <div className="user-chip">
          <div className="user-avatar">
            {(username || 'A').charAt(0).toUpperCase()}
          </div>
          <span>{username}</span>
        </div>

        <button
          className="btn btn-ghost"
          onClick={onLogout}
          title="வெளியேறு (Logout)"
          style={{ height: '32px', padding: '0 10px', fontSize: '12px', color: 'var(--danger)' }}
        >
          <LogOut size={14} />
          <span className="hidden-mobile">வெளியேறு</span>
        </button>
      </div>
    </header>
  )
}

export default Header
