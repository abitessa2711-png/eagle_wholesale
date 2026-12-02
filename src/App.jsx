import React, { useState, useEffect, useCallback, useRef } from 'react'
import Login          from './components/Login'
import Signup         from './components/Signup'
import Sidebar        from './components/Sidebar'
import Header         from './components/Header'
import AddStock       from './components/AddStock'
import SellDashboard  from './components/SellDashboard'
import Dashboard      from './components/Dashboard'
import SoldItems      from './components/SoldItems'
import StockDashboard from './components/StockDashboard'
import { fetchSupabaseData, insertSupabaseRecord, updateSupabaseRecord, deleteSupabaseRecord, upsertSupabaseRecords, syncHealth } from './supabaseClient'

export default function App() {
  // ── Auth (Always require Login when opening the website) ───────────────────
  const [user, setUser]                 = useState(null)
  const [showSignup, setShowSignup]     = useState(false)
  const [activeTab, setActiveTab]       = useState('dashboard')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const syncInProgressRef = useRef(false)

  // ── Data Stores ────────────────────────────────────────────────────────────
  const [products, setProducts]   = useState(() => {
    try {
      const saved = localStorage.getItem('eagle_wholesale_production_v2_products')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [soldItems, setSoldItems] = useState(() => {
    try {
      const saved = localStorage.getItem('eagle_wholesale_production_v2_sales')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  // ── 100% Real-Time Cloud Synchronization (Phone & Laptop Multi-Device Sync) ──
  const [syncState, setSyncState] = useState({ status: 'syncing', error: null, lastSync: null })
  const writesInFlightRef = useRef(0)   // number of cloud writes currently running
  const writeEpochRef = useRef(0)       // bumps on every write start/end (detects stale cloud snapshots)

  // Wraps every data-changing action so background sync never overwrites it with a stale snapshot,
  // and the user is told if the change could not be saved to the cloud.
  const withWrite = async (fn) => {
    writesInFlightRef.current += 1
    writeEpochRef.current += 1
    syncHealth.writeError = null
    try {
      const result = await fn()
      if (syncHealth.writeError) {
        alert(`⚠️ இணைய இணைப்பு / Cloud பிழை: மாற்றம் Cloud-ல் சேமிக்கப்படவில்லை (${syncHealth.writeError}). இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.`)
      }
      return result
    } finally {
      writesInFlightRef.current -= 1
      writeEpochRef.current += 1
    }
  }

  const syncFromCloud = useCallback(async () => {
    if (syncInProgressRef.current || writesInFlightRef.current > 0) return
    syncInProgressRef.current = true
    const epoch = writeEpochRef.current

    try {
      const [dbProducts, dbSales] = await Promise.all([
        fetchSupabaseData('products'),
        fetchSupabaseData('sales')
      ])

      if (!Array.isArray(dbProducts) || !Array.isArray(dbSales)) {
        setSyncState(s => ({ ...s, status: 'error', error: syncHealth.lastError || 'Cloud unreachable' }))
        return
      }

      const syncTable = async (table, cacheKey, cloudRows, setRows) => {
        let rows = cloudRows

        // One-time migration: the first time this device syncs, upload anything that only
        // exists in this browser's local cache. After that the cloud is the single source of
        // truth, so items deleted on another device can never be re-uploaded ("resurrected").
        const migratedKey = `${cacheKey}_cloud_migrated`
        if (!localStorage.getItem(migratedKey)) {
          let localRows = []
          try {
            const cached = localStorage.getItem(cacheKey)
            localRows = cached ? JSON.parse(cached) : []
          } catch {
            localRows = []
          }

          const cloudIds = new Set(rows.map(row => String(row.id)))
          const localOnlyRows = Array.isArray(localRows)
            ? localRows.filter(row => row && row.id !== undefined && !cloudIds.has(String(row.id)))
            : []

          if (localOnlyRows.length > 0) {
            const upload = await upsertSupabaseRecords(table, localOnlyRows)
            if (upload === null) return false   // retry on next sync, keep local cache untouched

            const refreshedRows = await fetchSupabaseData(table)
            if (!Array.isArray(refreshedRows)) return false
            rows = refreshedRows
          }
          localStorage.setItem(migratedKey, '1')
        }

        // A write started while we were fetching -> this snapshot may be stale, skip it
        if (writeEpochRef.current !== epoch) return true

        setRows(rows)
        localStorage.setItem(cacheKey, JSON.stringify(rows))
        return true
      }

      const results = await Promise.all([
        syncTable('products', 'eagle_wholesale_production_v2_products', dbProducts, setProducts),
        syncTable('sales', 'eagle_wholesale_production_v2_sales', dbSales, setSoldItems)
      ])

      if (results.every(Boolean)) {
        setSyncState({ status: 'ok', error: null, lastSync: new Date() })
      } else {
        setSyncState(s => ({ ...s, status: 'error', error: syncHealth.lastError || 'Sync failed' }))
      }
    } catch (err) {
      console.warn('Realtime sync exception:', err)
      setSyncState(s => ({ ...s, status: 'error', error: err.message }))
    } finally {
      syncInProgressRef.current = false
    }
  }, [])

  useEffect(() => {
    // Initial fetch on mount
    syncFromCloud()

    // Real-time synchronization every 5 seconds across all open devices
    const interval = setInterval(syncFromCloud, 5000)

    // Immediate sync on window focus, tab visibility and when the network comes back
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromCloud()
      }
    }

    window.addEventListener('focus', syncFromCloud)
    window.addEventListener('online', syncFromCloud)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', syncFromCloud)
      window.removeEventListener('online', syncFromCloud)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [syncFromCloud])

  const handleLogin = (userData) => {
    setUser(userData)
  }

  const handleLogout = () => {
    setUser(null)
  }

  // ── Universal Text Normalizer & Canonical Formatter ─────────────────────────
  const normalizeText = (text) => {
    if (!text) return ''
    let s = String(text).trim()
    s = s.replace(/[\"“”″‟']/g, '"')
    s = s.replace(/\s+/g, ' ')
    s = s.replace(/கொலுசுகள்/g, 'கொலுசு')
         .replace(/வளையல்கள்/g, 'வளையல்')
         .replace(/மெட்டிகள்/g, 'மெட்டி')
         .replace(/மோதிரங்கள்/g, 'மோதிரம்')
         .replace(/டாலர்கள்/g, 'டாலர்')
         .replace(/செயின்கள்/g, 'செயின்')
         .replace(/காப்புகள்/g, 'காப்பு')
         .replace(/தட்டுகள்/g, 'தட்டு')
         .replace(/சங்குகள்/g, 'சங்கு')
         .replace(/விளக்குகள்/g, 'விளக்கு')
    s = s.replace(/5\.5/g, '5 1/2')
         .replace(/6\.5/g, '6 1/2')
         .replace(/7\.5/g, '7 1/2')
         .replace(/8\.5/g, '8 1/2')
         .replace(/9\.5/g, '9 1/2')
         .replace(/10\.5/g, '10 1/2')
         .replace(/11\.5/g, '11 1/2')
    s = s.replace(/மூணு இடம்/g, 'மூன்று இடை')
         .replace(/மூன்று இடம்/g, 'மூன்று இடை')
         .replace(/ஒரு இடம்/g, 'ஒரு இடை')
         .replace(/ஃபுல் முத்து/g, 'புல் முத்து')
         .replace(/full முத்து/gi, 'புல் முத்து')
         .replace(/சித்து மெட்டி/g, 'சுத்து மெட்டி')
         .replace(/உருட்டு நெளிவு மெட்டி/g, 'நெளிவு மெட்டி')
         .replace(/மிலி/g, 'மல்லி')
    return s.trim().toLowerCase()
  }

  const canonicalVariant = (v) => {
    if (!v) return ''
    let s = String(v).trim()
    s = s.replace(/[\"“”″‟']/g, '"').replace(/\s+/g, ' ')
    s = s.replace(/கொலுசுகள்/g, 'கொலுசு')
    s = s.replace(/சித்து மெட்டி/g, 'சுத்து மெட்டி')
    s = s.replace(/உருட்டு நெளிவு மெட்டி/g, 'நெளிவு மெட்டி')
    s = s.replace(/5\.5\"/g, '5 1/2"').replace(/6\.5\"/g, '6 1/2"').replace(/7\.5\"/g, '7 1/2"').replace(/8\.5\"/g, '8 1/2"').replace(/9\.5\"/g, '9 1/2"').replace(/10\.5\"/g, '10 1/2"').replace(/11\.5\"/g, '11 1/2"')
    return s.trim()
  }

  const canonicalDetail = (d) => {
    if (!d) return ''
    let s = String(d).trim().replace(/\s+/g, ' ')
    s = s.replace(/மூணு இடம்/g, 'மூன்று இடை').replace(/மூன்று இடம்/g, 'மூன்று இடை')
    s = s.replace(/ஒரு இடம்/g, 'ஒரு இடை')
    return s.trim()
  }

  // ── Stock Add (with Universal Real-Time Database Auto-Merge) ───────────────
  const addProduct = (newProduct) => withWrite(async () => {
    const totalWeight = parseFloat(newProduct.weight || 0)
    const qty = parseInt(newProduct.quantity || 1)
    const cat = (newProduct.category || '').trim()
    const subcat = (newProduct.subcategory || '').trim()
    const variant = canonicalVariant(newProduct.variant)
    const detail = canonicalDetail(newProduct.detail)

    // Fetch fresh database records first to avoid any device sync lag
    const freshDb = await fetchSupabaseData('products')
    const currentList = (freshDb && freshDb.length > 0) ? freshDb : products

    const existingIndex = currentList.findIndex(p =>
      normalizeText(p.category) === normalizeText(cat) &&
      normalizeText(p.subcategory) === normalizeText(subcat) &&
      normalizeText(p.variant) === normalizeText(variant) &&
      normalizeText(p.detail) === normalizeText(detail)
    )

    if (existingIndex !== -1) {
      // Merge with existing item (increment quantity and total batch weight)
      const existing = currentList[existingIndex]
      const updatedQty = (parseInt(existing.quantity) || 0) + qty
      const updatedWeight = (parseFloat(existing.weight) || 0) + totalWeight

      const addedAt = newProduct.customDate || new Date().toISOString()
      const updatedProd = {
        ...existing,
        variant: canonicalVariant(existing.variant),
        detail: canonicalDetail(existing.detail),
        quantity: updatedQty,
        weight: updatedWeight,
        createdAt: addedAt
      }

      const updated = currentList.map(p => String(p.id) === String(existing.id) ? updatedProd : p)
      setProducts(updated)
      localStorage.setItem('eagle_wholesale_production_v2_products', JSON.stringify(updated))
      await updateSupabaseRecord('products', existing.id, {
        variant: updatedProd.variant,
        detail: updatedProd.detail,
        quantity: updatedQty,
        weight: updatedWeight,
        createdAt: addedAt
      })
    } else {
      // New distinct product entry
      const newEntry = {
        id: String(Date.now()),
        category: cat,
        subcategory: subcat,
        variant: variant,
        detail: detail,
        weight: totalWeight,
        quantity: qty,
        createdAt: newProduct.customDate || new Date().toISOString()
      }

      const updated = [newEntry, ...currentList]
      setProducts(updated)
      localStorage.setItem('eagle_wholesale_production_v2_products', JSON.stringify(updated))
      await insertSupabaseRecord('products', newEntry)
    }
  })

  const deleteProduct = (id) => withWrite(async () => {
    const updated = products.filter(p => String(p.id) !== String(id))
    setProducts(updated)
    localStorage.setItem('eagle_wholesale_production_v2_products', JSON.stringify(updated))
    await deleteSupabaseRecord('products', id)
  })

  // ── Sale Delete (with Instant Automatic Stock Restoration to Inventory) ───
  const deleteSale = (identifier) => withWrite(async () => {
    // 1. Locate sale by id or billId
    const sale = soldItems.find(s => 
      String(s.id) === String(identifier) || 
      String(s.billId) === String(identifier)
    )
    
    if (!sale) {
      console.warn('விற்பனைப் பதிவு கிடைக்கவில்லை (Sale record not found):', identifier)
      return { success: false, message: 'விற்பனைப் பதிவு கிடைக்கவில்லை' }
    }

    const restoreQty = parseInt(sale.quantity || 1)
    const restoreWeight = parseFloat(sale.gWt || sale.weight || sale.nettWt || 0)

    // Pull optional local metadata (productId, detail) if this bill was created on this device
    let metaItem = null
    try {
      if (sale.billId) {
        const allMeta = JSON.parse(localStorage.getItem('eagle_wholesale_bill_meta_v1') || '{}')
        const billMeta = allMeta[sale.billId]
        if (billMeta && Array.isArray(billMeta.items)) {
          metaItem = billMeta.items.find(i =>
            normalizeText(i.variant) === normalizeText(sale.variant) &&
            (!sale.category || normalizeText(i.category) === normalizeText(sale.category))
          )
        }
      }
    } catch {
      metaItem = null
    }

    const effectiveProductId = sale.productId || metaItem?.productId || ''
    const effectiveDetail = sale.detail || metaItem?.detail || ''

    // 2. Synchronously restore stock into products state & localStorage (skip kacha-only rows)
    let updatedProducts = [...products]
    if (sale.category !== 'கச்சா') {
      let existingIdx = -1

      // Match by productId if available
      if (effectiveProductId) {
        existingIdx = updatedProducts.findIndex(p => String(p.id) === String(effectiveProductId))
      }

      // Match by exact category + subcategory + variant + detail
      if (existingIdx === -1) {
        existingIdx = updatedProducts.findIndex(p =>
          normalizeText(p.variant) === normalizeText(sale.variant) &&
          (!sale.category || normalizeText(p.category) === normalizeText(sale.category)) &&
          (!sale.subcategory || normalizeText(p.subcategory) === normalizeText(sale.subcategory)) &&
          (!effectiveDetail || normalizeText(p.detail) === normalizeText(effectiveDetail))
        )
      }

      // Otherwise match by canonical variant & category
      if (existingIdx === -1) {
        existingIdx = updatedProducts.findIndex(p => {
          const normSaleVar = normalizeText(sale.variant)
          const normPVar    = normalizeText(p.variant)
          const varMatch    = normPVar === normSaleVar || normPVar.includes(normSaleVar) || normSaleVar.includes(normPVar)
          const catMatch    = !sale.category || normalizeText(p.category) === normalizeText(sale.category)
          return varMatch && catMatch
        })
      }

      if (existingIdx !== -1) {
        // Existing product found -> Increment quantity and weight
        const existing = updatedProducts[existingIdx]
        const updatedWeight = parseFloat(((parseFloat(existing.weight) || 0) + restoreWeight).toFixed(3))
        const updatedQty = existing.category === 'கொடி'
          ? (updatedWeight > 0.001 ? 1 : 0)
          : (parseInt(existing.quantity) || 0) + restoreQty

        const updatedProd = {
          ...existing,
          quantity: updatedQty,
          weight: updatedWeight
        }
        updatedProducts[existingIdx] = updatedProd

        await updateSupabaseRecord('products', existing.id, { quantity: updatedQty, weight: updatedWeight })
      } else {
        // Product was completely sold out / removed -> Re-create it in active stock
        const newProd = {
          id: String(effectiveProductId || Date.now()),
          category: sale.category || 'பொது',
          subcategory: sale.subcategory || '',
          variant: canonicalVariant(sale.variant),
          detail: canonicalDetail(effectiveDetail),
          quantity: sale.category === 'கொடி' ? (restoreWeight > 0.001 ? 1 : 0) : restoreQty,
          weight: restoreWeight,
          createdAt: new Date().toISOString()
        }
        updatedProducts = [newProd, ...updatedProducts]

        await insertSupabaseRecord('products', newProd)
      }

      // Save restored products to state & localStorage
      setProducts(updatedProducts)
      localStorage.setItem('eagle_wholesale_production_v2_products', JSON.stringify(updatedProducts))
    }

    // 3. Remove sale record from soldItems state & localStorage immediately
    const updatedSales = soldItems.filter(s => 
      String(s.id) !== String(sale.id) && String(s.billId) !== String(identifier)
    )
    setSoldItems(updatedSales)
    localStorage.setItem('eagle_wholesale_production_v2_sales', JSON.stringify(updatedSales))

    // Background cloud delete
    await deleteSupabaseRecord('sales', sale.id)

    return {
      success: true,
      variant: sale.variant,
      restoredQty: restoreQty,
      restoredWeight: restoreWeight,
      billId: sale.billId
    }
  })

  // ── Purge / Clear Old Bills in Date Range ──────────────────────────────────
  const purgeSalesByDateRange = (startDate, endDate) => withWrite(async () => {
    const start = new Date(startDate)
    start.setHours(0, 0, 0, 0)
    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    const salesToKeep = soldItems.filter(s => {
      const sDate = new Date(s.date || s.createdAt)
      return sDate < start || sDate > end
    })

    const salesToDelete = soldItems.filter(s => {
      const sDate = new Date(s.date || s.createdAt)
      return sDate >= start && sDate <= end
    })

    setSoldItems(salesToKeep)
    localStorage.setItem('eagle_wholesale_production_v2_sales', JSON.stringify(salesToKeep))

    // Delete in Supabase in background
    for (const s of salesToDelete) {
      await deleteSupabaseRecord('sales', s.id)
    }

    return {
      deletedCount: salesToDelete.length
    }
  })

  // ── Professional Wholesale Estimate Sale Processing ────────────────────────
  const processSale = (salePayload) => withWrite(async () => {
    // Support both new object payload and legacy argument shapes
    const isObject = typeof salePayload === 'object' && salePayload !== null && !Array.isArray(salePayload)
    const customerName = isObject ? ((salePayload.customerName || '').trim() || 'Walk-in') : ((arguments[0] || '').trim() || 'Walk-in')
    const mobile       = isObject ? (salePayload.mobile || '') : arguments[1]
    const cartItems    = isObject ? (salePayload.cartItems || []) : arguments[2]
    const kachaItems   = isObject ? (salePayload.kachaItems || []) : []
    const silverRate   = isObject ? (salePayload.silverRate || '') : arguments[4]
    const goldRate     = isObject ? (salePayload.goldRate || '') : arguments[3]
    const settlement   = isObject ? (salePayload.settlement || {}) : {}

    const billNo = String(Math.floor(100 + Math.random() * 900))
    const billId = `ESW-${billNo}`
    const date = new Date().toISOString()

    let updatedProducts = [...products]
    const newSales = []

    for (const item of cartItems) {
      if (item.productId) {
        const pIdx = updatedProducts.findIndex(p => String(p.id) === String(item.productId))
        if (pIdx !== -1) {
          const prod = updatedProducts[pIdx]
          const soldQty = item.quantity || 1
          const soldWeight = item.gWt || item.totalWeight || 0

          const currentTotalWeight = prod.weight || 0
          const newTotalWeight = parseFloat(Math.max(0, currentTotalWeight - soldWeight).toFixed(3))

          let newQty
          if (prod.category === 'கொடி') {
            newQty = newTotalWeight > 0.001 ? 1 : 0
          } else {
            newQty = Math.max(0, (prod.quantity || 0) - soldQty)
          }

          // When completely sold out, remove from active stock so 0 pcs / 0.000g never shows
          if (newTotalWeight <= 0.001 || newQty <= 0) {
            updatedProducts = updatedProducts.filter(p => String(p.id) !== String(prod.id))
            await deleteSupabaseRecord('products', prod.id)
          } else {
            updatedProducts[pIdx] = {
              ...prod,
              quantity: newQty,
              weight: newTotalWeight
            }
            await updateSupabaseRecord('products', prod.id, { quantity: newQty, weight: newTotalWeight })
          }
        }
      }

      // Exact columns present in the Supabase `sales` table
      const saleRecord = {
        id: String(Date.now() + Math.random()),
        billNo,
        billId,
        customerName: customerName || 'Walk-in',
        mobile: mobile || '',
        category: item.category || '',
        subcategory: item.subcategory || '',
        variant: item.variant || item.itemName || 'நகை',
        weight: item.gWt || item.totalWeight || item.nettWt || 0,
        quantity: item.quantity || 1,
        totalAmount: item.totalAmount || item.mc || 0,
        discountAmount: item.discountAmount || 0,
        total: item.total || item.mc || 0,
        date
      }

      newSales.push(saleRecord)
      await insertSupabaseRecord('sales', saleRecord)
    }

    // If only Kacha was billed with no new items, still log a sales entry so it shows in history
    if (cartItems.length === 0 && kachaItems.length > 0) {
      const kachaTotalWt = kachaItems.reduce((s, k) => s + parseFloat(k.gWt || 0), 0)
      const kachaSaleRecord = {
        id: String(Date.now() + Math.random()),
        billNo,
        billId,
        customerName: customerName || 'Walk-in',
        mobile: mobile || '',
        category: 'கச்சா',
        subcategory: 'KACHA',
        variant: kachaItems.map(k => k.itemName || 'KACHA').join(', '),
        weight: parseFloat(kachaTotalWt.toFixed(3)),
        quantity: kachaItems.length,
        totalAmount: settlement?.netSettlementAmount || 0,
        discountAmount: 0,
        total: settlement?.netSettlementAmount || 0,
        date
      }
      newSales.push(kachaSaleRecord)
      await insertSupabaseRecord('sales', kachaSaleRecord)
    }

    setProducts(updatedProducts)
    localStorage.setItem('eagle_wholesale_production_v2_products', JSON.stringify(updatedProducts))
    
    const updatedSales = [...newSales, ...soldItems]
    setSoldItems(updatedSales)
    localStorage.setItem('eagle_wholesale_production_v2_sales', JSON.stringify(updatedSales))

    // Store extra bill metadata (full items, kacha, rates, settlement) locally for bill preview/restore
    try {
      const metaKey = 'eagle_wholesale_bill_meta_v1'
      const existingMeta = JSON.parse(localStorage.getItem(metaKey) || '{}')
      existingMeta[billId] = { items: cartItems, kachaItems, goldRate, silverRate, settlement, date }
      const keys = Object.keys(existingMeta)
      if (keys.length > 200) {
        keys.slice(0, keys.length - 200).forEach(k => delete existingMeta[k])
      }
      localStorage.setItem(metaKey, JSON.stringify(existingMeta))
    } catch {
      // Ignore storage quota errors for optional metadata cache
    }

    return {
      billNo,
      billId,
      customerName: customerName || 'Walk-in',
      mobile: mobile || '',
      items: cartItems,
      kachaItems: kachaItems,
      date,
      goldRate,
      silverRate,
      settlement
    }
  })

  // ── Auth gates ─────────────────────────────────────────────────────────────
  if (!user) {
    if (showSignup) return <Signup onBack={() => setShowSignup(false)} onSignupSuccess={() => setShowSignup(false)} />
    return <Login onLogin={handleLogin} onShowSignup={() => setShowSignup(true)} />
  }

  // ── Pages (Cleaned & Streamlined: Old Buyback and Service Log removed) ─────
  const pages = {
    dashboard:   <Dashboard      products={products}   sales={soldItems}  setActiveTab={setActiveTab} />,
    stock:       <StockDashboard products={products}   onDelete={deleteProduct} role={user?.role} />,
    add:         <AddStock       onAddProduct={addProduct} />,
    sell:        <SellDashboard  products={products}   processSale={processSale} />,
    sold:        <SoldItems      soldItems={soldItems} onDeleteSale={deleteSale} onPurgeSales={purgeSalesByDateRange} />,
  }

  const currentPage = pages[activeTab] || pages.dashboard

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        role={user?.role || 'admin'}
        isOpen={isSidebarOpen}
        syncState={syncState}
        onClose={() => setIsSidebarOpen(false)}
      />
      <div className="app-content">
        <Header
          username={user?.name || 'Admin'}
          onLogout={handleLogout}
          onMenuClick={() => setIsSidebarOpen(true)}
        />
        <main className="container animate-fade-in">
          {currentPage}
        </main>
      </div>
    </div>
  )
}
