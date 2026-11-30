import React, { useState, useEffect, useCallback } from 'react'
import Login          from './components/Login'
import Signup         from './components/Signup'
import Sidebar        from './components/Sidebar'
import Header         from './components/Header'
import AddStock       from './components/AddStock'
import SellDashboard  from './components/SellDashboard'
import Dashboard      from './components/Dashboard'
import SoldItems      from './components/SoldItems'
import StockDashboard from './components/StockDashboard'
import { fetchSupabaseData, insertSupabaseRecord, updateSupabaseRecord, deleteSupabaseRecord } from './supabaseClient'

export default function App() {
  // ── Auth (Always require Login when opening the website) ───────────────────
  const [user, setUser]                 = useState(null)
  const [showSignup, setShowSignup]     = useState(false)
  const [activeTab, setActiveTab]       = useState('dashboard')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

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
  const syncFromCloud = useCallback(async () => {
    try {
      const [dbProducts, dbSales] = await Promise.all([
        fetchSupabaseData('products'),
        fetchSupabaseData('sales')
      ])

      if (Array.isArray(dbProducts)) {
        setProducts(dbProducts)
        localStorage.setItem('eagle_wholesale_production_v2_products', JSON.stringify(dbProducts))
      }
      if (Array.isArray(dbSales)) {
        setSoldItems(dbSales)
        localStorage.setItem('eagle_wholesale_production_v2_sales', JSON.stringify(dbSales))
      }
    } catch (err) {
      console.warn('Realtime sync exception:', err)
    }
  }, [])

  useEffect(() => {
    // Initial fetch on mount
    syncFromCloud()

    // Real-time synchronization every 1.5 seconds across all open devices
    const interval = setInterval(syncFromCloud, 1500)

    // Immediate sync on window focus and visibility change
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromCloud()
      }
    }

    window.addEventListener('focus', syncFromCloud)
    window.addEventListener('visibilitychange', handleVisibility)

    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', syncFromCloud)
      window.removeEventListener('visibilitychange', handleVisibility)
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
  const addProduct = async (newProduct) => {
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

      const updatedProd = {
        ...existing,
        variant: canonicalVariant(existing.variant),
        detail: canonicalDetail(existing.detail),
        quantity: updatedQty,
        weight: updatedWeight
      }

      const updated = currentList.map(p => String(p.id) === String(existing.id) ? updatedProd : p)
      setProducts(updated)
      localStorage.setItem('eagle_wholesale_production_v2_products', JSON.stringify(updated))
      await updateSupabaseRecord('products', existing.id, {
        variant: updatedProd.variant,
        detail: updatedProd.detail,
        quantity: updatedQty,
        weight: updatedWeight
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
  }

  const deleteProduct = async (id) => {
    const updated = products.filter(p => String(p.id) !== String(id))
    setProducts(updated)
    localStorage.setItem('eagle_wholesale_production_v2_products', JSON.stringify(updated))
    await deleteSupabaseRecord('products', id)
  }

  // ── Sale Delete (with Instant Automatic Stock Restoration to Inventory) ───
  const deleteSale = async (identifier) => {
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

    // 2. Synchronously restore stock into products state & localStorage
    let updatedProducts = [...products]
    let existingIdx = -1

    // Match by productId if available
    if (sale.productId) {
      existingIdx = updatedProducts.findIndex(p => String(p.id) === String(sale.productId))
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
      const updatedQty = (parseInt(existing.quantity) || 0) + restoreQty
      const updatedWeight = parseFloat(((parseFloat(existing.weight) || 0) + restoreWeight).toFixed(3))

      const updatedProd = {
        ...existing,
        quantity: updatedQty,
        weight: updatedWeight
      }
      updatedProducts[existingIdx] = updatedProd

      // Background cloud update
      updateSupabaseRecord('products', existing.id, { quantity: updatedQty, weight: updatedWeight }).catch(console.warn)
    } else {
      // Product not found in active stock -> Re-create it in products
      const newProd = {
        id: String(Date.now()),
        category: sale.category || 'பொது',
        subcategory: sale.subcategory || '',
        variant: canonicalVariant(sale.variant),
        detail: canonicalDetail(sale.detail || ''),
        quantity: restoreQty,
        weight: restoreWeight,
        createdAt: new Date().toISOString()
      }
      updatedProducts = [newProd, ...updatedProducts]

      // Background cloud insert
      insertSupabaseRecord('products', newProd).catch(console.warn)
    }

    // Save restored products to state & localStorage
    setProducts(updatedProducts)
    localStorage.setItem('eagle_wholesale_production_v2_products', JSON.stringify(updatedProducts))

    // 3. Remove sale record from soldItems state & localStorage immediately
    const updatedSales = soldItems.filter(s => 
      String(s.id) !== String(sale.id) && String(s.billId) !== String(identifier)
    )
    setSoldItems(updatedSales)
    localStorage.setItem('eagle_wholesale_production_v2_sales', JSON.stringify(updatedSales))

    // Background cloud delete
    deleteSupabaseRecord('sales', sale.id).catch(console.warn)

    return {
      success: true,
      variant: sale.variant,
      restoredQty: restoreQty,
      restoredWeight: restoreWeight,
      billId: sale.billId
    }
  }

  // ── Purge / Clear Old Bills in Date Range ──────────────────────────────────
  const purgeSalesByDateRange = async (startDate, endDate) => {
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
      deleteSupabaseRecord('sales', s.id).catch(console.warn)
    }

    return {
      deletedCount: salesToDelete.length
    }
  }

  // ── Professional Wholesale Estimate Sale Processing ────────────────────────
  const processSale = async (salePayload) => {
    // Support both new object payload and legacy argument shapes
    const isObject = typeof salePayload === 'object' && salePayload !== null && !Array.isArray(salePayload)
    const customerName = isObject ? (salePayload.customerName || 'வாடிக்கையாளர்') : arguments[0]
    const mobile       = isObject ? (salePayload.mobile || '') : arguments[1]
    const cartItems    = isObject ? (salePayload.cartItems || []) : arguments[2]
    const kachaItems   = isObject ? (salePayload.kachaItems || []) : []
    const silverRate   = isObject ? (salePayload.silverRate || '') : arguments[4]
    const goldRate     = isObject ? (salePayload.goldRate || '') : arguments[3]
    const settlement   = isObject ? (salePayload.settlement || {}) : {}

    const billNo = String(Math.floor(100 + Math.random() * 900))
    const billId = `ESW-${billNo}`
    const date = new Date().toISOString()

    const updatedProducts = [...products]
    const newSales = []

    for (const item of cartItems) {
      if (item.productId) {
        const pIdx = updatedProducts.findIndex(p => String(p.id) === String(item.productId))
        if (pIdx !== -1) {
          const prod = updatedProducts[pIdx]
          const soldQty = item.quantity || 1
          const soldWeight = item.gWt || item.totalWeight || 0
          
          const currentTotalWeight = prod.weight || 0
          const newTotalWeight = Math.max(0, currentTotalWeight - soldWeight)
          
          let newQty
          if (prod.category === 'கொடி') {
            newQty = newTotalWeight > 0.001 ? 1 : 0
          } else {
            newQty = Math.max(0, prod.quantity - soldQty)
          }
          
          updatedProducts[pIdx] = {
            ...prod,
            quantity: newQty,
            weight: newTotalWeight
          }

          // Update in Supabase
          await updateSupabaseRecord('products', prod.id, { quantity: newQty, weight: newTotalWeight })
        }
      }

      const saleRecord = {
        id: String(Date.now() + Math.random()),
        productId: item.productId || '',
        billNo,
        billId,
        customerName: customerName || 'வாடிக்கையாளர்',
        mobile: mobile || '',
        category: item.category || '',
        subcategory: item.subcategory || '',
        variant: item.variant || item.itemName || 'நகை',
        detail: item.detail || '',
        weight: item.gWt || item.totalWeight || item.nettWt || 0,
        quantity: item.quantity || 1,
        gWt: item.gWt || 0,
        cNo: item.cNo || 0,
        cWt: item.cWt || 0,
        tcWt: item.tcWt || 0,
        nettWt: item.nettWt || 0,
        touch: item.touch || 0,
        pureWt: item.pureWt || 0,
        mc: item.mc || 0,
        totalAmount: item.totalAmount || item.mc || 0,
        discountAmount: item.discountAmount || 0,
        total: item.total || item.mc || 0,
        date
      }

      newSales.push(saleRecord)
      await insertSupabaseRecord('sales', saleRecord)
    }

    setProducts(updatedProducts)
    localStorage.setItem('eagle_wholesale_production_v2_products', JSON.stringify(updatedProducts))
    
    const updatedSales = [...newSales, ...soldItems]
    setSoldItems(updatedSales)
    localStorage.setItem('eagle_wholesale_production_v2_sales', JSON.stringify(updatedSales))

    return {
      billNo,
      billId,
      customerName: customerName || 'வாடிக்கையாளர்',
      mobile: mobile || '',
      items: cartItems,
      kachaItems: kachaItems,
      date,
      goldRate,
      silverRate,
      settlement
    }
  }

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
