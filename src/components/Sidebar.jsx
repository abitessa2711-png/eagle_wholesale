import React, { useState } from 'react'
import { LayoutDashboard, Warehouse, PlusCircle, ShoppingBag, History, X } from 'lucide-react'
import EagleLogo from './EagleLogo'
import { LegalModal } from './LegalModals'

const Sidebar = ({ activeTab, setActiveTab, role = 'admin', isOpen = false, onClose, syncState }) => {
  const [legalModal, setLegalModal] = useState(null)

  const navItems = [
    { id: 'dashboard',   label: 'முகப்பு',             sub: 'Dashboard',    icon: LayoutDashboard },
    { id: 'stock',       label: 'இருப்புப் பட்டியல்',  sub: 'Live Inventory', icon: Warehouse },
    { id: 'add',         label: 'சரக்கு சேர்த்தல்',   sub: 'Add Stock',     icon: PlusCircle },
    { id: 'sell',        label: 'விற்பனை எஸ்டிமேட்', sub: 'Sell & Estimate', icon: ShoppingBag },
    { id: 'sold',        label: 'விற்பனை வரலாறு',     sub: 'Sales History', icon: History },
  ]

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div className="sidebar-overlay" onClick={onClose} />
      )}

      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        {/* Brand */}
        <div className="sidebar-brand">
          <EagleLogo size={34} />
          <div>
            <div className="sidebar-brand-name">Eagle Silvers</div>
            <div className="sidebar-brand-sub">Wholesale Jewellery</div>
          </div>
          {isOpen && (
            <button onClick={onClose} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 4 }}>
              <X size={18} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {navItems.map(item => {
            const Icon = item.icon
            const isActive = activeTab === item.id

            return (
              <div
                key={item.id}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id)
                  if (onClose) onClose()
                }}
              >
                <Icon size={17} />
                <div>
                  <div style={{ lineHeight: 1.2 }}>{item.label}</div>
                  <div style={{ fontSize: '10px', opacity: 0.7, marginTop: '1px' }}>{item.sub}</div>
                </div>
              </div>
            )
          })}
        </nav>

        {/* Footer with Real Sync Indicator & Terms/Privacy */}
        <div className="sidebar-footer">
          {(() => {
            const status = syncState?.status || 'syncing'
            const color = status === 'ok' ? '#22C55E' : status === 'error' ? '#EF4444' : '#F59E0B'
            const label = status === 'ok'
              ? 'Cloud Sync: Live'
              : status === 'error'
                ? 'Cloud Sync: இணைப்பு இல்லை'
                : 'Cloud Sync: இணைக்கிறது…'
            return (
              <div title={syncState?.error || ''} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '11px', color: '#CBD5E1' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block', flexShrink: 0 }} />
                <span>{label}</span>
              </div>
            )
          })()}
          {syncState?.status === 'ok' && syncState.lastSync && (
            <div style={{ fontSize: '10px', color: '#64748B', marginTop: 2 }}>
              கடைசி sync: {syncState.lastSync.toLocaleTimeString()}
            </div>
          )}
          {syncState?.status === 'error' && (
            <div style={{ fontSize: '10px', color: '#FCA5A5', marginTop: 2 }}>
              {syncState.error}
            </div>
          )}
          <div style={{ fontSize: '10.5px', color: '#64748B', display: 'flex', gap: 8, marginTop: 4 }}>
            <button
              onClick={() => setLegalModal('terms')}
              style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 0, fontSize: '10.5px', textDecoration: 'underline' }}
            >
              விதிமுறைகள்
            </button>
            <span>•</span>
            <button
              onClick={() => setLegalModal('privacy')}
              style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 0, fontSize: '10.5px', textDecoration: 'underline' }}
            >
              தனியுரிமை
            </button>
          </div>
        </div>
      </aside>

      {legalModal && (
        <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />
      )}
    </>
  )
}

export default Sidebar
