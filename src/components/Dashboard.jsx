import React from 'react'
import { Package, TrendingUp, AlertTriangle, ArrowUpRight, Plus, ShoppingBag } from 'lucide-react'

const Dashboard = ({ products = [], sales = [], setActiveTab }) => {
  // Aggregate Stats (only active stock with positive weight & quantity)
  const activeProducts = products.filter(p => (parseFloat(p.weight) || 0) > 0.001 && (parseInt(p.quantity) || 0) > 0)
  const totalWeight = activeProducts.reduce((s, p) => s + (p.weight || 0), 0)
  const totalQty    = activeProducts.reduce((s, p) => s + (p.quantity || 0), 0)
  
  const productGroups = {}
  activeProducts.forEach(p => {
    const key = `${p.category}-${p.subcategory}-${p.variant}`
    if (!productGroups[key]) {
      productGroups[key] = { ...p, totalQuantity: 0, totalWeight: 0 }
    }
    productGroups[key].totalQuantity += (p.quantity || 0)
    productGroups[key].totalWeight += (p.weight || 0)
  })
  
  const lowStock = Object.values(productGroups).filter(g => g.totalQuantity < 3)
  
  const todayStr = new Date().toISOString().split('T')[0]
  const todaysSales = sales.filter(s => (s.date && s.date.split('T')[0]) === todayStr)
  const todayRevenue = todaysSales.reduce((s, i) => s + (i.total || 0), 0)
  const todaySoldQty = todaysSales.reduce((s, i) => s + (i.quantity || 0), 0)

  return (
    <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
      {/* Page Title & Quick Actions */}
      <div className="flex-between mb-16" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--slate-900)', margin: 0 }}>
            வணிக மேலாண்மை முகப்பு (Wholesale Dashboard)
          </h2>
          <p className="text-sub" style={{ marginTop: 2 }}>
            Eagle Silvers • சிவகாசி மொத்த நகை கையிருப்பு மற்றும் விற்பனை விபரம்
          </p>
        </div>

        {/* Quick Action Buttons for Busy Counter Staff */}
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setActiveTab('sell')}
            className="btn btn-add"
            style={{ height: '34px', fontSize: '12.5px' }}
          >
            <ShoppingBag size={14} /> புதிய எஸ்டிமேட் (New Estimate)
          </button>
          <button
            onClick={() => setActiveTab('add')}
            className="btn btn-ghost"
            style={{ height: '34px', fontSize: '12.5px' }}
          >
            <Plus size={14} /> சரக்கு வரவு (Add Stock)
          </button>
        </div>
      </div>

      {/* 3 Grounded Operational Metric Cards */}
      <div className="stat-cards-grid">
        {/* Card 1: Live Bullion Inventory */}
        <div className="stat-card">
          <div className="stat-icon-wrap" style={{ color: 'var(--brand-blue)', background: '#EFF6FF', borderColor: '#DBEAFE' }}>
            <Package size={18} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="stat-value tabular-nums">
              {totalQty.toLocaleString('en-IN')} <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--slate-500)' }}>pcs</span>
            </div>
            <div className="stat-label">
              மொத்த இருப்பு எடை: <span className="text-gold fw-700">{totalWeight.toFixed(3)}g</span>
            </div>
            <div className="stat-sub">Live Inventory Balance in Hand</div>
          </div>
        </div>

        {/* Card 2: Today's Sales */}
        <div className="stat-card">
          <div className="stat-icon-wrap" style={{ color: 'var(--success)', background: 'var(--success-bg)', borderColor: 'var(--success-border)' }}>
            <TrendingUp size={18} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="stat-value tabular-nums" style={{ color: 'var(--slate-900)' }}>
              ₹{todayRevenue.toLocaleString('en-IN')}
            </div>
            <div className="stat-label">
              இன்றைய விற்பனை: <span style={{ fontWeight: 700 }}>{todaySoldQty} pcs</span> ({todaysSales.length} பில்கள்)
            </div>
            <div className="stat-sub">Today's Realized Revenue</div>
          </div>
        </div>

        {/* Card 3: Low Stock Alerts */}
        <div className="stat-card">
          <div className="stat-icon-wrap" style={{ color: 'var(--bullion-gold)', background: 'var(--warning-bg)', borderColor: 'var(--warning-border)' }}>
            <AlertTriangle size={18} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="stat-value tabular-nums" style={{ color: lowStock.length > 0 ? 'var(--bullion-gold)' : 'var(--slate-900)' }}>
              {lowStock.length} <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--slate-500)' }}>வகைகள்</span>
            </div>
            <div className="stat-label">மறுஆர்டர் தேவைப்படும் இருப்பு</div>
            <div className="stat-sub">&lt; 3 pcs மீதமுள்ள பொருட்கள்</div>
          </div>
        </div>
      </div>

      {/* 2-Panel Operational Grid */}
      <div className="dashboard-panels-grid">
        {/* Panel 1: Recently Added Stock */}
        <div className="card">
          <div className="card-title">
            <span>சமீபத்திய வரவுப் பதிவுகள் (Recent Inward Stock)</span>
            <button
              onClick={() => setActiveTab('stock')}
              style={{ background: 'none', border: 'none', color: 'var(--brand-blue)', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 2 }}
            >
              அனைத்தும் <ArrowUpRight size={13} />
            </button>
          </div>

          {/* Desktop Table View */}
          <div className="desktop-table-view">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: '45%' }}>பொருள் (Variant)</th>
                    <th style={{ width: '25%' }}>பிரிவு</th>
                    <th style={{ width: '30%', textAlign: 'right' }}>கையிருப்பு</th>
                  </tr>
                </thead>
                <tbody>
                  {activeProducts.slice(-6).reverse().map(p => (
                    <tr key={p.id}>
                      <td>
                        <div className="fw-700" style={{ color: 'var(--slate-900)', fontSize: '13px' }}>{p.variant}</div>
                        {p.detail && <div style={{ fontSize: '11px', color: 'var(--slate-500)' }}>{p.detail}</div>}
                      </td>
                      <td>
                        <span className="badge badge-blue">{p.category}</span>
                      </td>
                      <td style={{ textAlign: 'right' }} className="tabular-nums">
                        <span className="fw-700" style={{ color: 'var(--slate-900)' }}>{p.quantity} pcs</span>
                        <span style={{ fontSize: '11.5px', color: 'var(--bullion-gold)', marginLeft: 6 }}>
                          {(p.weight || 0).toFixed(3)}g
                        </span>
                      </td>
                    </tr>
                  ))}
                  {activeProducts.length === 0 && (
                    <tr>
                      <td colSpan="3" style={{ textAlign: 'center', padding: 24, color: 'var(--slate-500)' }}>
                        சரக்கு விவரங்கள் எதுவும் பதிவு செய்யப்படவில்லை
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="mobile-card-list">
            {activeProducts.slice(-5).reverse().map(p => (
              <div key={p.id} className="mobile-item-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span className="fw-700" style={{ fontSize: '13px', color: 'var(--slate-900)' }}>{p.variant}</span>
                  <span className="badge badge-blue">{p.category}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--slate-600)' }}>
                  <span>{p.subcategory || p.detail || '-'}</span>
                  <span className="fw-700 tabular-nums" style={{ color: 'var(--bullion-gold)' }}>
                    {p.quantity} pcs | {(p.weight || 0).toFixed(3)}g
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Panel 2: Low Stock Watchlist */}
        <div className="card">
          <div className="card-title">
            <span>குறைந்த இருப்பு எச்சரிக்கை (Low Stock Watch)</span>
            <span className="badge badge-amber">{lowStock.length} items</span>
          </div>

          <div style={{ maxHeight: '310px', overflowY: 'auto' }}>
            {lowStock.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--slate-500)', fontSize: '13px' }}>
                அனைத்துப் பொருட்களும் போதுமான அளவில் கையிருப்பில் உள்ளன.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {lowStock.map((p, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '9px 12px',
                      background: 'var(--slate-50)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)'
                    }}
                  >
                    <div>
                      <div className="fw-700" style={{ fontSize: '13px', color: 'var(--slate-900)' }}>
                        {p.variant}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--slate-500)' }}>
                        {p.category} {p.subcategory ? `• ${p.subcategory}` : ''}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="text-danger fw-700 tabular-nums" style={{ fontSize: '13px' }}>
                        {p.totalQuantity} pcs
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--slate-500)' }} className="tabular-nums">
                        {p.totalWeight.toFixed(3)}g
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
