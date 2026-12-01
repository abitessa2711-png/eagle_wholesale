import React, { useState } from 'react'
import { Printer, X, MessageCircle, Eye, CheckCircle2, Download } from 'lucide-react'
import html2canvas from 'html2canvas'
import EagleLogo from './EagleLogo'

const BillModal = ({ bill, onClose, isPreviewOnly = false, onConfirmSale = null, confirmLoading = false }) => {
  const settlement = bill?.settlement || {}

  const [silverRate, setSilverRate] = useState(bill?.silverRate ?? settlement.silverRate ?? '')
  const [goldRate, setGoldRate] = useState(bill?.goldRate ?? settlement.goldRate ?? '')
  const [whatsappPhone, setWhatsappPhone] = useState(bill?.mobile || '')
  const [sharingImage, setSharingImage] = useState(false)
  const [shareInfo, setShareInfo] = useState(null) // { message, waUrl }

  if (!bill) return null

  const items = bill.items || []
  const kachaItems = bill.kachaItems || []

  // Calculate live totals in case rates are edited on the preview screen
  const totalSaleGwt   = items.reduce((s, i) => s + parseFloat(i.gWt || i.totalWeight || i.weight || 0), 0)
  const totalSaleTcwt  = items.reduce((s, i) => s + parseFloat(i.tcWt || 0), 0)
  const totalSaleNett  = items.reduce((s, i) => s + parseFloat(i.nettWt ?? i.weight ?? 0), 0)
  const totalSalePure  = items.reduce((s, i) => s + parseFloat(i.pureWt || 0), 0)
  const totalSaleMc    = items.reduce((s, i) => s + parseFloat(i.mc ?? i.total ?? i.totalAmount ?? 0), 0)

  const totalKachaGwt  = kachaItems.reduce((s, k) => s + parseFloat(k.gWt || 0), 0)
  const totalKachaTcwt = kachaItems.reduce((s, k) => s + parseFloat(k.tcWt || 0), 0)
  const totalKachaNett = kachaItems.reduce((s, k) => s + parseFloat(k.nettWt || 0), 0)
  const totalKachaPure = kachaItems.reduce((s, k) => s + parseFloat(k.pureWt || 0), 0)

  const prevPureBal    = parseFloat(settlement.prevPureBal || 0)
  const prevCashBal    = parseFloat(settlement.prevCashBal || 0)

  const totalInwardPure = parseFloat((prevPureBal + totalKachaPure).toFixed(3))
  const netPureBalance  = parseFloat((totalInwardPure - totalSalePure).toFixed(3))
  const netCashBalance  = Math.round(prevCashBal - totalSaleMc)
  const parsedSilverRate = parseFloat(silverRate) || 0
  const parsedGoldRate   = parseFloat(goldRate) || 0

  let netSettlementAmount = 0
  let isCustomerPaying = netPureBalance <= 0

  if (netPureBalance < 0) {
    isCustomerPaying = true
    netSettlementAmount = Math.round((Math.abs(netPureBalance) * parsedSilverRate) + Math.abs(netCashBalance))
  } else {
    isCustomerPaying = false
    const metalRefund = netPureBalance * parsedSilverRate
    netSettlementAmount = Math.max(0, Math.round(metalRefund + netCashBalance))
  }

  const formattedDate = new Date(bill.date || Date.now()).toLocaleDateString('en-GB')
  const displayCustomer = bill.customerName || 'Walk-in'
  const displayBillNo = bill.billId || (isPreviewOnly ? 'PREVIEW' : 'ESW-100')

  const getWhatsAppUrl = () => {
    const digits = String(whatsappPhone || '').replace(/\D/g, '')
    let waNumber = ''
    if (digits.length === 10) {
      waNumber = `91${digits}`
    } else if (digits.length > 10) {
      waNumber = digits
    }
    return waNumber ? `https://wa.me/${waNumber}` : 'https://wa.me/'
  }

  const captureBillBlob = async () => {
    const printElement = document.getElementById('printable-estimate-bill')
    if (!printElement) throw new Error('Bill element not found')

    const canvas = await html2canvas(printElement, {
      scale: 2,
      backgroundColor: '#FFFFFF',
      useCORS: true,
      logging: false,
      windowWidth: 860,
      onclone: (clonedDoc) => {
        const clonedBill = clonedDoc.getElementById('printable-estimate-bill')
        if (clonedBill) {
          clonedBill.style.width = '780px'
          clonedBill.style.maxWidth = '780px'
          clonedBill.style.padding = '18px'
        }
        clonedDoc.querySelectorAll('.bill-table-scroll').forEach(el => {
          el.style.overflow = 'visible'
        })
      }
    })

    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => {
        if (blob) resolve(blob)
        else reject(new Error('Failed to generate bill image'))
      }, 'image/png')
    })
  }

  const triggerDownload = (blob, fileName) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  const handleDownloadImage = async () => {
    if (sharingImage) return
    setSharingImage(true)
    setShareInfo(null)
    try {
      const blob = await captureBillBlob()
      const fileName = `${displayBillNo}_Eagle_Silvers.png`
      triggerDownload(blob, fileName)
      setShareInfo({ message: `✅ பில் படம் (${fileName}) பதிவிறக்கம் ஆகிவிட்டது!`, waUrl: null })
    } catch (err) {
      setShareInfo({ message: `⚠️ படம் உருவாக்குவதில் பிழை: ${err.message}`, waUrl: null })
    } finally {
      setSharingImage(false)
    }
  }

  const handleWhatsAppShare = async () => {
    if (sharingImage) return
    setSharingImage(true)
    setShareInfo(null)

    const fileName = `${displayBillNo}_Eagle_Silvers.png`
    const waUrl = getWhatsAppUrl()

    try {
      const blob = await captureBillBlob()
      const file = new File([blob], fileName, { type: 'image/png' })
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '')

      // On mobile devices, native Web Share sends the actual PNG bill image straight to WhatsApp
      if (isMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `Eagle Silvers Estimate - ${displayBillNo}`
          })
          return
        } catch (shareErr) {
          if (shareErr?.name === 'AbortError') return
        }
      }

      // On desktop/fallback: copy PNG image to clipboard + download PNG + open WhatsApp (no bare text)
      let copiedToClipboard = false
      if (navigator.clipboard && window.ClipboardItem) {
        try {
          await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })])
          copiedToClipboard = true
        } catch {
          copiedToClipboard = false
        }
      }

      triggerDownload(blob, fileName)
      window.open(waUrl, '_blank', 'noopener,noreferrer')

      setShareInfo({
        message: copiedToClipboard
          ? '✅ பில் படம் (Image) Copy & Download ஆகிவிட்டது! WhatsApp-ல் Ctrl+V (Paste) செய்து Send அழுத்தவும்.'
          : `✅ பில் படம் (${fileName}) Download ஆகிவிட்டது! WhatsApp-ல் Attach செய்து அனுப்பவும்.`,
        waUrl
      })
    } catch (err) {
      setShareInfo({ message: `⚠️ பில் படம் உருவாக்குவதில் பிழை: ${err.message}`, waUrl: null })
    } finally {
      setSharingImage(false)
    }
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
          <title>Eagle Silvers Estimate - ${displayBillNo}</title>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@700;800;900&family=Plus+Jakarta+Sans:wght@700;800&display=swap" />
          <style>
            @page {
              size: A4 portrait;
              margin: 6mm;
            }
            body {
              margin: 0;
              padding: 0;
              background: #FFFFFF !important;
              font-family: 'Plus Jakarta Sans', 'Noto Sans Tamil', 'Nirmala UI', 'Segoe UI', Arial, sans-serif;
              color: #000000 !important;
              font-weight: 800;
              -webkit-text-stroke: 0.18px currentColor;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            * {
              box-sizing: border-box;
            }
            .bill-table-scroll {
              overflow: visible !important;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              font-size: 13.5px;
              color: #000000;
              font-weight: 800;
              background: transparent !important;
            }
            th, td {
              border: 1.5px solid #000000;
              padding: 5px 6px;
              color: #000000;
              font-weight: 800;
              background: transparent;
            }
            thead tr, th {
              background: #065F46 !important;
              background-color: #065F46 !important;
              color: #FFFFFF !important;
              font-weight: 900;
              text-align: center;
              font-size: 13px;
              -webkit-text-stroke: 0 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .text-left { text-align: left; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .fw-bold { font-weight: 900; }
          </style>
        </head>
        <body>
          ${printElement.innerHTML}
        </body>
      </html>
    `)
    doc.close()

    const triggerPrint = () => {
      iframe.contentWindow.focus()
      iframe.contentWindow.print()
    }

    const fontsReady = doc.fonts?.ready
    if (fontsReady) {
      Promise.race([fontsReady, new Promise(r => setTimeout(r, 600))]).then(() => {
        setTimeout(triggerPrint, 120)
      })
    } else {
      setTimeout(triggerPrint, 350)
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()} style={{ padding: '8px', zIndex: 99999 }}>
      <div className="modal-content" style={{ width: '100%', maxWidth: '940px', background: '#FFFFFF', maxHeight: '96vh', overflowY: 'auto', borderRadius: 14, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>

        {/* Preview Banner (only when previewing before saving) */}
        {isPreviewOnly && (
          <div style={{
            padding: '8px 16px',
            background: '#FEF3C7',
            borderBottom: '1px solid #F59E0B',
            color: '#92400E',
            fontSize: '12.5px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8
          }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Eye size={15} /> பில் முன்னோட்டம் (Bill Preview) — இது இன்னும் சேமிக்கப்படவில்லை
            </span>
            {onConfirmSale && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={confirmLoading}
                onClick={() => onConfirmSale({ goldRate, silverRate })}
                style={{ height: '30px', padding: '0 12px', fontSize: '12px', fontWeight: 700 }}
              >
                <CheckCircle2 size={14} /> {confirmLoading ? 'சேமிக்கிறது...' : 'உறுதி செய்து பில் சேமி (Confirm & Save)'}
              </button>
            )}
          </div>
        )}

        {/* Header Action Bar */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, background: '#F8FAFC' }}>
          <h3 style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A', margin: 0 }}>
            {isPreviewOnly ? 'எஸ்டிமேட் பில் முன்னோட்டம் (Bill Preview)' : 'எஸ்டிமேட் பில் பார்வை (ESTIMATE Bill)'}
          </h3>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#92400E', marginBottom: 0, whiteSpace: 'nowrap' }}>தங்கம் ₹/g:</label>
              <input
                type="number"
                step="0.01"
                placeholder="Gold"
                value={goldRate}
                onChange={e => setGoldRate(e.target.value)}
                style={{ width: '78px', height: '32px', padding: '2px 6px', fontSize: '12.5px', fontWeight: 700, border: '1px solid #94A3B8', borderRadius: 4 }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 0, whiteSpace: 'nowrap' }}>வெள்ளி ₹/g:</label>
              <input
                type="number"
                step="0.01"
                placeholder="Silver"
                value={silverRate}
                onChange={e => setSilverRate(e.target.value)}
                style={{ width: '78px', height: '32px', padding: '2px 6px', fontSize: '12.5px', fontWeight: 700, border: '1px solid #94A3B8', borderRadius: 4 }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#15803D', marginBottom: 0, whiteSpace: 'nowrap' }}>WA எண்:</label>
              <input
                type="tel"
                placeholder="Mobile No"
                value={whatsappPhone}
                onChange={e => setWhatsappPhone(e.target.value)}
                style={{ width: '108px', height: '32px', padding: '2px 6px', fontSize: '12.5px', fontWeight: 700, border: '1px solid #86EFAC', borderRadius: 4 }}
              />
            </div>

            <button
              type="button"
              className="btn"
              disabled={sharingImage}
              onClick={handleWhatsAppShare}
              title="பில் படத்தை WhatsApp-ல் அனுப்பு (Send Bill Image)"
              style={{ height: '34px', padding: '0 12px', fontSize: '13px', background: '#16A34A', color: '#FFFFFF', fontWeight: 700 }}
            >
              <MessageCircle size={15} /> {sharingImage ? 'படம் தயார்...' : 'WhatsApp (Image)'}
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              disabled={sharingImage}
              onClick={handleDownloadImage}
              title="பில் படத்தை பதிவிறக்கு (Download Bill Image)"
              style={{ height: '34px', padding: '0 10px', fontSize: '12.5px', fontWeight: 700 }}
            >
              <Download size={14} /> படம்
            </button>

            <button
              type="button"
              className="btn btn-gold"
              onClick={handlePrint}
              style={{ height: '34px', padding: '0 14px', fontSize: '13px' }}
            >
              <Printer size={15} /> அச்சிடுக (Print)
            </button>

            <button type="button" className="btn btn-ghost" onClick={onClose} style={{ height: '34px', padding: '0 8px' }}>
              <X size={16} />
            </button>
          </div>
        </div>

        {shareInfo && (
          <div style={{
            padding: '8px 16px',
            background: '#F0FDF4',
            borderBottom: '1px solid #86EFAC',
            color: '#166534',
            fontSize: '12.5px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8
          }}>
            <span>{shareInfo.message}</span>
            {shareInfo.waUrl && (
              <a
                href={shareInfo.waUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#15803D', textDecoration: 'underline', fontWeight: 800 }}
              >
                WhatsApp திறக்க →
              </a>
            )}
          </div>
        )}

        {/* Printable Document Container — High-Contrast Extra-Dark Print Bill */}
        <div style={{ padding: '14px', background: '#FFFFFF' }}>
          <div
            id="printable-estimate-bill"
            style={{
              position: 'relative',
              overflow: 'hidden',
              width: '100%',
              background: '#FFFFFF',
              color: '#000000',
              padding: '14px',
              border: '2.5px solid #000000',
              boxSizing: 'border-box',
              fontWeight: 800
            }}
          >
            {/* Subtle Blended Eagle Logo Watermark Shade in Bill Background */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
                zIndex: 0
              }}
            >
              <div style={{ position: 'relative', width: '340px', height: '340px', maxWidth: '72%', maxHeight: '72%' }}>
                <img
                  src="/logo.jpg"
                  alt=""
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center 35%',
                    borderRadius: '50%',
                    opacity: 0.11,
                    filter: 'grayscale(100%) contrast(1.15)',
                    display: 'block'
                  }}
                />
                {/* Soft radial fade so the eagle shade blends seamlessly into the white bill */}
                <div
                  style={{
                    position: 'absolute',
                    inset: -2,
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(255,255,255,0) 42%, rgba(255,255,255,0.72) 68%, rgba(255,255,255,1) 95%)'
                  }}
                />
              </div>
            </div>

            {/* Foreground Bill Content */}
            <div style={{ position: 'relative', zIndex: 1 }}>

            {/* Header: Logo, Distinctly Colored Shop Name & Estimate Title */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, borderBottom: '2.5px solid #000000', paddingBottom: 10, marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <EagleLogo size={46} />
                <div>
                  <h1 style={{ fontSize: '24px', fontWeight: 900, color: '#6B0F14', margin: 0, lineHeight: 1.15, letterSpacing: '0.5px' }}>
                    ஈகிள் சில்வர்ஸ் • EAGLE SILVERS
                  </h1>
                  <div style={{ fontSize: '12.5px', fontWeight: 900, color: '#0A1E36', marginTop: 2, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    Wholesale Jewellery • சிவகாசி (EAG)
                  </div>
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#000000', marginTop: 2 }}>
                    8 - வடக்கு ரத வீதி, டவுன் போலீஸ் ஸ்டேஷன் ரோடு, சிவகாசி.
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '19px', fontWeight: 900, letterSpacing: '1px', border: '2.5px solid #0A1E36', color: '#0A1E36', padding: '3px 12px', display: 'inline-block' }}>
                  ESTIMATE
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 900, color: '#000000', marginTop: 5 }}>
                  Mob: +91 81480 03454, 73391 60876
                </div>
              </div>
            </div>

            {/* Bill Info & Customer Details */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: '14px', fontWeight: 900, color: '#000000', borderBottom: '2px solid #000000', paddingBottom: 7, marginBottom: 10 }}>
              <div>
                வாடிக்கையாளர் (Customer): <span style={{ textDecoration: 'underline', fontWeight: 900 }}>{displayCustomer}</span>
                {bill.mobile && <span style={{ marginLeft: 8, fontWeight: 900 }}>({bill.mobile})</span>}
              </div>
              <div>
                Bill No: <strong style={{ fontWeight: 900 }}>{displayBillNo}</strong> &nbsp;|&nbsp;
                தேதி: <strong style={{ fontWeight: 900 }}>{formattedDate}</strong>
              </div>
            </div>

            {/* Gold & Silver Rates Bar (Shown whenever Gold Rate or Silver Rate is entered) */}
            {(parsedGoldRate > 0 || parsedSilverRate > 0) && (
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 18,
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'rgba(248, 250, 252, 0.78)',
                border: '2px solid #000000',
                padding: '6px 10px',
                marginBottom: 10,
                fontSize: '13.5px',
                fontWeight: 900,
                color: '#000000'
              }}>
                <span>இன்றைய விலை விபரம் (Today&apos;s Metal Rates):</span>
                <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
                  {parsedGoldRate > 0 && (
                    <span>தங்கம் விலை (Gold Rate): <strong style={{ fontWeight: 900 }}>₹{parsedGoldRate.toLocaleString('en-IN')} / g</strong></span>
                  )}
                  {parsedSilverRate > 0 && (
                    <span>வெள்ளி விலை (Silver Rate): <strong style={{ fontWeight: 900 }}>₹{parsedSilverRate.toLocaleString('en-IN')} / g</strong></span>
                  )}
                </div>
              </div>
            )}

            {/* ── SECTION 1: KACHA (OLD SILVER) DETAILS (If Present) ───────── */}
            {kachaItems.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: '14px', fontWeight: 900, textTransform: 'uppercase', marginBottom: 5, letterSpacing: '0.4px', color: '#000000' }}>
                  [1] கச்சா / பழைய நகை வரவு (KACHA Valuation):
                </div>
                <div className="bill-table-scroll" style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', color: '#000000', fontWeight: 800, background: 'transparent' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#065F46', background: '#065F46' }}>
                        <th style={{ width: '28px', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>Sl</th>
                        <th style={{ textAlign: 'left', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>Item</th>
                        <th style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>G.Wt (g)</th>
                        <th style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>C-No</th>
                        <th style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>C-Wt (g)</th>
                        <th style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>TC-Wt (g)</th>
                        <th style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>Nett Wt (g)</th>
                        <th style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>% Touch</th>
                        <th style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>Pure Wt (g)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {kachaItems.map((k, idx) => (
                        <tr key={idx}>
                          <td style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{idx + 1}</td>
                          <td style={{ textAlign: 'left', fontWeight: 900, border: '1.5px solid #000000', padding: '5px', color: '#000000' }}>{k.itemName || 'KACHA'}</td>
                          <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{parseFloat(k.gWt || 0).toFixed(3)}</td>
                          <td style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{k.cNo || 0}</td>
                          <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{parseFloat(k.cWt || 0).toFixed(3)}</td>
                          <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{parseFloat(k.tcWt || 0).toFixed(3)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 900, border: '1.5px solid #000000', padding: '5px', color: '#000000' }}>{parseFloat(k.nettWt || 0).toFixed(3)}</td>
                          <td style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{parseFloat(k.touch || 0).toFixed(2)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 900, border: '1.5px solid #000000', padding: '5px', color: '#000000' }}>{parseFloat(k.pureWt || 0).toFixed(3)}</td>
                        </tr>
                      ))}
                      {/* Kacha Subtotal Row */}
                      <tr style={{ background: 'rgba(241, 245, 249, 0.72)', fontWeight: 900 }}>
                        <td colSpan="2" style={{ textAlign: 'left', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>மொத்த கச்சா (Kacha Total):</td>
                        <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>{totalKachaGwt.toFixed(3)}</td>
                        <td style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>-</td>
                        <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>-</td>
                        <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>{totalKachaTcwt.toFixed(3)}</td>
                        <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>{totalKachaNett.toFixed(3)}</td>
                        <td style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>-</td>
                        <td style={{ textAlign: 'right', fontSize: '14px', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>{totalKachaPure.toFixed(3)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ── SECTION 2: NEW ITEMS PURCHASED ─────────────────────────── */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: '14px', fontWeight: 900, textTransform: 'uppercase', marginBottom: 5, letterSpacing: '0.4px', color: '#000000' }}>
                [2] விற்பனைப் பொருட்கள் (Items Purchased):
              </div>
              <div className="bill-table-scroll" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', color: '#000000', fontWeight: 800, background: 'transparent' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#065F46', background: '#065F46' }}>
                      <th style={{ width: '28px', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>Sl</th>
                      <th style={{ textAlign: 'left', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>Item Name</th>
                      <th style={{ textAlign: 'center', width: '34px', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>Pc</th>
                      <th style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>G.Wt (g)</th>
                      <th style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>C-No</th>
                      <th style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>C-Wt (g)</th>
                      <th style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>TC-Wt (g)</th>
                      <th style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>Nett Wt (g)</th>
                      <th style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>% Touch</th>
                      <th style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>Pure Wt (g)</th>
                      <th style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '6px 5px', backgroundColor: '#065F46', background: '#065F46', color: '#FFFFFF', fontWeight: 900 }}>M.C (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((i, idx) => (
                      <tr key={idx}>
                        <td style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{idx + 1}</td>
                        <td style={{ textAlign: 'left', fontWeight: 900, border: '1.5px solid #000000', padding: '5px', color: '#000000' }}>
                          {i.itemName || i.variant}
                        </td>
                        <td style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{i.quantity || 1}</td>
                        <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{parseFloat(i.gWt || i.totalWeight || i.weight || 0).toFixed(3)}</td>
                        <td style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{i.cNo || 0}</td>
                        <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{parseFloat(i.cWt || 0).toFixed(3)}</td>
                        <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{parseFloat(i.tcWt || 0).toFixed(3)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 900, border: '1.5px solid #000000', padding: '5px', color: '#000000' }}>{parseFloat(i.nettWt ?? i.weight ?? 0).toFixed(3)}</td>
                        <td style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 800 }}>{parseFloat(i.touch || 0).toFixed(2)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 900, border: '1.5px solid #000000', padding: '5px', color: '#000000' }}>{parseFloat(i.pureWt || 0).toFixed(3)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 900, border: '1.5px solid #000000', padding: '5px', color: '#000000' }}>{i.mc ?? i.total ?? i.totalAmount ?? 0}</td>
                      </tr>
                    ))}
                    {/* Sale Subtotal Row */}
                    <tr style={{ background: 'rgba(241, 245, 249, 0.72)', fontWeight: 900 }}>
                      <td colSpan="3" style={{ textAlign: 'left', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>மொத்த விற்பனை (Sale Total):</td>
                      <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>{totalSaleGwt.toFixed(3)}</td>
                      <td style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>-</td>
                      <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>-</td>
                      <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>{totalSaleTcwt.toFixed(3)}</td>
                      <td style={{ textAlign: 'right', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>{totalSaleNett.toFixed(3)}</td>
                      <td style={{ textAlign: 'center', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>-</td>
                      <td style={{ textAlign: 'right', fontSize: '14px', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>{totalSalePure.toFixed(3)}</td>
                      <td style={{ textAlign: 'right', fontSize: '14px', border: '1.5px solid #000000', padding: '5px', color: '#000000', fontWeight: 900 }}>₹{totalSaleMc}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── SECTION 3: SUMMARY & SETTLEMENT BALANCE ─────────────────── */}
            <div style={{ borderTop: '2.5px dashed #000000', paddingTop: 10, fontSize: '13.5px', lineHeight: 1.55, color: '#000000', fontWeight: 800 }}>
              {/* Slip Style Balance Line */}
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontWeight: 900, fontSize: '13.5px', borderBottom: '2px solid #000000', paddingBottom: 5, marginBottom: 8, color: '#000000' }}>
                <span>
                  Pure: {totalSalePure.toFixed(3)} - Sold: 0.000 Met Bal: {totalSalePure.toFixed(3)}
                </span>
                <span>
                  Ref : {totalSaleGwt > 0 ? totalSaleGwt.toFixed(2) : totalKachaGwt.toFixed(2)} MT BAL SELF
                </span>
              </div>

              {/* Exact Eagle Silvers Wholesale Ledger Equation */}
              <div style={{ fontSize: '13.5px', fontWeight: 900, background: 'rgba(248, 250, 252, 0.78)', padding: '8px 10px', border: '2px solid #000000', marginBottom: 10, color: '#000000' }}>
                <div>*. {totalInwardPure.toFixed(3)} - {totalSalePure.toFixed(3)} = {netPureBalance >= 0 ? `+${netPureBalance.toFixed(3)}` : netPureBalance.toFixed(3)} (Net Metal Bal)</div>
                <div>**. {prevCashBal} - {totalSaleMc} = {netCashBalance} (Net MC/Cash Bal)</div>
                <div>
                  Silver Rate Cut : ₹{parsedSilverRate > 0 ? parsedSilverRate : '0'}/g
                  {parsedGoldRate > 0 ? `   |   Gold Rate : ₹${parsedGoldRate}/g` : ''}
                </div>
              </div>

              {/* Financial Calculation Breakdown */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, alignItems: 'center' }}>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#000000' }}>
                  <div>• புதிய பியூர் வெள்ளி: <strong style={{ fontWeight: 900 }}>{totalSalePure.toFixed(3)}g</strong></div>
                  {totalKachaPure > 0 && <div>• கழிக்கப்பட்ட கச்சா பியூர்: <strong style={{ fontWeight: 900 }}>- {totalKachaPure.toFixed(3)}g</strong></div>}
                  {prevPureBal > 0 && <div>• முந்தைய பியூர் இருப்பு: <strong style={{ fontWeight: 900 }}>+ {prevPureBal.toFixed(3)}g</strong></div>}
                  <div>• நிகர பியூர் வெள்ளி இருப்பு: <strong style={{ fontWeight: 900 }}>{netPureBalance.toFixed(3)}g Pure</strong></div>
                  <div>• கூலி (M.C): <strong style={{ fontWeight: 900 }}>₹{totalSaleMc.toLocaleString('en-IN')}</strong></div>
                  {parsedGoldRate > 0 && (
                    <div>• தங்கம் விலை (Gold Rate): <strong style={{ fontWeight: 900 }}>₹{parsedGoldRate.toLocaleString('en-IN')}/g</strong></div>
                  )}
                  {parsedSilverRate > 0 && (
                    <div>• வெள்ளி விலை (Silver Rate): <strong style={{ fontWeight: 900 }}>₹{parsedSilverRate.toLocaleString('en-IN')}/g</strong></div>
                  )}
                </div>

                {/* Final Net Amount Highlight Box */}
                <div style={{ border: '3px solid #000000', padding: '10px 14px', textAlign: 'center', background: 'rgba(255, 255, 255, 0.85)', color: '#000000' }}>
                  <div style={{ fontSize: '13px', fontWeight: 900, textTransform: 'uppercase', color: '#000000' }}>
                    {isCustomerPaying ? 'வாடிக்கையாளர் தரவேண்டியது (Net To Pay)' : 'கடை தரவேண்டியது (Shop Refund)'}
                  </div>
                  <div style={{ fontSize: '25px', fontWeight: 900, margin: '3px 0', color: '#000000' }}>
                    ₹{netSettlementAmount.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '12.5px', fontWeight: 900, color: '#000000' }}>
                    {netPureBalance < 0
                      ? `${Math.abs(netPureBalance).toFixed(3)}g Pure + M.C`
                      : `Surplus: +${netPureBalance.toFixed(3)}g Pure`}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Disclaimer */}
            <div style={{ marginTop: 12, paddingTop: 7, borderTop: '2px solid #000000', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: '11.5px', fontWeight: 800, color: '#000000' }}>
              <div>* கணக்கீட்டுச் சரிபார்ப்புக்கான எஸ்டிமேட் மட்டுமே (For Estimate / Valuation Purpose Only).</div>
              <div style={{ fontWeight: 900, color: '#6B0F14' }}>For EAGLE SILVERS</div>
            </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  )
}

export default BillModal
