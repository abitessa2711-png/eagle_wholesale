import React, { useState } from 'react'
import { Search, Trash2 } from 'lucide-react'

const SoldItems = ({ soldItems = [], onDeleteSale }) => {
  const [search, setSearch] = useState('')

  const filtered = soldItems.filter(s => {
    const term = search.toLowerCase().trim()
    return !term ||
      s.customerName?.toLowerCase().includes(term) ||
      s.billId?.toLowerCase().includes(term) ||
      s.variant?.toLowerCase().includes(term) ||
      s.category?.toLowerCase().includes(term)
  })

  const totalSalesVal = filtered.reduce((acc, item) => acc + (item.total || 0), 0)
  const totalSalesWeight = filtered.reduce((acc, item) => acc + (item.weight || item.gWt || 0), 0)
  const totalSalesQty = filtered.reduce((acc, item) => acc + (item.quantity || 0), 0)

  return (
    <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
      {/* Title */}
      <div className="flex-between mb-16" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--slate-900)', margin: 0 }}>
            விற்பனை வரலாறு (Sales Register)
          </h2>
          <p className="text-sub" style={{ marginTop: 2 }}>
            மொத்த விற்பனை: <strong className="tabular-nums" style={{ color: 'var(--slate-900)' }}>₹{totalSalesVal.toLocaleString('en-IN')}</strong> | எடை: <strong className="tabular-nums text-gold">{totalSalesWeight.toFixed(3)}g</strong> | அளவு: <strong className="tabular-nums" style={{ color: 'var(--slate-900)' }}>{totalSalesQty} pcs</strong> ({filtered.length} பதிவுகள்)
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card mb-16" style={{ padding: '12px 16px' }}>
        <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--slate-400)' }} />
          <input
            type="text"
            placeholder="பில் எண், வாடிக்கையாளர் அல்லது பொருள் தேடுக..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: '34px', height: '36px', fontSize: '13px' }}
          />
        </div>
      </div>

      {/* Desktop View Table */}
      <div className="desktop-table-view card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
          <table style={{ width: '100%', minWidth: '680px' }}>
            <thead>
              <tr>
                <th style={{ width: '38px', textAlign: 'center' }}>#</th>
                <th style={{ width: '90px', textAlign: 'left' }}>பில் எண்</th>
                <th style={{ width: '85px', textAlign: 'left' }}>தேதி</th>
                <th style={{ width: '140px', textAlign: 'left' }}>வாடிக்கையாளர்</th>
                <th style={{ minWidth: '160px', textAlign: 'left' }}>பொருள் (Variant)</th>
                <th style={{ width: '65px', textAlign: 'center' }}>அளவு</th>
                <th style={{ width: '95px', textAlign: 'right' }}>எடை (g)</th>
                <th style={{ width: '105px', textAlign: 'right' }}>பில் தொகை</th>
                <th style={{ width: '40px', textAlign: 'center' }}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, idx) => (
                <tr key={item.id || idx}>
                  <td style={{ textAlign: 'center', color: 'var(--slate-400)', fontSize: '12px' }} className="tabular-nums">{idx + 1}</td>
                  <td className="fw-700 tabular-nums" style={{ color: 'var(--brand-blue)' }}>
                    {item.billId}
                  </td>
                  <td style={{ fontSize: '12px', color: 'var(--slate-500)' }} className="tabular-nums">
                    {new Date(item.date).toLocaleDateString('en-GB')}
                  </td>
                  <td style={{ fontWeight: 600, color: 'var(--slate-900)' }}>
                    {item.customerName || 'வாடிக்கையாளர்'}
                  </td>
                  <td>
                    <span className="fw-700" style={{ color: 'var(--slate-900)' }}>{item.variant}</span>
                    {item.category && <span style={{ fontSize: 11, color: 'var(--slate-500)', display: 'block' }}>{item.category}</span>}
                  </td>
                  <td style={{ textAlign: 'center' }} className="tabular-nums">
                    <span className="fw-600">{item.quantity} pc{item.quantity !== 1 ? 's' : ''}</span>
                  </td>
                  <td style={{ textAlign: 'right' }} className="fw-600 tabular-nums">
                    {item.weight ? `${parseFloat(item.weight).toFixed(3)}g` : '-'}
                  </td>
                  <td style={{ textAlign: 'right' }} className="fw-700 tabular-nums text-gold">
                    ₹{item.total?.toLocaleString('en-IN')}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      className="btn-danger-ghost"
                      style={{ padding: '3px 6px' }}
                      title="நீக்கு (Delete)"
                      onClick={() => {
                        if (confirm('இந்தப் விற்பனைப் பதிவை நீக்க விரும்புகிறீர்களா? நீக்கினால் இதன் அளவு மற்றும் எடை மீண்டும் நேரடி இருப்பில் சேர்க்கப்படும்.')) {
                          onDeleteSale && onDeleteSale(item.id)
                        }
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: 40, color: 'var(--slate-500)' }}>
                    விற்பனைப் பதிவுகள் எதுவும் இல்லை
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile View Cards */}
      <div className="mobile-card-list">
        {filtered.map((item, idx) => (
          <div key={item.id || idx} className="mobile-item-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700 }} className="tabular-nums">#{idx + 1}</span>
                <span className="fw-700 tabular-nums" style={{ fontSize: '12.5px', color: 'var(--brand-blue)' }}>{item.billId}</span>
              </div>
              <span style={{ fontSize: '11.5px', color: 'var(--slate-500)' }} className="tabular-nums">
                {new Date(item.date).toLocaleDateString('en-GB')}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
              <div>
                <div className="fw-700" style={{ fontSize: '14px', color: 'var(--slate-900)' }}>{item.variant}</div>
                <div style={{ fontSize: '12px', color: 'var(--slate-600)' }}>
                  {item.customerName || 'வாடிக்கையாளர்'} {item.category ? `• ${item.category}` : ''}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '10px', color: 'var(--slate-500)' }}>பில் தொகை</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--slate-900)' }} className="tabular-nums">
                  ₹{item.total?.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--slate-100)', paddingTop: 6, marginTop: 4 }}>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-600)' }} className="tabular-nums">
                எடை: <strong style={{ color: 'var(--bullion-gold)' }}>{item.weight ? `${parseFloat(item.weight).toFixed(3)}g` : '-'}</strong> | அளவு: <strong>{item.quantity} pcs</strong>
              </div>
              <button
                className="btn-danger-ghost"
                style={{ padding: '3px 6px', height: '26px', fontSize: '11px' }}
                onClick={() => {
                  if (confirm('இந்தப் விற்பனைப் பதிவை நீக்க விரும்புகிறீர்களா? நீக்கினால் இதன் அளவு மற்றும் எடை மீண்டும் நேரடி இருப்பில் சேர்க்கப்படும்.')) {
                    onDeleteSale && onDeleteSale(item.id)
                  }
                }}
              >
                <Trash2 size={12} /> நீக்கு
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="card" style={{ textAlign: 'center', padding: 30, color: 'var(--slate-500)' }}>
            விற்பனைப் பதிவுகள் எதுவும் இல்லை
          </div>
        )}
      </div>
    </div>
  )
}

export default SoldItems
