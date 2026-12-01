import React, { useState, useEffect } from 'react'
import { ShoppingBag, Plus, Trash2, AlertTriangle, Printer, Search, RefreshCw, CheckCircle2, Eye } from 'lucide-react'
import BillModal from './BillModal'

const SellDashboard = ({ products = [], processSale }) => {
  // ── Customer, Rates & Previous Balances ─────────────────────────────────────
  const [customerName, setCustomerName] = useState('')
  const [mobile, setMobile]             = useState('')
  const [goldRate, setGoldRate]         = useState('')
  const [silverRate, setSilverRate]     = useState('')
  const [prevPureBal, setPrevPureBal]   = useState('0.000') // Opening pure metal balance (from previous slip)
  const [prevCashBal, setPrevCashBal]   = useState('0')     // Opening cash / M.C balance (from previous slip)
  
  // ── KACHA (Old Silver Inward) State ─────────────────────────────────────────
  const [kachaItems, setKachaItems]     = useState([])
  const [kachaForm, setKachaForm]       = useState({
    itemName: 'கச்சா (KACHA)',
    gWt: '',
    cNo: '0',
    cWt: '0',
    touch: '65.00' // default touch %
  })

  // ── New Sale Item Selection & Inputs ────────────────────────────────────────
  const [cart, setCart]                 = useState([])
  const [filterCat, setFilterCat]       = useState('')
  const [filterSubcat, setFilterSubcat] = useState('')
  const [filterVariant, setFilterVariant] = useState('')
  const [filterDetail, setFilterDetail] = useState('')
  const [searchQuery, setSearchQuery]   = useState('')
  const [selectedProductId, setSelectedProductId] = useState('')
  
  const [itemForm, setItemForm]         = useState({
    qty: '1',
    gWt: '',
    cNo: '0',
    cWt: '0',
    touch: '78.00', // default wholesale purity %
    mcRate: '10'    // default Making Charge ₹10/g
  })

  const [completedBill, setCompletedBill] = useState(null)
  const [previewBill, setPreviewBill]     = useState(null)
  const [loading, setLoading]             = useState(false)
  const [error, setError]                 = useState('')

  // ── Filter available products ──────────────────────────────────────────────
  const availableStock = products.filter(p => (p.weight || 0) > 0.001)

  const availableCats = [...new Set(availableStock.map(p => p.category).filter(Boolean))]

  const availableSubcats = filterCat
    ? [...new Set(availableStock.filter(p => p.category === filterCat).map(p => p.subcategory).filter(Boolean))]
    : []

  const availableVariants = filterCat
    ? [...new Set(availableStock.filter(p => p.category === filterCat && (!filterSubcat || p.subcategory === filterSubcat)).map(p => p.variant).filter(Boolean))]
    : []

  const availableDetails = (filterCat && filterVariant)
    ? [...new Set(availableStock.filter(p => p.category === filterCat && (!filterSubcat || p.subcategory === filterSubcat) && p.variant === filterVariant).map(p => p.detail).filter(Boolean))]
    : []

  // Auto-match product from cascading dropdowns
  useEffect(() => {
    if (filterCat && filterVariant) {
      const match = availableStock.find(p => 
        p.category === filterCat &&
        (!filterSubcat || p.subcategory === filterSubcat) &&
        p.variant === filterVariant &&
        (!filterDetail || p.detail === filterDetail)
      )
      if (match) {
        setSelectedProductId(match.id)
      } else {
        setSelectedProductId('')
      }
    }
  }, [filterCat, filterSubcat, filterVariant, filterDetail, products])

  const selectedProd = products.find(p => String(p.id) === String(selectedProductId))

  // Calculate stock in cart for selected item
  const existingCartQty = selectedProd
    ? cart.filter(i => String(i.productId) === String(selectedProd.id)).reduce((s, i) => s + (i.quantity || 0), 0)
    : 0

  const existingCartWeight = selectedProd
    ? cart.filter(i => String(i.productId) === String(selectedProd.id)).reduce((s, i) => s + (i.gWt || i.totalWeight || 0), 0)
    : 0

  const availWeight = selectedProd ? Math.max(0, (selectedProd.weight || 0) - existingCartWeight) : 0
  const availQty = selectedProd ? Math.max(0, (selectedProd.quantity || 1) - existingCartQty) : 0

  // ── Calculations for KACHA Entry ────────────────────────────────────────────
  const parsedKachaGwt = parseFloat(kachaForm.gWt) || 0
  const parsedKachaCno = parseFloat(kachaForm.cNo) || 0
  const parsedKachaCwt = parseFloat(kachaForm.cWt) || 0
  const kachaTcWt = parseFloat((parsedKachaCno * parsedKachaCwt).toFixed(3))
  const kachaNettWt = Math.max(0, parseFloat((parsedKachaGwt - kachaTcWt).toFixed(3)))
  const parsedKachaTouch = parseFloat(kachaForm.touch) || 0
  const kachaPureWt = parseFloat(((kachaNettWt * parsedKachaTouch) / 100).toFixed(3))

  const handleAddKacha = (e) => {
    e.preventDefault()
    if (parsedKachaGwt <= 0) {
      setError('தயவுசெய்து கச்சாவின் மொத்த எடையை (G.Wt) உள்ளிடவும்')
      return
    }
    setError('')

    const newKacha = {
      id: String(Date.now() + Math.random()),
      itemName: kachaForm.itemName || 'கச்சா (KACHA)',
      gWt: parsedKachaGwt,
      cNo: parsedKachaCno,
      cWt: parsedKachaCwt,
      tcWt: kachaTcWt,
      nettWt: kachaNettWt,
      touch: parsedKachaTouch,
      pureWt: kachaPureWt
    }

    setKachaItems(prev => [...prev, newKacha])
    setKachaForm({
      itemName: 'கச்சா (KACHA)',
      gWt: '',
      cNo: '0',
      cWt: '0',
      touch: '65.00'
    })
  }

  const handleRemoveKacha = (id) => {
    setKachaItems(prev => prev.filter(k => k.id !== id))
  }

  // ── Calculations for SALE Item Entry ────────────────────────────────────────
  const parsedItemQty   = parseInt(itemForm.qty) || 1
  const parsedItemGwt   = parseFloat(itemForm.gWt) || 0
  const parsedItemCno   = parseFloat(itemForm.cNo) || 0
  const parsedItemCwt   = parseFloat(itemForm.cWt) || 0
  const itemTcWt        = parseFloat((parsedItemCno * parsedItemCwt).toFixed(3))
  const itemNettWt      = Math.max(0, parseFloat((parsedItemGwt - itemTcWt).toFixed(3)))
  const parsedItemTouch = parseFloat(itemForm.touch) || 0
  const itemPureWt      = parseFloat(((itemNettWt * parsedItemTouch) / 100).toFixed(3))
  const parsedItemMcRate = parseFloat(itemForm.mcRate) || 0
  // Making Charge (M.C): calculated as Nett Weight * M.C Rate (e.g. ₹10/g or custom)
  const itemMc          = Math.round(itemNettWt * parsedItemMcRate)

  const handleAddToCart = (e) => {
    e.preventDefault()
    if (!selectedProductId || !selectedProd) {
      setError('தயவுசெய்து விற்பனை செய்யும் பொருளைத் தேர்ந்தெடுக்கவும்')
      return
    }

    if (parsedItemGwt <= 0) {
      setError('தயவுசெய்து பொருளின் மொத்த எடையை (G.Wt in g) உள்ளிடவும்')
      return
    }

    if (parsedItemQty > availQty) {
      setError(`இருப்பில் போதுமான எண்ணிக்கை இல்லை! (இருப்பில்: ${availQty} pcs மட்டுமே)`)
      return
    }

    if (parsedItemGwt > (availWeight + 0.0001)) {
      setError(`இருப்பில் போதுமான எடை இல்லை! (இருப்பில் உள்ள மொத்த எடை: ${availWeight.toFixed(3)}g மட்டுமே)`)
      return
    }

    setError('')

    const cartItem = {
      id: String(Date.now() + Math.random()),
      productId: selectedProd.id,
      category: selectedProd.category,
      subcategory: selectedProd.subcategory,
      variant: selectedProd.variant,
      detail: selectedProd.detail,
      itemName: `${selectedProd.variant}${selectedProd.detail ? ` (${selectedProd.detail})` : ''}`,
      quantity: parsedItemQty,
      gWt: parsedItemGwt,
      cNo: parsedItemCno,
      cWt: parsedItemCwt,
      tcWt: itemTcWt,
      nettWt: itemNettWt,
      touch: parsedItemTouch,
      pureWt: itemPureWt,
      mcRate: parsedItemMcRate,
      mc: itemMc,
      totalAmount: itemMc,
      total: itemMc
    }

    setCart(prev => [...prev, cartItem])
    // Reset item form
    setItemForm({
      qty: '1',
      gWt: '',
      cNo: '0',
      cWt: '0',
      touch: '78.00',
      mcRate: '10'
    })
    setSelectedProductId('')
    setFilterCat('')
    setFilterSubcat('')
    setFilterVariant('')
    setFilterDetail('')
    setSearchQuery('')
  }

  const handleRemoveFromCart = (id) => {
    setCart(prev => prev.filter(item => item.id !== id))
  }

  // ── Overall Totals & Settlement Summary (Matching Eagle Silvers Slips) ──────
  const totalKachaGwt   = kachaItems.reduce((s, k) => s + (k.gWt || 0), 0)
  const totalKachaTcwt  = kachaItems.reduce((s, k) => s + (k.tcWt || 0), 0)
  const totalKachaNett  = kachaItems.reduce((s, k) => s + (k.nettWt || 0), 0)
  const totalKachaPure  = kachaItems.reduce((s, k) => s + (k.pureWt || 0), 0)

  const totalSaleQty    = cart.reduce((s, i) => s + (i.quantity || 0), 0)
  const totalSaleGwt    = cart.reduce((s, i) => s + (i.gWt || 0), 0)
  const totalSaleTcwt   = cart.reduce((s, i) => s + (i.tcWt || 0), 0)
  const totalSaleNett   = cart.reduce((s, i) => s + (i.nettWt || 0), 0)
  const totalSalePure   = cart.reduce((s, i) => s + (i.pureWt || 0), 0)
  const totalSaleMc     = cart.reduce((s, i) => s + (i.mc || 0), 0)

  const parsedPrevPure  = parseFloat(prevPureBal) || 0
  const parsedPrevCash  = parseFloat(prevCashBal) || 0

  // Total Inward Pure Metal = Previous Pure Balance + Kacha Pure
  const totalInwardPure = parseFloat((parsedPrevPure + totalKachaPure).toFixed(3))
  // Net Metal Balance (*): Inward Pure - Outward Pure
  // If positive: shop owes pure silver or carries forward balance
  // If negative: customer owes pure silver
  const netPureBalance  = parseFloat((totalInwardPure - totalSalePure).toFixed(3))
  // Net Cash / M.C Balance (**): Previous Cash - Current M.C
  const netCashBalance  = Math.round(parsedPrevCash - totalSaleMc)

  const parsedSilverRate = parseFloat(silverRate) || 0
  const parsedGoldRate   = parseFloat(goldRate) || 0

  // Financial settlement if customer settles in cash
  // If netPureBalance < 0: Customer must give pure silver or pay cash: abs(netPureBalance) * rate
  // Net payable in cash = abs(netPureBalance)*rate + abs(netCashBalance)
  let isCustomerPaying = netPureBalance <= 0
  let netSettlementAmount = 0
  if (netPureBalance < 0) {
    isCustomerPaying = true
    netSettlementAmount = Math.round((Math.abs(netPureBalance) * parsedSilverRate) + Math.abs(netCashBalance))
  } else {
    // Customer has surplus pure silver
    isCustomerPaying = false
    const metalRefund = netPureBalance * parsedSilverRate
    netSettlementAmount = Math.max(0, Math.round(metalRefund + netCashBalance))
  }

  const buildSettlementData = (overrideSilver = parsedSilverRate, overrideGold = parsedGoldRate) => {
    const rateVal = parseFloat(overrideSilver) || 0
    const goldVal = parseFloat(overrideGold) || 0
    const settlementAmt = netPureBalance < 0
      ? Math.round((Math.abs(netPureBalance) * rateVal) + Math.abs(netCashBalance))
      : Math.max(0, Math.round((netPureBalance * rateVal) + netCashBalance))

    return {
      totalKachaGwt,
      totalKachaTcwt,
      totalKachaNett,
      totalKachaPure,
      totalSaleGwt,
      totalSaleTcwt,
      totalSaleNett,
      totalSalePure,
      totalSaleMc,
      prevPureBal: parsedPrevPure,
      prevCashBal: parsedPrevCash,
      totalInwardPure,
      netPureBalance,
      netCashBalance,
      goldRate: goldVal,
      silverRate: rateVal,
      isCustomerPaying,
      netSettlementAmount: settlementAmt
    }
  }

  // ── Preview Bill Before Saving ──────────────────────────────────────────────
  const handlePreviewBill = () => {
    if (cart.length === 0 && kachaItems.length === 0) {
      setError('பில் முன்னோட்டம் பார்க்க கச்சா அல்லது புதிய பொருட்கள் எதையும் உள்ளிடவில்லை!')
      return
    }
    setError('')
    setPreviewBill({
      billNo: 'PREVIEW',
      billId: 'PREVIEW',
      customerName: customerName.trim() || 'Walk-in',
      mobile: mobile.trim() || '',
      items: cart,
      kachaItems: kachaItems,
      date: new Date().toISOString(),
      goldRate: goldRate,
      silverRate: silverRate,
      settlement: buildSettlementData()
    })
  }

  // ── Complete & Generate Bill ────────────────────────────────────────────────
  const handleGenerateBill = async (rateOverrides = null) => {
    if (cart.length === 0 && kachaItems.length === 0) {
      setError('பில்லில் சேர்க்க கச்சா அல்லது புதிய பொருட்கள் எதையும் உள்ளிடவில்லை!')
      return
    }

    const finalGoldRate = rateOverrides?.goldRate !== undefined ? rateOverrides.goldRate : goldRate
    const finalSilverRate = rateOverrides?.silverRate !== undefined ? rateOverrides.silverRate : silverRate

    setLoading(true)
    setError('')

    try {
      const settlementData = buildSettlementData(finalSilverRate, finalGoldRate)

      const billData = await processSale({
        customerName: customerName.trim() || 'Walk-in',
        mobile: mobile.trim() || '',
        cartItems: cart,
        kachaItems: kachaItems,
        goldRate: finalGoldRate,
        silverRate: finalSilverRate,
        settlement: settlementData
      })

      setPreviewBill(null)
      setCompletedBill(billData)
      setCart([])
      setKachaItems([])
      setCustomerName('')
      setMobile('')
      setGoldRate('')
      setSilverRate('')
      setPrevPureBal('0.000')
      setPrevCashBal('0')
    } catch (err) {
      setError(err.message || 'பில் செயலாக்கத்தில் பிழை ஏற்பட்டது')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="animate-fade-in" style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
      {/* Title */}
      <div className="flex-between mb-16">
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-main)', fontFamily: 'Outfit, sans-serif' }}>
            மொத்த விற்பனை எஸ்டிமேட் பில்லிங் (Wholesale Estimate Billing)
          </h2>
          <p className="text-sub">EAGLE SILVERS (EAG) • Kacha Valuation, Cover Deduction &amp; Pure Metal Balance</p>
        </div>
      </div>

      {error && (
        <div className="toast-error mb-14" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'rgba(239,68,68,0.12)', color: '#EF4444', border: '1px solid #EF4444', borderRadius: 10 }}>
          <AlertTriangle size={18} />
          <span style={{ fontSize: '13px', fontWeight: 600 }}>{error}</span>
        </div>
      )}

      {/* ── TOP SECTION: Customer & Today's Silver Rate ──────────────────────── */}
      <div className="card mb-16" style={{ padding: '16px 20px', background: '#FFFFFF' }}>
        <div className="card-title" style={{ fontSize: '14.5px', marginBottom: 12 }}>
          1. வாடிக்கையாளர் &amp; முந்தைய இருப்பு விபரம் (Customer &amp; Account Details)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div className="form-group">
            <label>வாடிக்கையாளர் பெயர் (Customer Name)</label>
            <input
              type="text"
              placeholder="எ.கா. Walk-in / அன்வர் டிரேடர்ஸ்"
              value={customerName}
              onChange={e => setCustomerName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>தொலைபேசி எண் (Mobile No)</label>
            <input
              type="tel"
              placeholder="98765 43210"
              value={mobile}
              onChange={e => setMobile(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>இன்றைய தங்க விலை (Gold Rate ₹/g)</label>
            <input
              type="number"
              step="0.01"
              placeholder="எ.கா. 7500"
              value={goldRate}
              onChange={e => setGoldRate(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>இன்றைய வெள்ளி விலை (Silver Rate ₹/g)</label>
            <input
              type="number"
              step="0.01"
              placeholder="எ.கா. 95.00"
              value={silverRate}
              onChange={e => setSilverRate(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>முந்தைய பியூர் இருப்பு (Prev Pure Bal in g)</label>
            <input
              type="number"
              step="0.001"
              placeholder="0.000"
              value={prevPureBal}
              onChange={e => setPrevPureBal(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>முந்தைய கூலி இருப்பு (Prev MC/Cash ₹)</label>
            <input
              type="number"
              step="1"
              placeholder="0"
              value={prevCashBal}
              onChange={e => setPrevCashBal(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* ── TWO-COLUMN WORKFLOW: KACHA (Left) & NEW ITEMS (Right) ─────────────── */}
      <div className="layout-split-grid" style={{ marginBottom: 16 }}>
        
        {/* ── SECTION 2: KACHA ENTRY (Old Silver Received) ──────────────────── */}
        <div className="card" style={{ padding: '16px 18px', background: '#FFFFFF' }}>
          <div className="card-title" style={{ fontSize: '14.5px', marginBottom: 12, color: '#B45309' }}>
            2. கச்சா / பழைய நகை விபரம் (KACHA Valuation)
          </div>

          <form onSubmit={handleAddKacha}>
            <div className="form-group" style={{ marginBottom: 10 }}>
              <label>பொருள் விபரம் (Item Description)</label>
              <input
                type="text"
                placeholder="கச்சா (KACHA)"
                value={kachaForm.itemName}
                onChange={e => setKachaForm({ ...kachaForm, itemName: e.target.value })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
              <div className="form-group">
                <label>G.Wt (மொத்த எடை g) *</label>
                <input
                  type="number"
                  step="0.001"
                  placeholder="0.000"
                  value={kachaForm.gWt}
                  onChange={e => setKachaForm({ ...kachaForm, gWt: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>C-No (கவர் எண்)</label>
                <input
                  type="number"
                  step="1"
                  placeholder="0"
                  value={kachaForm.cNo}
                  onChange={e => setKachaForm({ ...kachaForm, cNo: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>C-Wt (1 கவர் எடை g)</label>
                <input
                  type="number"
                  step="0.001"
                  placeholder="0.000"
                  value={kachaForm.cWt}
                  onChange={e => setKachaForm({ ...kachaForm, cWt: e.target.value })}
                />
              </div>
            </div>

            {/* Calculated Preview Pills */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, background: '#FEF3C7', padding: '8px 10px', borderRadius: 8, marginBottom: 12, fontSize: '11px', textAlign: 'center' }}>
              <div>
                <span style={{ color: '#92400E', display: 'block' }}>TC-Wt (கவர்)</span>
                <strong style={{ color: '#78350F' }}>{kachaTcWt.toFixed(3)}g</strong>
              </div>
              <div>
                <span style={{ color: '#92400E', display: 'block' }}>Nett Wt (நிகர)</span>
                <strong style={{ color: '#78350F' }}>{kachaNettWt.toFixed(3)}g</strong>
              </div>
              <div>
                <span style={{ color: '#92400E', display: 'block' }}>Touch %</span>
                <input
                  type="number"
                  step="0.01"
                  style={{ width: '56px', height: '24px', padding: '2px 4px', fontSize: '11px', textAlign: 'center', border: '1px solid #D97706', borderRadius: 4, background: '#FFFFFF' }}
                  value={kachaForm.touch}
                  onChange={e => setKachaForm({ ...kachaForm, touch: e.target.value })}
                />
              </div>
              <div>
                <span style={{ color: '#92400E', display: 'block' }}>Pure Wt (சுத்த)</span>
                <strong style={{ color: '#B45309', fontSize: '12px' }}>{kachaPureWt.toFixed(3)}g</strong>
              </div>
            </div>

            <button type="submit" className="btn btn-add btn-full" style={{ height: '38px', fontSize: '13px' }}>
              <Plus size={16} /> கச்சா பட்டியலில் சேர் (+ Add Kacha)
            </button>
          </form>

          {/* Kacha Items List */}
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#4A7FA7', marginBottom: 6 }}>
              சேர்க்கப்பட்ட கச்சா விபரங்கள் ({kachaItems.length}):
            </div>
            {kachaItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '16px', color: '#888', fontSize: '12px', background: '#F8FAFC', borderRadius: 8 }}>
                கச்சா பதிவுகள் எதுவும் இல்லை (No Kacha added)
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {kachaItems.map((k, idx) => (
                  <div key={k.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 8, fontSize: '12px' }}>
                    <div>
                      <span className="fw-700" style={{ color: '#92400E' }}>#{idx + 1} {k.itemName}</span>
                      <div style={{ fontSize: '11px', color: '#78350F' }}>
                        G.Wt: <strong>{k.gWt.toFixed(3)}g</strong> | Nett: <strong>{k.nettWt.toFixed(3)}g</strong> ({k.touch}%)
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="fw-700" style={{ color: '#B45309', fontSize: '13px' }}>
                        {k.pureWt.toFixed(3)}g Pure
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveKacha(k.id)}
                        className="btn-danger-ghost"
                        style={{ padding: '2px 4px', height: '26px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                {/* Kacha Subtotal */}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: '#FEF3C7', borderRadius: 6, fontWeight: 700, fontSize: '12px', color: '#78350F' }}>
                  <span>மொத்த கச்சா பியூர் (Total Kacha Pure):</span>
                  <span>{totalKachaPure.toFixed(3)}g Pure</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── SECTION 3: NEW ITEMS SELECTION (Purchase) ─────────────────────── */}
        <div className="card" style={{ padding: '16px 18px', background: '#FFFFFF' }}>
          <div className="card-title" style={{ fontSize: '14.5px', marginBottom: 12 }}>
            3. வாடிக்கையாளர் வாங்கும் புதிய பொருட்கள் (New Items)
          </div>

          <form onSubmit={handleAddToCart}>
            {/* Step 1: Category & Subcategory Selection */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
              <div className="form-group">
                <label>பிரிவு (Category) *</label>
                <select
                  value={filterCat}
                  onChange={e => {
                    setFilterCat(e.target.value)
                    setFilterSubcat('')
                    setFilterVariant('')
                    setFilterDetail('')
                  }}
                >
                  <option value="">பிரிவு தேர்வு செய்க</option>
                  {availableCats.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label>துணைப்பிரிவு (Subcategory)</label>
                <select
                  value={filterSubcat}
                  onChange={e => {
                    setFilterSubcat(e.target.value)
                    setFilterVariant('')
                    setFilterDetail('')
                  }}
                  disabled={!filterCat}
                >
                  <option value="">அனைத்து துணைப்பிரிவுகளும்</option>
                  {availableSubcats.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* Step 2: Variant & Detail Selection */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 8, marginBottom: 8 }}>
              <div className="form-group">
                <label>மாடல் / அளவு (Variant) *</label>
                <select
                  value={filterVariant}
                  onChange={e => {
                    setFilterVariant(e.target.value)
                    setFilterDetail('')
                  }}
                  disabled={!filterCat}
                >
                  <option value="">மாடல் தேர்வு செய்க</option>
                  {availableVariants.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label>விவரம் (Detail)</label>
                <select
                  value={filterDetail}
                  onChange={e => setFilterDetail(e.target.value)}
                  disabled={availableDetails.length === 0}
                >
                  <option value="">விவரம் ஏதுமில்லை</option>
                  {availableDetails.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>

            {/* Stock Availability Pill */}
            {selectedProd && (
              <div style={{ padding: '6px 10px', background: 'rgba(26, 61, 99, 0.08)', borderRadius: 6, fontSize: '11.5px', color: '#1A3D63', marginBottom: 10, display: 'flex', justifyContent: 'space-between' }}>
                <span>இருப்பில் உள்ள அளவு: <strong>{availQty} pcs</strong></span>
                <span>இருப்பில் உள்ள எடை: <strong>{availWeight.toFixed(3)}g</strong></span>
              </div>
            )}

            {/* Step 3: Quantity, Gross Weight, Cover Inputs */}
            <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr 0.8fr 1fr', gap: 6, marginBottom: 8 }}>
              <div className="form-group">
                <label>Pc (அளவு)</label>
                <input
                  type="number"
                  min="1"
                  value={itemForm.qty}
                  onChange={e => setItemForm({ ...itemForm, qty: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>G.Wt (எடை g) *</label>
                <input
                  type="number"
                  step="0.001"
                  placeholder="0.000"
                  value={itemForm.gWt}
                  onChange={e => setItemForm({ ...itemForm, gWt: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>C-No (கவர்)</label>
                <input
                  type="number"
                  step="1"
                  placeholder="0"
                  value={itemForm.cNo}
                  onChange={e => setItemForm({ ...itemForm, cNo: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>C-Wt (1 கவர் g)</label>
                <input
                  type="number"
                  step="0.001"
                  placeholder="0.000"
                  value={itemForm.cWt}
                  onChange={e => setItemForm({ ...itemForm, cWt: e.target.value })}
                />
              </div>
            </div>

            {/* Step 4: Calculations (TC-Wt, Nett Wt, Touch %, Pure Wt, M.C Rate, Total M.C) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '8px', borderRadius: 6, marginBottom: 12, fontSize: '11px', textAlign: 'center' }}>
              <div>
                <span style={{ color: 'var(--text-sub)', display: 'block' }}>TC-Wt</span>
                <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{itemTcWt.toFixed(3)}g</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-sub)', display: 'block' }}>Nett Wt</span>
                <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{itemNettWt.toFixed(3)}g</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-sub)', display: 'block' }}>% Touch</span>
                <input
                  type="number"
                  step="0.01"
                  style={{ width: '52px', height: '24px', padding: '2px 4px', fontSize: '11px', textAlign: 'center', border: '1px solid #CBD5E1', borderRadius: 4, background: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}
                  value={itemForm.touch}
                  onChange={e => setItemForm({ ...itemForm, touch: e.target.value })}
                />
              </div>
              <div>
                <span style={{ color: 'var(--text-sub)', display: 'block' }}>Pure Wt</span>
                <strong style={{ color: '#1A3D63', fontVariantNumeric: 'tabular-nums' }}>{itemPureWt.toFixed(3)}g</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-sub)', display: 'block' }}>M.C கூலி (₹/g)</span>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                  <input
                    type="number"
                    step="1"
                    style={{ width: '42px', height: '24px', padding: '2px 4px', fontSize: '11px', textAlign: 'center', border: '1px solid #CBD5E1', borderRadius: 4, background: '#FFFFFF' }}
                    value={itemForm.mcRate}
                    onChange={e => setItemForm({ ...itemForm, mcRate: e.target.value })}
                  />
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#0F766E' }}>=₹{itemMc}</span>
                </div>
              </div>
            </div>

            <button type="submit" className="btn btn-gold btn-full" style={{ height: '38px', fontSize: '13px' }}>
              <Plus size={16} /> விற்பனைப் பட்டியலில் சேர் (+ Add Item)
            </button>
          </form>

          {/* Cart Table */}
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#4A7FA7', marginBottom: 6 }}>
              வாங்கும் பொருட்கள் பட்டியல் ({cart.length}):
            </div>
            {cart.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '16px', color: '#888', fontSize: '12px', background: '#F8FAFC', borderRadius: 8 }}>
                பொருட்கள் எதுவும் சேர்க்கப்படவில்லை
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: '240px', overflowY: 'auto' }}>
                {cart.map((item, idx) => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 6, fontSize: '12px' }}>
                    <div>
                      <span className="fw-700" style={{ color: '#0F172A' }}>#{idx + 1} {item.itemName}</span>
                      <div style={{ fontSize: '11px', color: '#475569', fontVariantNumeric: 'tabular-nums' }}>
                        {item.quantity} pc | G.Wt: <strong>{item.gWt.toFixed(3)}g</strong> | C:{item.cNo}×{item.cWt.toFixed(3)}g | Nett: <strong>{item.nettWt.toFixed(3)}g</strong> ({item.touch}%) | M.C: ₹{item.mc}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="fw-700" style={{ color: '#0F766E', fontSize: '13px', fontVariantNumeric: 'tabular-nums' }}>
                        {item.pureWt.toFixed(3)}g Pure
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFromCart(item.id)}
                        className="btn-danger-ghost"
                        style={{ padding: '2px 4px', height: '26px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* ── BOTTOM SETTLEMENT & ESTIMATE BILL GENERATION CARD ──────────────────── */}
      <div className="card" style={{ padding: '20px 24px', background: '#FFFFFF', border: '1.5px solid #CBD5E1', borderRadius: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, borderBottom: '1px solid #E2E8F0', paddingBottom: 12, marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              இறுதி எஸ்டிமேட் கணக்கீடு &amp; செட்டில்மென்ட் (Final Estimate Settlement)
            </h3>
            <span style={{ fontSize: '12px', color: '#64748B' }}>Ref: Wholesale Pure Metal Balance &amp; M.C Cash Calculation</span>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              onClick={handlePreviewBill}
              disabled={loading || (cart.length === 0 && kachaItems.length === 0)}
              className="btn btn-ghost"
              style={{ height: '44px', padding: '0 18px', fontSize: '14px', fontWeight: 700, borderColor: '#0F2942', color: '#0F2942' }}
            >
              <Eye size={17} /> பில் முன்னோட்டம் (Preview Bill)
            </button>
            <button
              type="button"
              onClick={() => handleGenerateBill()}
              disabled={loading || (cart.length === 0 && kachaItems.length === 0)}
              className="btn btn-gold"
              style={{ height: '44px', padding: '0 24px', fontSize: '14.5px', fontWeight: 800 }}
            >
              <Printer size={18} /> {loading ? 'செயலாக்கத்தில்...' : 'எஸ்டிமேட் பில் உருவாக்கு (Generate Estimate)'}
            </button>
          </div>
        </div>

        {/* 4 Summary Metric Columns */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div style={{ padding: '10px 14px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 6 }}>
            <span style={{ fontSize: '11px', color: '#475569', fontWeight: 700, display: 'block' }}>1. புதிய பியூர் எடை (Sale Pure)</span>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>{totalSalePure.toFixed(3)}g</div>
            <span style={{ fontSize: '10.5px', color: '#64748B' }}>Nett Wt: {totalSaleNett.toFixed(3)}g</span>
          </div>

          <div style={{ padding: '10px 14px', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 6 }}>
            <span style={{ fontSize: '11px', color: '#D97706', fontWeight: 700, display: 'block' }}>2. வரவு பியூர் (Prev + Kacha)</span>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#B45309', fontVariantNumeric: 'tabular-nums' }}>+ {totalInwardPure.toFixed(3)}g</div>
            <span style={{ fontSize: '10.5px', color: '#D97706' }}>Prev: {parsedPrevPure.toFixed(3)}g | Kacha: {totalKachaPure.toFixed(3)}g</span>
          </div>

          <div style={{ padding: '10px 14px', background: netPureBalance < 0 ? '#FEF2F2' : '#F0FDF4', border: `1px solid ${netPureBalance < 0 ? '#FECACA' : '#BBF7D0'}`, borderRadius: 6 }}>
            <span style={{ fontSize: '11px', color: netPureBalance < 0 ? '#DC2626' : '#16A34A', fontWeight: 700, display: 'block' }}>
              3. நிகர பியூர் இருப்பு (* Met Bal)
            </span>
            <div style={{ fontSize: '18px', fontWeight: 800, color: netPureBalance < 0 ? '#B91C1C' : '#15803D', fontVariantNumeric: 'tabular-nums' }}>
              {netPureBalance > 0 ? `+${netPureBalance.toFixed(3)}g` : `${netPureBalance.toFixed(3)}g`}
            </div>
            <span style={{ fontSize: '10.5px', color: netPureBalance < 0 ? '#DC2626' : '#16A34A' }}>
              {netPureBalance < 0 ? 'வாடிக்கையாளர் தர வேண்டியது' : 'கடை தர வேண்டியது'}
            </span>
          </div>

          <div style={{ padding: '10px 14px', background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: 6 }}>
            <span style={{ fontSize: '11px', color: '#475569', fontWeight: 700, display: 'block' }}>4. நிகர கூலி இருப்பு (** MC Bal)</span>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#0F172A', fontVariantNumeric: 'tabular-nums' }}>₹{netCashBalance.toLocaleString('en-IN')}</div>
            <span style={{ fontSize: '10.5px', color: '#475569' }}>Prev: ₹{parsedPrevCash} | Bill MC: -₹{totalSaleMc}</span>
          </div>
        </div>

        {/* Big Highlight Status Box — Solid High Contrast Enterprise Palette */}
        <div style={{
          padding: '14px 18px',
          borderRadius: 6,
          background: isCustomerPaying ? '#1E293B' : '#0F766E',
          color: '#FFFFFF',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10
        }}>
          <div>
            <div style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.8px', opacity: 0.85 }}>
              {isCustomerPaying ? 'வாடிக்கையாளர் செலுத்த வேண்டிய ரொக்கத் தொகை (Customer Cash To Pay):' : 'கடை வாடிக்கையாளருக்கு அளிக்க வேண்டிய ரொக்கத் தொகை (Shop Cash To Refund):'}
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
              ₹{netSettlementAmount.toLocaleString('en-IN')}
            </div>
            <div style={{ fontSize: '11px', opacity: 0.9 }}>
              {parsedSilverRate > 0 
                ? `(பியூர் வெள்ளி இருப்பு: ${Math.abs(netPureBalance).toFixed(3)}g × ₹${parsedSilverRate}/g) + நிகர கூலி இருப்பு: ₹${Math.abs(netCashBalance)}`
                : `வெள்ளி விலை தரப்படவில்லை. பாக்கி பியூர் வெள்ளி: ${netPureBalance}g Pure | கூலி இருப்பு: ₹${netCashBalance}`}
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '12px', background: 'rgba(255,255,255,0.15)', padding: '6px 12px', borderRadius: 4, fontWeight: 700, border: '1px solid rgba(255,255,255,0.3)' }}>
              {isCustomerPaying ? 'Payment Due' : 'Refund Due'}
            </span>
          </div>
        </div>
      </div>

      {/* ── BILL PREVIEW & COMPLETED BILL MODAL POPUP ───────────────────────── */}
      {previewBill && (
        <BillModal
          bill={previewBill}
          isPreviewOnly={true}
          confirmLoading={loading}
          onConfirmSale={(rates) => handleGenerateBill(rates)}
          onClose={() => setPreviewBill(null)}
        />
      )}
      {completedBill && (
        <BillModal
          bill={completedBill}
          onClose={() => setCompletedBill(null)}
        />
      )}
    </div>
  )
}

export default SellDashboard
