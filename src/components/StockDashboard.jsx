import React, { useState } from 'react'
import { Search, Trash2, Package } from 'lucide-react'

const StockDashboard = ({ products = [], onDelete, role = 'admin' }) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')

  const activeProducts = products.filter(p => (parseFloat(p.weight) || 0) > 0.001 && (parseInt(p.quantity) || 0) > 0)
  const categories = ['All', ...new Set(activeProducts.map(p => p.category).filter(Boolean))]

  const filtered = activeProducts.filter(p => {
    const term = searchTerm.toLowerCase().trim()
    const matchesSearch = !term ||
      p.variant?.toLowerCase().includes(term) ||
      p.category?.toLowerCase().includes(term) ||
      p.subcategory?.toLowerCase().includes(term) ||
      p.detail?.toLowerCase().includes(term)

    const matchesCat = selectedCategory === 'All' || p.category === selectedCategory
    return matchesSearch && matchesCat
  })

  // Total Statistics
  const totalStockQty = activeProducts.reduce((sum, p) => sum + (p.quantity || 0), 0)
  const totalStockWeight = activeProducts.reduce((sum, p) => sum + (p.weight || 0), 0)

  return (
    <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
      {/* Title & Live Metric Line */}
      <div className="flex-between mb-16" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--slate-900)', margin: 0 }}>
            நேரடி இருப்புப் பட்டியல் (Live Stock Inventory)
          </h2>
          <p className="text-sub" style={{ marginTop: 2 }}>
            மொத்த சரக்கு: <strong className="tabular-nums" style={{ color: 'var(--slate-900)' }}>{totalStockQty.toLocaleString('en-IN')} pcs</strong> | மொத்த எடை: <strong className="tabular-nums text-gold">{totalStockWeight.toFixed(3)}g</strong> ({filtered.length} வகைகள்)
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="card mb-16" style={{ padding: '12px 16px' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
            <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--slate-400)' }} />
            <input
              type="text"
              placeholder="பொருள், பிரிவு அல்லது விவரம் தேடுக..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{ paddingLeft: 34, height: 36, fontSize: '13px' }}
            />
          </div>

          <div style={{ minWidth: '160px' }}>
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              style={{ height: 36, fontSize: '13px' }}
            >
              {categories.map(c => (
                <option key={c} value={c}>{c === 'All' ? 'அனைத்துப் பிரிவுகள் (All Categories)' : c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Desktop Table View */}
      <div className="card desktop-table-view" style={{ padding: '0', overflow: 'hidden' }}>
        <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
          <table style={{ minWidth: '600px' }}>
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center' }}>#</th>
                <th style={{ minWidth: '180px', textAlign: 'left' }}>பொருள் (Variant)</th>
                <th style={{ minWidth: '110px', textAlign: 'left' }}>பிரிவு</th>
                <th style={{ minWidth: '110px', textAlign: 'left' }}>உட்பிரிவு</th>
                <th style={{ minWidth: '80px', textAlign: 'center' }}>அளவு</th>
                <th style={{ minWidth: '120px', textAlign: 'right' }}>மொத்த எடை (Total Wt)</th>
                {role === 'admin' && <th style={{ width: '45px', textAlign: 'center' }}></th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, idx) => {
                const totalWt = p.weight || 0
                const isKodi = p.category === 'கொடி'
                const displayQty = isKodi ? (totalWt > 0.001 ? 1 : 0) : (p.quantity || 0)

                return (
                  <tr key={p.id || idx}>
                    <td style={{ textAlign: 'center', color: 'var(--slate-400)', fontSize: '12px' }} className="tabular-nums">{idx + 1}</td>
                    <td>
                      <div className="fw-700" style={{ color: 'var(--slate-900)', fontSize: '13px' }}>{p.variant}</div>
                      {p.detail && <div style={{ fontSize: 11, color: 'var(--slate-500)' }}>{p.detail}</div>}
                    </td>
                    <td><span className="badge badge-blue">{p.category}</span></td>
                    <td style={{ color: 'var(--slate-600)' }}>{p.subcategory || '-'}</td>
                    <td style={{ textAlign: 'center' }} className="tabular-nums">
                      <span className="fw-700" style={{ color: 'var(--slate-900)' }}>{displayQty} pc{displayQty !== 1 ? 's' : ''}</span>
                    </td>
                    <td style={{ textAlign: 'right' }} className="fw-700 tabular-nums text-gold">
                      {totalWt > 0 ? `${totalWt.toFixed(3)}g` : '0.000g'}
                    </td>
                    {role === 'admin' && (
                      <td style={{ textAlign: 'center' }}>
                        <button
                          className="btn-danger-ghost"
                          onClick={() => {
                            if (confirm(`"${p.variant}" இருப்பை நிரந்தரமாக நீக்க விரும்புகிறீர்களா?`)) {
                              onDelete && onDelete(p.id)
                            }
                          }}
                          title="நீக்கு (Delete)"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: 40, color: 'var(--slate-500)' }}>
                    தேடலுக்குரிய பொருட்கள் எதுவும் இருப்பில் இல்லை
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile View Cards */}
      <div className="mobile-card-list">
        {filtered.map((p, idx) => {
          const totalWt = p.weight || 0
          const isKodi = p.category === 'கொடி'
          const displayQty = isKodi ? (totalWt > 0.001 ? 1 : 0) : (p.quantity || 0)

          return (
            <div key={p.id || idx} className="mobile-item-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                <div style={{ flex: 1, paddingRight: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700 }} className="tabular-nums">#{idx + 1}</span>
                    <span className="fw-700" style={{ fontSize: '14px', color: 'var(--slate-900)' }}>{p.variant}</span>
                    <span className="badge badge-blue">{p.category}</span>
                  </div>
                  {(p.subcategory || p.detail) && (
                    <div style={{ fontSize: '11.5px', color: 'var(--slate-500)', marginTop: 2 }}>
                      {p.subcategory} {p.detail ? `• ${p.detail}` : ''}
                    </div>
                  )}
                </div>
                {role === 'admin' && (
                  <button
                    className="btn-danger-ghost"
                    onClick={() => {
                      if (confirm(`"${p.variant}" இருப்பை நிரந்தரமாக நீக்க விரும்புகிறீர்களா?`)) {
                        onDelete && onDelete(p.id)
                      }
                    }}
                    title="நீக்கு"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              {/* Metric Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, background: 'var(--slate-50)', padding: '6px 10px', borderRadius: 4, marginTop: 6 }}>
                <div>
                  <div style={{ fontSize: '10.5px', color: 'var(--slate-500)' }}>கையிருப்பு அளவு</div>
                  <div className="fw-700 tabular-nums" style={{ fontSize: '12.5px', color: 'var(--slate-900)' }}>{displayQty} pc{displayQty !== 1 ? 's' : ''}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '10.5px', color: 'var(--slate-500)' }}>மொத்த எடை</div>
                  <div className="fw-700 tabular-nums text-gold" style={{ fontSize: '12.5px' }}>{totalWt > 0 ? `${totalWt.toFixed(3)}g` : '0.000g'}</div>
                </div>
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--slate-500)' }}>
            <Package size={26} opacity={0.3} style={{ margin: '0 auto 6px' }} />
            <div>பொருட்கள் எதுவும் இல்லை</div>
          </div>
        )}
      </div>
    </div>
  )
}

export default StockDashboard
