"use client";

import { FormEvent, KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { IScannerControls } from "@zxing/browser";

type Product = { id: number; name: string; barcode: string | null; sku: string | null; unit: string; sale_unit: string; sale_unit_quantity: string | number; selling_price: string | number; stock: string | number; category?: { id: number; name: string } | null };
type Category = { id: number; name: string };
type CartItem = { product: Product; quantity: number };
type ApiPage = { data: Product[]; current_page: number; last_page: number };
const API = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");
const rupiah = (value: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
const money = (value: string | number) => Number(value) || 0;
const saleUnitQuantity = (product: Product) => money(product.sale_unit_quantity) || 1;
const availableSaleQuantity = (product: Product) => money(product.stock) / saleUnitQuantity(product);
const iconPaths: Record<string, string> = {
  bag: "M6 7h12l1 14H5L6 7Zm3 0a3 3 0 0 1 6 0", search: "m20 20-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0", scan: "M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3M4 16v3a1 1 0 0 0 1 1h3m8 0h3a1 1 0 0 0 1-1v-3M4 12h16", plus: "M12 5v14m-7-7h14", minus: "M5 12h14", close: "M18 6 6 18M6 6l12 12", trash: "M3 6h18m-2 0-1 14H6L5 6m3 0V4h8v2m-7 4v6m4-6v6", camera: "M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9m-6-5 2-2h5v5l-2 2m-8 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm8-10v7", receipt: "M4 3v18l3-2 3 2 2-2 3 2 2-2 3 2V3l-3 2-2-2-3 2-3-2-2 2-3-2Zm4 6h8m-8 4h8", chevron: "m9 18 6-6-6-6", box: "m12 3 9 5-9 5-9-5 9-5Zm-9 5v8l9 5 9-5V8m-9 5v8", spark: "m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 12 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z", wifi: "M5 12.5a10 10 0 0 1 14 0M2 9a15 15 0 0 1 20 0m-14 7a5 5 0 0 1 8 0m-4 4h.01", user: "M20 21a8 8 0 0 0-16 0m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", check: "m5 12 4 4L19 6", tag: "m20 13-7 7-10-10V3h7l10 10ZM7 7h.01", alert: "M12 9v4m0 4h.01M10 3h4l8 17H2L10 3Z",
};
function Icon({ name, size = 20 }: { name: string; size?: number }) { return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={iconPaths[name] || iconPaths.box} /></svg>; }

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [quantityDrafts, setQuantityDrafts] = useState<Record<number, string>>({});
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [token, setToken] = useState("");
  const [loggedInName, setLoggedInName] = useState("");
  const [loggedInRole, setLoggedInRole] = useState("");
  const [today, setToday] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState("");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [amountPaid, setAmountPaid] = useState("");
  const [discount, setDiscount] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{ invoice_number: string; total: number; change: number } | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerControlsRef = useRef<IScannerControls | null>(null);
  const scannedRef = useRef(false);
  const scannerRequestRef = useRef(0);
  const cartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setToday(new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date()));
    const saved = localStorage.getItem("smart-business-token");
    if (!saved) { window.location.replace("/"); return; }
    setToken(saved);
    fetch(`${API}/me`, { headers: { Accept: "application/json", Authorization: `Bearer ${saved}` } })
      .then(async (response) => { if (!response.ok) throw new Error("Sesi login sudah berakhir."); return response.json(); })
      .then((body) => { if (body.user?.role === "owner") { window.location.replace("/owner/dashboard"); return; } setLoggedInName(body.user?.name || "Kasir"); setLoggedInRole(body.user?.role || "kasir"); localStorage.setItem("smart-business-user", JSON.stringify(body.user)); })
      .catch(() => { localStorage.removeItem("smart-business-token"); localStorage.removeItem("smart-business-user"); window.location.replace("/"); });
  }, []);
  useEffect(() => { if (!notice) return; const timeout = setTimeout(() => setNotice(""), 3200); return () => clearTimeout(timeout); }, [notice]);
  useEffect(() => () => { scannerRequestRef.current += 1; scannerControlsRef.current?.stop(); }, []);

  const headers = useCallback(() => ({ Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }), [token]);
  const loadProducts = useCallback(async (search: string, nextPage: number, selectedCategory = categoryId) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(nextPage) }); if (search.trim()) params.set("search", search.trim());
      const response = await fetch(`${API}/pos/products?${params}`, { headers: headers() });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || (response.status === 401 ? "Masuk untuk melihat produk." : "Gagal memuat produk."));
      const result = body as ApiPage;
      setProducts(selectedCategory === "all" ? result.data : result.data.filter((product) => String(product.category?.id) === selectedCategory));
      setLastPage(result.last_page || 1); setPage(result.current_page || nextPage);
    } catch (error) { setProducts([]); if (error instanceof Error) { setNotice(error.message); if (!token) setLoginOpen(true); } }
    finally { setLoading(false); }
  }, [categoryId, headers, token]);

  useEffect(() => { const timer = setTimeout(() => { void loadProducts(query, 1, categoryId); }, 250); return () => clearTimeout(timer); }, [query, categoryId, token, loadProducts]);
  useEffect(() => { let cancelled = false; fetch(`${API}/pos/categories`, { headers: headers() }).then(async (r) => { if (!r.ok) return null; return r.json(); }).then((result) => { if (!cancelled && result?.categories) setCategories(result.categories); }).catch(() => undefined); return () => { cancelled = true; }; }, [headers, token]);

  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + money(item.product.selling_price) * item.quantity, 0), [cart]);
  const discountValue = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const total = Math.max(0, subtotal - discountValue);
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  function addToCart(product: Product) {
    if (availableSaleQuantity(product) <= 0) { setNotice("Stok produk ini sedang habis."); return; }
    setCart((current) => { const found = current.find((item) => item.product.id === product.id); if (found) return current.map((item) => item.product.id === product.id ? { ...item, quantity: Math.min(item.quantity + 1, availableSaleQuantity(product)) } : item); return [...current, { product, quantity: Math.min(1, availableSaleQuantity(product)) }]; });
    setNotice(`${product.name} ditambahkan ke keranjang`);
  }

  function updateQuantity(id: number, delta: number) { setCart((current) => current.map((item) => item.product.id === id ? { ...item, quantity: Math.min(Math.max(item.quantity + delta, 0), availableSaleQuantity(item.product)) } : item).filter((item) => item.quantity > 0)); }

  function commitQuantity(id: number, value: string) {
    const quantity = Number(value);
    setQuantityDrafts((current) => { const next = { ...current }; delete next[id]; return next; });
    if (!Number.isFinite(quantity) || quantity <= 0) return;
    setCart((current) => current.map((item) => item.product.id === id ? { ...item, quantity: Math.min(quantity, availableSaleQuantity(item.product)) } : item));
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoginBusy(true); setLoginError(""); const form = new FormData(event.currentTarget);
    try { const response = await fetch(`${API}/login`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify({ username: form.get("username"), password: form.get("password") }) }); const body = await response.json(); if (!response.ok) throw new Error(body.message || "Username atau kata sandi belum cocok."); localStorage.setItem("smart-business-token", body.token); localStorage.setItem("smart-business-user", JSON.stringify(body.user)); if (body.user?.role === "owner") { window.location.assign("/owner/dashboard"); return; } if (body.user?.role === "admin") { window.location.assign("/admin/dashboard"); return; } setToken(body.token); setLoggedInName(body.user?.name || "Kasir"); setLoggedInRole(body.user?.role || "kasir"); setLoginOpen(false); setNotice("Berhasil masuk. Produk sedang dimuat."); }
    catch (error) { setLoginError(error instanceof Error ? error.message : "Tidak dapat masuk ke server."); } finally { setLoginBusy(false); }
  }

  async function logout() {
    try { await fetch(`${API}/logout`, { method: "POST", headers: headers() }); } catch { /* Clear the local session even if the API is unavailable. */ }
    localStorage.removeItem("smart-business-token");
    localStorage.removeItem("smart-business-user");
    window.location.replace("/");
  }

  async function addByBarcode(barcode: string) {
    if (!barcode.trim()) return;
    try { const response = await fetch(`${API}/pos/products/barcode?barcode=${encodeURIComponent(barcode.trim())}`, { headers: headers() }); const body = await response.json(); if (!response.ok) throw new Error(body.message || "Barcode tidak ditemukan."); addToCart(body.product as Product); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Barcode tidak ditemukan."); }
  }

  async function startScanner() {
    const requestId = ++scannerRequestRef.current;
    setScannerError("");
    setScannerOpen(true);
    scannedRef.current = false;

    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerError("Browser belum memberi akses kamera. Buka aplikasi lewat localhost atau HTTPS.");
      return;
    }

    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (requestId !== scannerRequestRef.current) return;
      if (!videoRef.current) throw new Error("Tampilan kamera belum siap. Coba buka pemindai lagi.");

      const reader = new BrowserMultiFormatReader();
      const controls = await reader.decodeFromConstraints(
        { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } },
        videoRef.current,
        (result) => {
          const barcode = result?.getText();
          if (barcode && !scannedRef.current) {
            scannedRef.current = true;
            scannerControlsRef.current?.stop();
            scannerControlsRef.current = null;
            setScannerOpen(false);
            void addByBarcode(barcode);
          }
        },
      );
      if (requestId !== scannerRequestRef.current) { controls.stop(); return; }
      scannerControlsRef.current = controls;
      if (scannedRef.current) { controls.stop(); scannerControlsRef.current = null; }
    } catch (error) {
      if (requestId !== scannerRequestRef.current) return;
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        setScannerError("Izin kamera ditolak. Izinkan kamera di pengaturan browser, lalu coba lagi.");
      } else if (error instanceof DOMException && (error.name === "NotFoundError" || error.name === "DevicesNotFoundError")) {
        setScannerError("Kamera tidak ditemukan. Sambungkan kamera atau masukkan barcode secara manual.");
      } else {
        setScannerError(error instanceof Error ? error.message : "Kamera tidak bisa dibuka. Periksa izin kamera browser.");
      }
    }
  }

  function stopScanner() {
    scannerRequestRef.current += 1;
    scannerControlsRef.current?.stop();
    scannerControlsRef.current = null;
    setScannerOpen(false);
  }

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    try { const response = await fetch(`${API}/pos/checkout`, { method: "POST", headers: { ...headers(), "Content-Type": "application/json" }, body: JSON.stringify({ items: cart.map((item) => ({ product_id: item.product.id, quantity: item.quantity })), discount: discountValue, payment_method: paymentMethod, amount_paid: Math.max(0, Number(amountPaid) || 0) }) }); const body = await response.json(); if (!response.ok) throw new Error(body.message || "Transaksi belum berhasil diproses."); setReceipt({ invoice_number: body.sale.invoice_number, total: body.sale.total, change: body.sale.change }); setCart([]); setDiscount(""); setAmountPaid(""); setPaymentOpen(false); void loadProducts(query, page); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Transaksi belum berhasil diproses."); } finally { setBusy(false); }
  }

  function handleSearchKey(event: KeyboardEvent<HTMLInputElement>) { if (event.key === "Enter" && query.trim()) { event.preventDefault(); void addByBarcode(query); setQuery(""); } }

  return <main className="pos-app">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark"><Icon name="bag" size={21} /></span><span>toko<span className="brand-accent">kita</span><small>SMART POS</small></span></a>
      <div className="sidebar-label">MENU UTAMA</div>{loggedInRole === "admin" ? <><a href="/admin/dashboard" className="nav-item"><span><Icon name="spark" size={18} /></span> Dashboard</a><a href="/admin/inventory" className="nav-item"><span><Icon name="box" size={18} /></span> Inventory</a><a href="/admin/products/new" className="nav-item"><span><Icon name="plus" size={18} /></span> Tambah product</a><a href="/admin/suppliers" className="nav-item"><span><Icon name="user" size={18} /></span> Supplier</a><a href="/admin/suppliers/new" className="nav-item"><span><Icon name="plus" size={18} /></span> Tambah supplier</a><a href="/kasir" className="nav-item nav-active"><span><Icon name="bag" size={18} /></span> Kasir</a></> : <a href="#kasir" className="nav-item nav-active"><span><Icon name="bag" size={18} /></span> Kasir <b><Icon name="chevron" size={15} /></b></a>}
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Icon name="spark" size={18} /></div><strong>Butuh bantuan?</strong><p>Tim kami siap membantu tokomu.</p><a href="mailto:bantuan@tokokita.id">Hubungi kami <Icon name="chevron" size={13} /></a></div><button className="profile" onClick={() => void logout()} title="Keluar dari akun"><span className="avatar">{loggedInName ? loggedInName.slice(0, 1).toUpperCase() : <Icon name="user" size={18} />}</span><span><strong>{loggedInName || "Kasir"}</strong><small>{loggedInRole ? `Role ${loggedInRole} · Keluar` : "Masuk ke akun"}</small></span><Icon name="chevron" size={15} /></button></div>
    </aside>
    <section className="main-column" id="kasir">
      <header className="topbar"><div className="breadcrumb">Penjualan <Icon name="chevron" size={14} /><strong>Kasir</strong></div><div className="topbar-right"><span className="open-status"><i /> Toko buka</span><span className="top-separator" /><span className="date-label"><span className="date-icon">▦</span>{today || "Memuat tanggal…"}</span><button className="top-avatar" onClick={() => setLoginOpen(true)} aria-label="Buka akun">{loggedInName ? loggedInName.slice(0, 1).toUpperCase() : "K"}</button></div></header>
      <div className="workspace"><div className="welcome-row"><div><div className="eyebrow">KASIR TOKO</div><h1>Selamat pagi, {loggedInName ? loggedInName.split(" ")[0] : "Kasir"} <span>✳</span></h1><p>Siap melayani pelanggan hari ini?</p></div><button className="scan-button" onClick={() => void startScanner()}><Icon name="scan" size={17} /> Scan barcode</button></div>
        <div className="search-row"><label className="search-box"><Icon name="search" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={handleSearchKey} placeholder="Cari nama produk atau scan barcode…" aria-label="Cari produk atau barcode" /><kbd>↵</kbd></label><button className="quick-scan" onClick={() => void startScanner()}><Icon name="camera" size={19} /></button></div>
        <div className="section-heading"><div><h2>Pilih produk</h2><span className="product-count">{loading ? "Memuat produk…" : `${products.length} produk`}</span></div><button className="sort-button" onClick={() => void loadProducts(query, page)}>↻ &nbsp;Segarkan</button></div>
        <div className="category-list"><button className={`category-chip ${categoryId === "all" ? "selected" : ""}`} onClick={() => setCategoryId("all")}>Semua produk</button>{categories.map((category) => <button key={category.id} className={`category-chip ${categoryId === String(category.id) ? "selected" : ""}`} onClick={() => setCategoryId(String(category.id))}>{category.name}</button>)}</div>
        <div className="product-grid" id="produk">{loading && products.length === 0 ? <div className="empty-state"><span className="loader" />Memuat katalog produk…</div> : products.length ? products.map((product, index) => { const available = availableSaleQuantity(product); const low = available > 0 && available <= 5; const out = available <= 0; return <button className={`product-card product-tone-${index % 6}`} key={product.id} onClick={() => addToCart(product)} disabled={out}><div className="product-image"><span>{product.name.slice(0, 1).toUpperCase()}</span><div className="add-product"><Icon name="plus" size={17} /></div><i className="image-spark">✳</i></div><div className="product-info"><div className="product-category">{product.category?.name || "Produk"}</div><strong>{product.name}</strong><div className="product-bottom"><div><b>{rupiah(money(product.selling_price))}</b><small> / {product.sale_unit || product.unit}</small></div><span className={`stock-pill ${out ? "stock-out" : low ? "stock-low" : ""}`}>{out ? "Habis" : `Stok ${money(product.stock)} ${product.unit}`}</span></div></div></button>; }) : <div className="empty-state"><span className="empty-icon"><Icon name="box" size={26} /></span><strong>{query ? "Produk tidak ditemukan" : "Katalog produk masih kosong"}</strong><p>{query ? "Coba kata kunci lain atau cek barcode produk." : "Masuk ke akun untuk memuat produk dari database tokomu."}</p>{!token && <button className="text-action" onClick={() => setLoginOpen(true)}>Masuk ke akun <Icon name="chevron" size={14} /></button>}</div>}</div>
        {lastPage > 1 && <div className="pagination"><button onClick={() => void loadProducts(query, Math.max(page - 1, 1))} disabled={page === 1}>Sebelumnya</button><span>Halaman {page} dari {lastPage}</span><button onClick={() => void loadProducts(query, Math.min(page + 1, lastPage))} disabled={page === lastPage}>Berikutnya</button></div>}
      </div><footer className="workspace-footer"><span><span className="footer-logo">✳</span> Menjaga toko tetap berjalan <b>lebih mudah.</b></span><span>Versi 1.0.0</span></footer>
    </section>
    <aside className="cart-panel"><header className="cart-header"><div><div className="eyebrow">PENJUALAN BARU</div><h2>Keranjang <span className="cart-count">{itemCount}</span></h2></div><button className="clear-cart" onClick={() => setCart([])} disabled={!cart.length}>Kosongkan</button></header>
      <button className="customer-row" onClick={() => setNotice("Transaksi ini untuk pelanggan umum.")}><span className="customer-avatar"><Icon name="user" size={18} /></span><span><strong>Pelanggan umum</strong><small>Pelanggan tanpa data</small></span><Icon name="chevron" size={15} /></button>
      <div className="cart-items" ref={cartRef}>{cart.length ? cart.map(({ product, quantity }, index) => <div className="cart-item" key={product.id}><div className={`cart-thumb product-tone-${index % 6}`}><span>{product.name.slice(0, 1).toUpperCase()}</span></div><div className="cart-item-content"><strong>{product.name}</strong><small>{rupiah(money(product.selling_price))} / {product.sale_unit || product.unit}</small><div className="quantity-control"><button onClick={() => updateQuantity(product.id, -1)} aria-label={`Kurangi ${product.name}`}><Icon name="minus" size={13} /></button><input aria-label={`Jumlah ${product.name}`} type="number" min="0.001" max={availableSaleQuantity(product)} step="0.001" value={quantityDrafts[product.id] ?? quantity} onFocus={() => setQuantityDrafts((current) => ({ ...current, [product.id]: String(quantity) }))} onChange={(event) => setQuantityDrafts((current) => ({ ...current, [product.id]: event.target.value }))} onBlur={(event) => commitQuantity(product.id, event.target.value)} /><button onClick={() => updateQuantity(product.id, 1)} aria-label={`Tambah ${product.name}`} disabled={quantity >= availableSaleQuantity(product)}><Icon name="plus" size={13} /></button></div></div><div className="cart-item-right"><strong>{rupiah(money(product.selling_price) * quantity)}</strong><button className="remove-item" onClick={() => setCart((current) => current.filter((item) => item.product.id !== product.id))} aria-label={`Hapus ${product.name}`}><Icon name="trash" size={15} /></button></div></div>) : <div className="cart-empty"><div className="cart-empty-icon"><Icon name="bag" size={23} /></div><strong>Keranjang masih kosong</strong><p>Yuk, pilih produk untuk mulai transaksi.</p></div>}</div>
      <div className="cart-bottom"><div className="discount-row"><span><span className="discount-icon"><Icon name="tag" size={15} /></span>Diskon</span><span>{discountValue ? `− ${rupiah(discountValue)}` : <input id="discount-input" aria-label="Diskon transaksi" placeholder="Tambah diskon" type="number" min="0" value={discount} onChange={(event) => setDiscount(event.target.value)} />}</span></div><div className="summary-row"><span>Subtotal <small>({itemCount} item)</small></span><strong>{rupiah(subtotal)}</strong></div>{discountValue > 0 && <div className="summary-row discount-total"><span>Diskon</span><strong>− {rupiah(discountValue)}</strong></div>}<div className="summary-total"><span>Total pembayaran</span><strong>{rupiah(total)}</strong></div><div className="tax-note"><Icon name="check" size={13} /> Harga sudah termasuk pajak</div><button className="checkout-button" onClick={() => { setAmountPaid(String(total)); setPaymentOpen(true); }} disabled={!cart.length}><span>Proses pembayaran</span><Icon name="chevron" size={18} /></button><div className="payment-hints"><span>Bayar dengan</span><b className="cash-hint">▣ &nbsp;Tunai</b><b className="qris-hint">▦ &nbsp;QRIS</b><b className="transfer-hint">⇄ &nbsp;Transfer</b></div></div>
    </aside>
    {notice && <div className="toast"><span><Icon name="check" size={15} /></span>{notice}</div>}
    {loginOpen && <div className="overlay" onClick={() => setLoginOpen(false)}><section className="dialog login-dialog" onClick={(event) => event.stopPropagation()}><button className="dialog-close" onClick={() => setLoginOpen(false)} aria-label="Tutup"><Icon name="close" size={19} /></button><span className="dialog-icon"><Icon name="user" size={23} /></span><div className="eyebrow">SELAMAT DATANG</div><h2>Masuk ke tokomu</h2><p>Gunakan akun yang sudah terdaftar di Smart Business.</p><form onSubmit={handleLogin} className="form-stack"><label>Username<input required name="username" type="text" placeholder="Masukkan username" autoComplete="username" /></label><label>Kata sandi<input required name="password" type="password" placeholder="Masukkan kata sandi" autoComplete="current-password" /></label>{loginError && <p className="form-error">{loginError}</p>}<button className="checkout-button" disabled={loginBusy}>{loginBusy ? "Menghubungkan…" : "Masuk"}<Icon name="chevron" size={17} /></button></form><div className="api-hint"><Icon name="wifi" size={15} /> API: {API}</div></section></div>}
    {scannerOpen && <div className="overlay" onClick={stopScanner}><section className="dialog scanner-dialog" onClick={(event) => event.stopPropagation()}><button className="dialog-close" onClick={stopScanner} aria-label="Tutup"><Icon name="close" size={19} /></button><span className="dialog-icon"><Icon name="scan" size={23} /></span><div className="eyebrow">PEMINDAI PRODUK</div><h2>Scan barcode</h2><p>Arahkan barcode ke dalam bingkai kamera.</p>{scannerError ? <div className="camera-fallback"><span><Icon name="camera" size={22} /></span><strong>{scannerError}</strong><small>Kamu masih bisa memasukkan barcode secara manual.</small></div> : <div className="camera-frame"><video ref={videoRef} muted playsInline /><div className="scan-corners" /><div className="scan-line" /><span className="camera-tip">Posisikan barcode di sini</span></div>}<form className="manual-barcode" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); const barcode = String(data.get("barcode") || ""); void addByBarcode(barcode); if (scannerControlsRef.current) stopScanner(); event.currentTarget.reset(); }}><input name="barcode" placeholder="Ketik atau scan barcode di sini" autoFocus /><button aria-label="Cari barcode"><Icon name="search" size={18} /></button></form><div className="secure-note"><Icon name="check" size={13} /> Akses kamera hanya digunakan untuk membaca barcode.</div></section></div>}
    {paymentOpen && <div className="overlay" onClick={() => setPaymentOpen(false)}><section className="dialog payment-dialog" onClick={(event) => event.stopPropagation()}><button className="dialog-close" onClick={() => setPaymentOpen(false)} aria-label="Tutup"><Icon name="close" size={19} /></button><span className="dialog-icon"><Icon name="receipt" size={23} /></span><div className="eyebrow">SELESAIKAN TRANSAKSI</div><h2>Pembayaran</h2><p>Periksa total dan pilih metode pembayaran.</p><div className="payment-total"><span>Total yang harus dibayar</span><strong>{rupiah(total)}</strong></div><form onSubmit={checkout} className="form-stack"><label>Metode pembayaran<div className="payment-options">{[{ id: "cash", label: "Tunai", glyph: "▣" }, { id: "qris", label: "QRIS", glyph: "▦" }, { id: "transfer", label: "Transfer", glyph: "⇄" }].map((method) => <button type="button" key={method.id} onClick={() => setPaymentMethod(method.id)} className={`payment-option ${paymentMethod === method.id ? "payment-selected" : ""}`}><b>{method.glyph}</b>{method.label}</button>)}</div></label><label>Jumlah dibayar<input type="number" min={0} step="1" value={amountPaid} onChange={(event) => setAmountPaid(event.target.value)} required /></label>{Number(amountPaid) >= total && Number(amountPaid) > total && <div className="change-note">Kembalian <strong>{rupiah(Number(amountPaid) - total)}</strong></div>}<button className="checkout-button" disabled={busy || Number(amountPaid) < total}>{busy ? "Memproses transaksi…" : "Konfirmasi pembayaran"}<Icon name="chevron" size={17} /></button></form></section></div>}
    {receipt && <div className="overlay" onClick={() => setReceipt(null)}><section className="dialog success-dialog" onClick={(event) => event.stopPropagation()}><button className="dialog-close" onClick={() => setReceipt(null)} aria-label="Tutup"><Icon name="close" size={19} /></button><span className="success-badge"><Icon name="check" size={29} /></span><div className="eyebrow">TRANSAKSI SELESAI</div><h2>Pembayaran berhasil!</h2><p>Transaksi sudah tersimpan ke database.</p><div className="receipt-card"><span>Nomor invoice</span><strong>{receipt.invoice_number}</strong><span>Total pembayaran</span><strong>{rupiah(receipt.total)}</strong><span>Kembalian</span><strong>{rupiah(receipt.change)}</strong></div><button className="checkout-button" onClick={() => setReceipt(null)}>Selesai <Icon name="check" size={17} /></button></section></div>}
  </main>;
}
