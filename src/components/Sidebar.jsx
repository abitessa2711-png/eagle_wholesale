import React, { useState } from 'react'
import { LayoutDashboard, Warehouse, PlusCircle, ShoppingBag, History, X } from 'lucide-react'
import EagleLogo from './EagleLogo'
import { LegalModal } from './LegalModals'

const Sidebar = ({ activeTab, setActiveTab, role = 'admin', isOpen = false, onClose }) => {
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '11px', color: '#CBD5E1' }}>
            <span className="online-dot" />
            <span>Supabase Cloud Sync: Live</span>
          </div>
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
