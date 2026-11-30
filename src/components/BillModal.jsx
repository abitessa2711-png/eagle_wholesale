import React, { useState } from 'react'
import { Printer, X } from 'lucide-react'
import EagleLogo from './EagleLogo'

const BillModal = ({ bill, onClose }) => {
  if (!bill) return null

  const items = bill.items || []
  const kachaItems = bill.kachaItems || []
  const settlement = bill.settlement || {}

  const [silverRate, setSilverRate] = useState(bill.silverRate || settlement.silverRate || '')

  // Calculate live totals in case silver rate is edited on the preview screen
  const totalSaleQty   = items.reduce((s, i) => s + (i.quantity || 1), 0)
  const totalSaleGwt   = items.reduce((s, i) => s + (i.gWt || i.totalWeight || 0), 0)
  const totalSaleTcwt  = items.reduce((s, i) => s + (i.tcWt || 0), 0)
  const totalSaleNett  = items.reduce((s, i) => s + (i.nettWt || 0), 0)
  const totalSalePure  = items.reduce((s, i) => s + (i.pureWt || 0), 0)
  const totalSaleMc    = items.reduce((s, i) => s + (i.mc || 0), 0)

  const totalKachaGwt  = kachaItems.reduce((s, k) => s + (k.gWt || 0), 0)
  const totalKachaTcwt = kachaItems.reduce((s, k) => s + (k.tcWt || 0), 0)
  const totalKachaNett = kachaItems.reduce((s, k) => s + (k.nettWt || 0), 0)
  const totalKachaPure = kachaItems.reduce((s, k) => s + (k.pureWt || 0), 0)

  const prevPureBal    = parseFloat(settlement.prevPureBal || 0)
  const prevCashBal    = parseFloat(settlement.prevCashBal || 0)

  const totalInwardPure = parseFloat((prevPureBal + totalKachaPure).toFixed(3))
  const netPureBalance  = parseFloat((totalInwardPure - totalSalePure).toFixed(3))
  const netCashBalance  = Math.round(prevCashBal - totalSaleMc)
  const parsedRate      = parseFloat(silverRate) || 0

  let netSettlementAmount = 0
  let isCustomerPaying = netPureBalance <= 0

  if (netPureBalance < 0) {
    isCustomerPaying = true
    netSettlementAmount = Math.round((Math.abs(netPureBalance) * parsedRate) + Math.abs(netCashBalance))
  } else {
    isCustomerPaying = false
    const metalRefund = netPureBalance * parsedRate
    netSettlementAmount = Math.max(0, Math.round(metalRefund + netCashBalance))
  }

  const handlePrint = () => {
    const printElement = document.getElementById('printable-estimate-bill')
    if (!printElement) return

    let iframe = document.getElementById('estimate-bill-iframe')
    if (!iframe) {
      iframe = document.createElement('iframe')
      iframe.id = 'estimate-bill-iframe'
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
          <title>Eagle Silvers Estimate - ${bill.billId || 'ESW'}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 6mm;
            }
            body {
              margin: 0;
              padding: 0;
              background: #FFFFFF !important;
              font-family: 'Courier New', Courier, monospace, -apple-system, sans-serif;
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
              font-size: 11px;
            }
            th, td {
              border: 1px solid #333333;
              padding: 4px 5px;
            }
            th {
              background: #F1F5F9;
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
      <div className="modal-content" style={{ width: '100%', maxWidth: '920px', background: '#FFFFFF', maxHeight: '96vh', overflowY: 'auto', borderRadius: 14, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
        
        {/* Header Action Bar */}
        <div style={{ padding: '12px 18px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC' }}>
          <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0F172A', margin: 0 }}>
            எஸ்டிமேட் பில் பார்வை (ESTIMATE Bill Preview)
          </h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginRight: 8 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>வெள்ளி விலை ₹/g:</label>
              <input
                type="number"
                step="0.01"
                placeholder="₹/g"
                value={silverRate}
                onChange={e => setSilverRate(e.target.value)}
                style={{ width: '75px', height: '30px', padding: '2px 6px', fontSize: '12px', fontWeight: 700, border: '1px solid #94A3B8', borderRadius: 4 }}
              />
            </div>
            <button className="btn btn-gold" onClick={handlePrint} style={{ height: '34px', padding: '0 14px', fontSize: '13px' }}>
              <Printer size={15} /> அச்சிடுக (Print)
            </button>
            <button className="btn btn-ghost" onClick={onClose} style={{ height: '34px', padding: '0 8px' }}>
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Printable Document Container — Pure White Clean Styling */}
        <div style={{ padding: '16px', background: '#FFFFFF' }}>
          <div id="printable-estimate-bill" style={{ width: '100%', background: '#FFFFFF', color: '#000000', padding: '12px', border: '1.5px solid #000000', boxSizing: 'border-box' }}>
            
            {/* Header: Logo, Shop Details & Estimate Title */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #000000', paddingBottom: 10, marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <EagleLogo size={42} />
                <div>
                  <h1 style={{ fontSize: '22px', fontWeight: 900, color: '#000000', margin: 0, lineHeight: 1.1, letterSpacing: '0.5px' }}>
                    EAGLE SILVER (EAG)
                  </h1>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#333333', marginTop: 2, textTransform: 'uppercase' }}>
                    Wholesale Jewellery • சிவகாசி
                  </div>
                  <div style={{ fontSize: '10px', color: '#444444', marginTop: 2 }}>
                    8 - வடக்கு ரத வீதி, டவுன் போலீஸ் ஸ்டேஷன் ரோடு, சிவகாசி.
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '18px', fontWeight: 900, letterSpacing: '1px', border: '1.5px solid #000000', padding: '2px 10px', display: 'inline-block' }}>
                  ESTIMATE
                </div>
                <div style={{ fontSize: '10px', fontWeight: 700, marginTop: 4 }}>
                  Mob: +91 81480 03454, 73391 60876
                </div>
              </div>
            </div>

            {/* Bill Info & Customer Details */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', fontWeight: 700, borderBottom: '1px solid #000000', paddingBottom: 6, marginBottom: 10 }}>
              <div>
                வாடிக்கையாளர் (Customer): <span style={{ textDecoration: 'underline' }}>{bill.customerName || 'வாடிக்கையாளர்'}</span>
                {bill.mobile && <span style={{ marginLeft: 8 }}>({bill.mobile})</span>}
              </div>
              <div>
                Bill No: <strong>{bill.billId || 'ESW-100'}</strong> &nbsp;|&nbsp; 
                தேதி: {new Date(bill.date || Date.now()).toLocaleDateString('en-GB')}
              </div>
            </div>

            {/* ── SECTION 1: KACHA (OLD SILVER) DETAILS (If Present) ───────── */}
            {kachaItems.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: '11.5px', fontWeight: 900, textTransform: 'uppercase', marginBottom: 4, letterSpacing: '0.5px' }}>
                  [1] கச்சா / பழைய நகை வரவு (KACHA Valuation):
                </div>
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: '25px' }}>Sl</th>
                      <th className="text-left">Item</th>
                      <th className="text-right">G.Wt (g)</th>
                      <th className="text-center">C-No</th>
                      <th className="text-right">C-Wt (g)</th>
                      <th className="text-right">TC-Wt (g)</th>
                      <th className="text-right">Nett Wt (g)</th>
                      <th className="text-center">% Touch</th>
                      <th className="text-right">Pure Wt (g)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {kachaItems.map((k, idx) => (
                      <tr key={idx}>
                        <td className="text-center">{idx + 1}</td>
                        <td className="text-left fw-bold">{k.itemName || 'KACHA'}</td>
                        <td className="text-right">{parseFloat(k.gWt || 0).toFixed(3)}</td>
                        <td className="text-center">{k.cNo || 0}</td>
                        <td className="text-right">{parseFloat(k.cWt || 0).toFixed(3)}</td>
                        <td className="text-right">{parseFloat(k.tcWt || 0).toFixed(3)}</td>
                        <td className="text-right fw-bold">{parseFloat(k.nettWt || 0).toFixed(3)}</td>
                        <td className="text-center">{parseFloat(k.touch || 0).toFixed(2)}</td>
                        <td className="text-right fw-bold">{parseFloat(k.pureWt || 0).toFixed(3)}</td>
                      </tr>
                    ))}
                    {/* Kacha Subtotal Row */}
                    <tr style={{ background: '#F8FAFC', fontWeight: 'bold' }}>
                      <td colSpan="2" className="text-left">மொத்த கச்சா (Kacha Total):</td>
                      <td className="text-right">{totalKachaGwt.toFixed(3)}</td>
                      <td className="text-center">-</td>
                      <td className="text-right">-</td>
                      <td className="text-right">{totalKachaTcwt.toFixed(3)}</td>
                      <td className="text-right">{totalKachaNett.toFixed(3)}</td>
                      <td className="text-center">-</td>
                      <td className="text-right" style={{ fontSize: '12px' }}>{totalKachaPure.toFixed(3)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* ── SECTION 2: NEW ITEMS PURCHASED ─────────────────────────── */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: '11.5px', fontWeight: 900, textTransform: 'uppercase', marginBottom: 4, letterSpacing: '0.5px' }}>
                [2] விற்பனைப் பொருட்கள் (Items Purchased):
              </div>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: '25px' }}>Sl</th>
                    <th className="text-left">Item Name</th>
                    <th className="text-center" style={{ width: '30px' }}>Pc</th>
                    <th className="text-right">G.Wt (g)</th>
                    <th className="text-center">C-No</th>
                    <th className="text-right">C-Wt (g)</th>
                    <th className="text-right">TC-Wt (g)</th>
                    <th className="text-right">Nett Wt (g)</th>
                    <th className="text-center">% Touch</th>
                    <th className="text-right">Pure Wt (g)</th>
                    <th className="text-right">M.C (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((i, idx) => (
                    <tr key={idx}>
                      <td className="text-center">{idx + 1}</td>
                      <td className="text-left fw-bold">
                        {i.itemName || i.variant}
                      </td>
                      <td className="text-center">{i.quantity || 1}</td>
                      <td className="text-right">{parseFloat(i.gWt || i.totalWeight || 0).toFixed(3)}</td>
                      <td className="text-center">{i.cNo || 0}</td>
                      <td className="text-right">{parseFloat(i.cWt || 0).toFixed(3)}</td>
                      <td className="text-right">{parseFloat(i.tcWt || 0).toFixed(3)}</td>
                      <td className="text-right fw-bold">{parseFloat(i.nettWt || 0).toFixed(3)}</td>
                      <td className="text-center">{parseFloat(i.touch || 0).toFixed(2)}</td>
                      <td className="text-right fw-bold">{parseFloat(i.pureWt || 0).toFixed(3)}</td>
                      <td className="text-right fw-bold">{i.mc || 0}</td>
                    </tr>
                  ))}
                  {/* Sale Subtotal Row */}
                  <tr style={{ background: '#F8FAFC', fontWeight: 'bold' }}>
                    <td colSpan="3" className="text-left">மொத்த விற்பனை (Sale Total):</td>
                    <td className="text-right">{totalSaleGwt.toFixed(3)}</td>
                    <td className="text-center">-</td>
                    <td className="text-right">-</td>
                    <td className="text-right">{totalSaleTcwt.toFixed(3)}</td>
                    <td className="text-right">{totalSaleNett.toFixed(3)}</td>
                    <td className="text-center">-</td>
                    <td className="text-right" style={{ fontSize: '12px' }}>{totalSalePure.toFixed(3)}</td>
                    <td className="text-right" style={{ fontSize: '12px' }}>₹{totalSaleMc}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* ── SECTION 3: SUMMARY & SETTLEMENT BALANCE ─────────────────── */}
            <div style={{ borderTop: '2px dashed #000000', paddingTop: 8, fontSize: '11px', lineHeight: 1.5 }}>
              {/* Slip Style Balance Line */}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'Courier New, monospace', fontWeight: 'bold', fontSize: '11.5px', borderBottom: '1px solid #000000', paddingBottom: 4, marginBottom: 6 }}>
                <span>
                  Pure: {totalSalePure.toFixed(3)} - Sold: 0.000 Met Bal: {totalSalePure.toFixed(3)}
                </span>
                <span>
                  Ref : {totalSaleGwt > 0 ? totalSaleGwt.toFixed(2) : totalKachaGwt.toFixed(2)} MT BAL SELF
                </span>
              </div>

              {/* Exact Eagle Silvers Wholesale Ledger Equation */}
              <div style={{ fontFamily: 'Courier New, monospace', fontSize: '11px', fontWeight: 'bold', background: '#F8FAFC', padding: '6px 8px', border: '1px solid #333333', marginBottom: 8 }}>
                <div>*. {totalInwardPure.toFixed(3)} - {totalSalePure.toFixed(3)} = {netPureBalance >= 0 ? `+${netPureBalance.toFixed(3)}` : netPureBalance.toFixed(3)} (Net Metal Bal)</div>
                <div>**. {prevCashBal} - {totalSaleMc} = {netCashBalance} (Net MC/Cash Bal)</div>
                <div>Rate Cut : {parsedRate > 0 ? parsedRate : '0'}</div>
              </div>

              {/* Financial Calculation Breakdown */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 12, alignItems: 'center' }}>
                <div>
                  <div>• புதிய பியூர் வெள்ளி: <strong>{totalSalePure.toFixed(3)}g</strong></div>
                  {totalKachaPure > 0 && <div>• கழிக்கப்பட்ட கச்சா பியூர்: <strong>- {totalKachaPure.toFixed(3)}g</strong></div>}
                  {prevPureBal > 0 && <div>• முந்தைய பியூர் இருப்பு: <strong>+ {prevPureBal.toFixed(3)}g</strong></div>}
                  <div>• நிகர பியூர் வெள்ளி இருப்பு: <strong>{netPureBalance.toFixed(3)}g Pure</strong></div>
                  <div>• கூலி (M.C): <strong>₹{totalSaleMc.toLocaleString('en-IN')}</strong></div>
                  {parsedRate > 0 && (
                    <div>• வெள்ளி விலை: <strong>₹{parsedRate}/g</strong></div>
                  )}
                </div>

                {/* Final Net Amount Highlight Box */}
                <div style={{ border: '2px solid #000000', padding: '8px 12px', textAlign: 'center', background: '#FFFFFF' }}>
                  <div style={{ fontSize: '10.5px', fontWeight: 800, textTransform: 'uppercase' }}>
                    {isCustomerPaying ? 'வாடிக்கையாளர் தரவேண்டியது (Net To Pay)' : 'கடை தரவேண்டியது (Shop Refund)'}
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 900, margin: '2px 0' }}>
                    ₹{netSettlementAmount.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '9.5px', fontWeight: 700 }}>
                    {netPureBalance < 0 
                      ? `${Math.abs(netPureBalance).toFixed(3)}g Pure + M.C` 
                      : `Surplus: +${netPureBalance.toFixed(3)}g Pure`}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Disclaimer */}
            <div style={{ marginTop: 12, paddingTop: 6, borderTop: '1px solid #000000', display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#333' }}>
              <div>* கணக்கீட்டுச் சரிபார்ப்புக்கான எஸ்டிமேட் மட்டுமே (For Estimate / Valuation Purpose Only).</div>
              <div style={{ fontWeight: 'bold' }}>For EAGLE SILVERS</div>
            </div>

          </div>
        </div>

      </div>
    </div>
  )
}

export default BillModal
