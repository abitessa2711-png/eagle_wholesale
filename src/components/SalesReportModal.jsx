import React from 'react'
import { Printer, X } from 'lucide-react'
import EagleLogo from './EagleLogo'

const SalesReportModal = ({ sales = [], startDate, endDate, onClose }) => {
  const totalBills = new Set(sales.map(s => s.billId || s.billNo)).size
  const totalQty = sales.reduce((sum, s) => sum + (s.quantity || 1), 0)
  const totalGwt = sales.reduce((sum, s) => sum + (s.gWt || s.weight || 0), 0)
  const totalNett = sales.reduce((sum, s) => sum + (s.nettWt || s.weight || 0), 0)
  const totalPure = sales.reduce((sum, s) => sum + (s.pureWt || 0), 0)
  const totalMc = sales.reduce((sum, s) => sum + (s.mc || 0), 0)
  const totalAmount = sales.reduce((sum, s) => sum + (s.total || s.totalAmount || s.mc || 0), 0)

  const formattedStart = startDate ? new Date(startDate).toLocaleDateString('en-GB') : 'தொடக்கத்திலிருந்து'
  const formattedEnd = endDate ? new Date(endDate).toLocaleDateString('en-GB') : 'இன்று வரை'

  const handlePrint = () => {
    const printElement = document.getElementById('printable-sales-report')
    if (!printElement) return

    let iframe = document.getElementById('sales-report-iframe')
    if (!iframe) {
      iframe = document.createElement('iframe')
      iframe.id = 'sales-report-iframe'
      iframe.style.position = 'fixed'
      iframe.style.right = '0'
      iframe.style.bottom = '0'
      iframe.style.width = '0'
      iframe.style.height = '0'
      iframe.style.border = '0'
      document.body.appendChild(iframe)
    }

    const doc = iframe.contentWindow.document
    doc.open()
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Eagle Silvers Sales Report - ${formattedStart} to ${formattedEnd}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 8mm;
            }
            body {
              margin: 0;
              padding: 0;
              background: #FFFFFF !important;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              color: #000000 !important;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            * {
              box-sizing: border-box;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 10.5px;
            }
            th, td {
              border: 1px solid #000000;
              padding: 4px 6px;
            }
            th {
              background: #F1F5F9 !important;
              font-weight: bold;
              text-align: center;
            }
            .text-left { text-align: left; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .fw-bold { font-weight: bold; }
          </style>
        </head>
        <body>
          ${printElement.innerHTML}
        </body>
      </html>
    `)
    doc.close()

    setTimeout(() => {
      iframe.contentWindow.focus()
      iframe.contentWindow.print()
    }, 250)
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()} style={{ padding: '8px', zIndex: 99999 }}>
      <div className="modal-content" style={{ width: '100%', maxWidth: '960px', background: '#FFFFFF', maxHeight: '96vh', overflowY: 'auto', borderRadius: 8, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
        
        {/* Header Action Bar */}
        <div style={{ padding: '12px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC' }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0F172A', margin: 0 }}>
              விற்பனை அறிக்கை பார்வை (Sales Report - Xerox &amp; Record Print)
            </h3>
            <span style={{ fontSize: 12, color: '#64748B' }}>
              தேதி வரம்பு: {formattedStart} முதல் {formattedEnd} வரை ({sales.length} உருப்படிகள், {totalBills} பில்கள்)
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button className="btn btn-gold" onClick={handlePrint} style={{ height: '34px', padding: '0 14px', fontSize: '13px' }}>
              <Printer size={15} /> அறிக்கை அச்சிடுக (Print / Xerox)
            </button>
            <button className="btn btn-ghost" onClick={onClose} style={{ height: '34px', padding: '0 8px' }}>
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Printable Document Container — Pure White Clean Styling */}
        <div style={{ padding: '16px', background: '#FFFFFF' }}>
          <div id="printable-sales-report" style={{ width: '100%', background: '#FFFFFF', color: '#000000', padding: '12px', border: '1.5px solid #000000', boxSizing: 'border-box' }}>
            
            {/* Header: Logo, Shop Details */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000000', paddingBottom: 10, marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <EagleLogo size={40} />
                <div>
                  <h1 style={{ fontSize: '20px', fontWeight: 900, color: '#000000', margin: 0, lineHeight: 1.1 }}>
                    EAGLE SILVER (EAG)
                  </h1>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#000000', marginTop: 2, textTransform: 'uppercase' }}>
                    Wholesale Jewellery • சிவகாசி
                  </div>
                  <div style={{ fontSize: '9.5px', color: '#333333', marginTop: 2 }}>
                    8 - வடக்கு ரத வீதி, டவுன் போலீஸ் ஸ்டேஷன் ரோடு, சிவகாசி. | Mob: +91 81480 03454, 73391 60876
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '15px', fontWeight: 900, letterSpacing: '0.5px', border: '1.5px solid #000000', padding: '3px 8px', display: 'inline-block' }}>
                  விற்பனை அறிக்கை (SALES REGISTER)
                </div>
                <div style={{ fontSize: '10px', fontWeight: 700, marginTop: 4 }}>
                  அறிக்கை காலம்: <strong>{formattedStart} - {formattedEnd}</strong>
                </div>
                <div style={{ fontSize: '9px', color: '#555555' }}>
                  எடுக்கப்பட்ட தேதி: {new Date().toLocaleDateString('en-GB')} {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>

            {/* Summary KPI Grid for Shop Records / Xerox */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, border: '1px solid #000000', padding: '8px', marginBottom: 12, background: '#F8FAFC', textAlign: 'center' }}>
              <div>
                <span style={{ fontSize: '9.5px', color: '#555', display: 'block', textTransform: 'uppercase' }}>மொத்த பில்கள்</span>
                <strong style={{ fontSize: '14px' }}>{totalBills}</strong>
              </div>
              <div>
                <span style={{ fontSize: '9.5px', color: '#555', display: 'block', textTransform: 'uppercase' }}>மொத்த உருப்படி</span>
                <strong style={{ fontSize: '14px' }}>{totalQty} pcs</strong>
              </div>
              <div>
                <span style={{ fontSize: '9.5px', color: '#555', display: 'block', textTransform: 'uppercase' }}>மொத்த எடை (G.Wt)</span>
                <strong style={{ fontSize: '14px' }}>{totalGwt.toFixed(3)}g</strong>
              </div>
              <div>
                <span style={{ fontSize: '9.5px', color: '#555', display: 'block', textTransform: 'uppercase' }}>நிகர எடை (Nett)</span>
                <strong style={{ fontSize: '14px' }}>{totalNett.toFixed(3)}g</strong>
              </div>
              <div>
                <span style={{ fontSize: '9.5px', color: '#555', display: 'block', textTransform: 'uppercase' }}>மொத்தக் கூலி (M.C)</span>
                <strong style={{ fontSize: '14px' }}>₹{totalMc.toLocaleString('en-IN')}</strong>
              </div>
              <div>
                <span style={{ fontSize: '9.5px', color: '#555', display: 'block', textTransform: 'uppercase' }}>பில் தொகை</span>
                <strong style={{ fontSize: '14px' }}>₹{totalAmount.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            {/* Itemized Sales Register Table */}
            <table style={{ width: '100%', marginBottom: 12 }}>
              <thead>
                <tr>
                  <th style={{ width: '25px' }}>#</th>
                  <th style={{ width: '75px' }}>பில் எண்</th>
                  <th style={{ width: '70px' }}>தேதி</th>
                  <th className="text-left" style={{ width: '110px' }}>வாடிக்கையாளர்</th>
                  <th className="text-left">பொருள் விவரம் (Variant)</th>
                  <th style={{ width: '35px' }}>அளவு</th>
                  <th className="text-right" style={{ width: '70px' }}>G.Wt (g)</th>
                  <th className="text-right" style={{ width: '70px' }}>Nett (g)</th>
                  <th className="text-right" style={{ width: '65px' }}>Pure (g)</th>
                  <th className="text-right" style={{ width: '60px' }}>கூலி (₹)</th>
                  <th className="text-right" style={{ width: '70px' }}>தொகை (₹)</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((item, idx) => (
                  <tr key={item.id || idx}>
                    <td className="text-center">{idx + 1}</td>
                    <td className="text-center fw-bold">{item.billId || item.billNo || '-'}</td>
                    <td className="text-center">{new Date(item.date).toLocaleDateString('en-GB')}</td>
                    <td className="text-left fw-bold">{item.customerName || 'வாடிக்கையாளர்'}</td>
                    <td className="text-left">
                      <strong>{item.variant}</strong>
                      {item.category && <span style={{ fontSize: '9px', color: '#555', marginLeft: 4 }}>({item.category})</span>}
                    </td>
                    <td className="text-center">{item.quantity || 1}</td>
                    <td className="text-right">{parseFloat(item.gWt || item.weight || 0).toFixed(3)}</td>
                    <td className="text-right">{parseFloat(item.nettWt || item.weight || 0).toFixed(3)}</td>
                    <td className="text-right">{parseFloat(item.pureWt || 0).toFixed(3)}</td>
                    <td className="text-right">{item.mc ? `₹${item.mc}` : '-'}</td>
                    <td className="text-right fw-bold">₹{(item.total || item.totalAmount || item.mc || 0).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
                {sales.length === 0 && (
                  <tr>
                    <td colSpan="11" style={{ textAlign: 'center', padding: '20px' }}>
                      தேர்ந்தெடுக்கப்பட்ட காலத்தில் விற்பனைப் பதிவுகள் எதுவும் இல்லை
                    </td>
                  </tr>
                )}
                {/* Total Row */}
                <tr style={{ background: '#F8FAFC', fontWeight: 'bold' }}>
                  <td colSpan="5" className="text-left">மொத்தக் கூட்டுத்தொகை (Grand Totals):</td>
                  <td className="text-center">{totalQty}</td>
                  <td className="text-right">{totalGwt.toFixed(3)}g</td>
                  <td className="text-right">{totalNett.toFixed(3)}g</td>
                  <td className="text-right">{totalPure.toFixed(3)}g</td>
                  <td className="text-right">₹{totalMc.toLocaleString('en-IN')}</td>
                  <td className="text-right" style={{ fontSize: '11px' }}>₹{totalAmount.toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>

            {/* Sign-off & Verification Footer */}
            <div style={{ marginTop: 24, paddingTop: 10, borderTop: '1px solid #000000', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: '10px' }}>
              <div>
                <div>* அலுவலகப் பதிவு மற்றும் ஜெராக்ஸ் ஆவணத்திற்காக சரிபார்க்கப்பட்டது.</div>
                <div style={{ marginTop: 2 }}>சரிபார்த்தவர் கையொப்பம்: ___________________________</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 'bold' }}>For EAGLE SILVERS (EAG)</div>
                <div style={{ marginTop: 18 }}>அங்கீகரிக்கப்பட்ட கையொப்பம்</div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  )
}

export default SalesReportModal
