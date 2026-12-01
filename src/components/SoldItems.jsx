import React, { useState } from 'react'
import { Search, Trash2, Printer, Calendar, CheckCircle2, AlertTriangle, RefreshCw, Eye } from 'lucide-react'
import SalesReportModal from './SalesReportModal'
import BillModal from './BillModal'

const SoldItems = ({ soldItems = [], onDeleteSale, onPurgeSales }) => {
  const [search, setSearch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [showReportModal, setShowReportModal] = useState(false)
  const [previewBill, setPreviewBill] = useState(null)
  const [actionMsg, setActionMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const handlePreviewBill = (item) => {
    const billKey = item.billId || item.billNo
    const billRows = billKey
      ? soldItems.filter(s => (s.billId && s.billId === item.billId) || (!item.billId && s.billNo === item.billNo))
      : [item]

    let meta = {}
    try {
      const allMeta = JSON.parse(localStorage.getItem('eagle_wholesale_bill_meta_v1') || '{}')
      if (item.billId && allMeta[item.billId]) {
        meta = allMeta[item.billId]
      }
    } catch {
      meta = {}
    }

    const fallbackItems = billRows.map(r => ({
      ...r,
      itemName: r.detail ? `${r.variant} (${r.detail})` : r.variant
    }))

    setPreviewBill({
      billNo: item.billNo || '',
      billId: item.billId || item.billNo || 'ESW',
      customerName: item.customerName || 'வாடிக்கையாளர்',
      mobile: item.mobile || '',
      items: (Array.isArray(meta.items) && meta.items.length > 0) ? meta.items : fallbackItems,
      kachaItems: meta.kachaItems || [],
      date: item.date || meta.date || Date.now(),
      goldRate: meta.goldRate ?? '',
      silverRate: meta.silverRate ?? '',
      settlement: meta.settlement || {}
    })
  }

  // Quick Date Range Helpers
  const handleSetThisMonth = () => {
    const now = new Date()
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
    const today = now.toISOString().slice(0, 10)
    setStartDate(firstDay)
    setEndDate(today)
  }

  const handleSetToday = () => {
    const today = new Date().toISOString().slice(0, 10)
    setStartDate(today)
    setEndDate(today)
  }

  const handleClearDates = () => {
    setStartDate('')
    setEndDate('')
  }

  // Filter Sales by Search and Date Range
  const filtered = soldItems.filter(s => {
    const term = search.toLowerCase().trim()
    const matchesSearch = !term ||
      s.customerName?.toLowerCase().includes(term) ||
      s.billId?.toLowerCase().includes(term) ||
      s.billNo?.toLowerCase().includes(term) ||
      s.variant?.toLowerCase().includes(term) ||
      s.category?.toLowerCase().includes(term)

    if (!matchesSearch) return false

    if (startDate) {
      const itemDate = new Date(s.date || s.createdAt)
      const start = new Date(startDate)
      start.setHours(0, 0, 0, 0)
      if (itemDate < start) return false
    }

    if (endDate) {
      const itemDate = new Date(s.date || s.createdAt)
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      if (itemDate > end) return false
    }

    return true
  })

  // Calculations for KPI Display
  const totalBillsCount = new Set(filtered.map(s => s.billId || s.billNo)).size
  const totalSalesVal = filtered.reduce((acc, item) => acc + (item.total || item.totalAmount || item.mc || 0), 0)
  const totalSalesWeight = filtered.reduce((acc, item) => acc + (item.gWt || item.weight || item.nettWt || 0), 0)
  const totalSalesQty = filtered.reduce((acc, item) => acc + (item.quantity || 1), 0)

  // Single Item Delete Handler (with instant stock restoration)
  const handleDeleteItem = async (item) => {
    const billDisplay = item.billId || item.billNo || 'பில்'
    const wtDisplay = parseFloat(item.gWt || item.weight || 0).toFixed(3)
    const qtyDisplay = item.quantity || 1

    const confirmMsg = `பில் எண்: ${billDisplay} (${item.variant})\n\nஇந்தப் பதிவை நீக்க விரும்புகிறீர்களா?\n\nநீக்கினால் இதன் எடை (${wtDisplay}g) மற்றும் எண்ணிக்கை (${qtyDisplay} pcs) உடனடியாக நேரடி இருப்பில் (Live Stock) மீண்டும் சேர்க்கப்படும்!`

    if (!window.confirm(confirmMsg)) return

    try {
      const res = await onDeleteSale(item.id || item.billId)
      const restoredWeight = res?.restoredWeight ? res.restoredWeight.toFixed(3) : wtDisplay
      const restoredQty = res?.restoredQty || qtyDisplay

      setActionMsg(`பில் ${billDisplay} நீக்கப்பட்டது. ${restoredWeight}g (${restoredQty} pcs) சரக்கு மீண்டும் நேரடி இருப்பில் சேர்க்கப்பட்டது!`)
      setTimeout(() => setActionMsg(''), 5000)
    } catch (err) {
      setErrorMsg('நீக்குவதில் பிழை ஏற்பட்டது: ' + err.message)
      setTimeout(() => setErrorMsg(''), 5000)
    }
  }

  // Purge / Clear Bills in Selected Date Range Handler
  const handlePurgeDateRange = async () => {
    if (!startDate || !endDate) {
      alert('தயவுசெய்து தொடக்கத் தேதி மற்றும் முடிவுத் தேதியைத் தேர்ந்தெடுக்கவும்.')
      return
    }

    if (filtered.length === 0) {
      alert('தேர்ந்தெடுக்கப்பட்ட காலத்தில் நீக்குவதற்கு பில்கள் எதுவும் இல்லை.')
      return
    }

    const startDisplay = new Date(startDate).toLocaleDateString('en-GB')
    const endDisplay = new Date(endDate).toLocaleDateString('en-GB')

    const confirmPurge = window.confirm(
      `கவனத்திற்கு:\n${startDisplay} முதல் ${endDisplay} வரையிலான ${filtered.length} விற்பனைப் பதிவுகள் நிரந்தரமாக நீக்கப்படும்!\n\nஅறிக்கையை ஜெராக்ஸ் / பிரிண்ட் எடுத்துவிட்டீர்களா?\n\nஉறுதியாக நீக்க விரும்புகிறீர்களா?`
    )

    if (!confirmPurge) return

    try {
      if (onPurgeSales) {
        const res = await onPurgeSales(startDate, endDate)
        setActionMsg(`${startDisplay} முதல் ${endDisplay} வரையிலான ${res?.deletedCount || filtered.length} பழைய பில்கள் வெற்றிகரமாக அகற்றப்பட்டன!`)
        setTimeout(() => setActionMsg(''), 5000)
      }
    } catch (err) {
      setErrorMsg('பில்களை நீக்குவதில் பிழை: ' + err.message)
      setTimeout(() => setErrorMsg(''), 5000)
    }
  }

  return (
    <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
      
      {/* Title & Action Bar */}
      <div className="flex-between mb-16" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--slate-900)', margin: 0 }}>
            விற்பனை வரலாறு &amp; அறிக்கைகள் (Sales Register &amp; Reports)
          </h2>
          <p className="text-sub" style={{ marginTop: 2 }}>
            பில்கள்: <strong className="tabular-nums" style={{ color: 'var(--slate-900)' }}>{totalBillsCount}</strong> | 
            எடை: <strong className="tabular-nums text-gold">{totalSalesWeight.toFixed(3)}g</strong> | 
            அளவு: <strong className="tabular-nums" style={{ color: 'var(--slate-900)' }}>{totalSalesQty} pcs</strong> | 
            மொத்த விற்பனை: <strong className="tabular-nums" style={{ color: 'var(--slate-900)' }}>₹{totalSalesVal.toLocaleString('en-IN')}</strong>
          </p>
        </div>

        {/* Action Buttons: Print Report & Clear Old Bills */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            onClick={() => setShowReportModal(true)}
            disabled={filtered.length === 0}
            className="btn btn-gold"
            style={{ height: '36px', padding: '0 14px', fontSize: '13px' }}
            title="தேர்ந்தெடுத்த கால அறிக்கையை பிரிண்ட் / ஜெராக்ஸ் எடுக்க"
          >
            <Printer size={15} /> அறிக்கை அச்சிடுக (Print Report)
          </button>

          {(startDate && endDate && filtered.length > 0) && (
            <button
              onClick={handlePurgeDateRange}
              className="btn btn-outline"
              style={{ height: '36px', padding: '0 12px', fontSize: '12px', color: '#DC2626', borderColor: '#DC2626' }}
              title="தேர்ந்தெடுத்த கால பழைய பில்களை சிஸ்டத்திலிருந்து நீக்க"
            >
              <Trash2 size={14} /> இக்கால பில்களை நீக்குக ({filtered.length})
            </button>
          )}
        </div>
      </div>

      {/* Notifications */}
      {actionMsg && (
        <div className="toast-success mb-14" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#F0FDF4', color: '#16A34A', border: '1px solid #BBF7D0', borderRadius: 6 }}>
          <CheckCircle2 size={16} />
          <span style={{ fontSize: '13px', fontWeight: 600 }}>{actionMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="toast-error mb-14" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA', borderRadius: 6 }}>
          <AlertTriangle size={16} />
          <span style={{ fontSize: '13px', fontWeight: 600 }}>{errorMsg}</span>
        </div>
      )}

      {/* Filter and Date Range Control Card */}
      <div className="card mb-16" style={{ padding: '14px 18px', background: '#FFFFFF' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          
          {/* Search Box */}
          <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
            <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--slate-400)' }} />
            <input
              type="text"
              placeholder="பில் எண், வாடிக்கையாளர் அல்லது பொருள் தேடுக..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: '34px', height: '36px', fontSize: '13px' }}
            />
          </div>

          {/* Date Range Inputs & Presets */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-600)' }}>முதல்:</label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                style={{ height: '36px', fontSize: '12px', padding: '0 8px' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-600)' }}>வரை:</label>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                style={{ height: '36px', fontSize: '12px', padding: '0 8px' }}
              />
            </div>

            {/* Quick Filter Buttons */}
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleSetThisMonth}
                style={{ height: '36px', padding: '0 10px', fontSize: '11.5px', fontWeight: 600 }}
              >
                இந்த மாதம்
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleSetToday}
                style={{ height: '36px', padding: '0 10px', fontSize: '11.5px', fontWeight: 600 }}
              >
                இன்று
              </button>
              {(startDate || endDate) && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleClearDates}
                  style={{ height: '36px', padding: '0 8px', fontSize: '11.5px' }}
                  title="தேதி வடிகட்டியை நீக்கு"
                >
                  அனைத்தும்
                </button>
              )}
            </div>

          </div>

        </div>
      </div>

      {/* Desktop Table View */}
      <div className="desktop-table-view card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
          <table style={{ width: '100%', minWidth: '720px' }}>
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
                <th style={{ width: '90px', textAlign: 'center' }}>பார்வை / நீக்கு</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, idx) => {
                const wt = parseFloat(item.gWt || item.weight || item.nettWt || 0).toFixed(3)
                const billCode = item.billId || item.billNo || '-'

                return (
                  <tr key={item.id || idx}>
                    <td style={{ textAlign: 'center', color: 'var(--slate-400)', fontSize: '12px' }} className="tabular-nums">{idx + 1}</td>
                    <td className="fw-700 tabular-nums" style={{ color: 'var(--brand-blue)' }}>
                      {billCode}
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
                      <span className="fw-600">{item.quantity || 1} pc{(item.quantity || 1) !== 1 ? 's' : ''}</span>
                    </td>
                    <td style={{ textAlign: 'right' }} className="fw-600 tabular-nums">
                      {wt}g
                    </td>
                    <td style={{ textAlign: 'right' }} className="fw-700 tabular-nums text-gold">
                      ₹{(item.total || item.totalAmount || item.mc || 0).toLocaleString('en-IN')}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <button
                          className="btn btn-ghost"
                          style={{ padding: '4px 6px', height: '28px', color: '#0F2942' }}
                          title="பில் முன்னோட்டம் & WhatsApp (Preview / Print / WhatsApp)"
                          onClick={() => handlePreviewBill(item)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          className="btn-danger-ghost"
                          style={{ padding: '4px 6px' }}
                          title="நீக்கு & சரக்கை இருப்பில் சேர்க்க (Delete & Restore Stock)"
                          onClick={() => handleDeleteItem(item)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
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
        {filtered.map((item, idx) => {
          const wt = parseFloat(item.gWt || item.weight || item.nettWt || 0).toFixed(3)
          const billCode = item.billId || item.billNo || '-'

          return (
            <div key={item.id || idx} className="mobile-item-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700 }} className="tabular-nums">#{idx + 1}</span>
                  <span className="fw-700 tabular-nums" style={{ fontSize: '12.5px', color: 'var(--brand-blue)' }}>{billCode}</span>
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
                    ₹{(item.total || item.totalAmount || item.mc || 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, borderTop: '1px solid var(--slate-100)', paddingTop: 6, marginTop: 4 }}>
                <div style={{ fontSize: '11.5px', color: 'var(--slate-600)' }} className="tabular-nums">
                  எடை: <strong style={{ color: 'var(--bullion-gold)' }}>{wt}g</strong> | அளவு: <strong>{item.quantity || 1} pcs</strong>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    className="btn btn-ghost"
                    style={{ padding: '3px 8px', height: '28px', fontSize: '11.5px', color: '#0F2942', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    onClick={() => handlePreviewBill(item)}
                  >
                    <Eye size={13} /> பில் பார்வை
                  </button>
                  <button
                    className="btn-danger-ghost"
                    style={{ padding: '3px 8px', height: '28px', fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: 4 }}
                    onClick={() => handleDeleteItem(item)}
                  >
                    <Trash2 size={13} /> நீக்கு
                  </button>
                </div>
              </div>
            </div>
          )
        })}
        {filtered.length === 0 && (
          <div className="card" style={{ textAlign: 'center', padding: 30, color: 'var(--slate-500)' }}>
            விற்பனைப் பதிவுகள் எதுவும் இல்லை
          </div>
        )}
      </div>

      {/* Printable Report Modal */}
      {showReportModal && (
        <SalesReportModal
          sales={filtered}
          startDate={startDate}
          endDate={endDate}
          onClose={() => setShowReportModal(false)}
        />
      )}

      {/* Individual Bill Preview Modal */}
      {previewBill && (
        <BillModal
          bill={previewBill}
          onClose={() => setPreviewBill(null)}
        />
      )}

    </div>
  )
}

export default SoldItems
