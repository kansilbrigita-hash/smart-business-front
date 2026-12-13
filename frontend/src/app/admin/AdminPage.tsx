"use client";

import { FormEvent, useEffect, useState } from "react";
import { LuArrowRight, LuBoxes, LuChartNoAxesCombined, LuChevronRight, LuLayoutDashboard, LuLogOut, LuPackage, LuPackagePlus, LuPlus, LuReceipt, LuShoppingBasket, LuSparkles, LuTruck, LuTriangleAlert, LuWalletCards } from "react-icons/lu";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");
type Product = { id: number; name: string; sku?: string; barcode?: string; stock: number | string; minimum_stock: number | string; unit: string; sale_unit: string; sale_unit_quantity: number | string; selling_price: number | string; category?: { name: string } | null; supplier?: { name: string } | null };
type Supplier = { id: number; name: string; contact_person?: string; phone?: string; email?: string; products_count?: number };

const nav = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LuLayoutDashboard, section: "dashboard" },
  { label: "Inventory", href: "/admin/inventory", icon: LuBoxes, section: "inventory" },
  { label: "Tambah product", href: "/admin/products/new", icon: LuPackagePlus, section: "product-create" },
  { label: "Supplier", href: "/admin/suppliers", icon: LuTruck, section: "suppliers" },
  { label: "Tambah supplier", href: "/admin/suppliers/new", icon: LuTruck, section: "supplier-create" },
];
const money = (value: number | string) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value) || 0);
const stockNumber = (value: number | string) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 }).format(Number(value) || 0);

export default function AdminPage({ section }: { section: string }) {
  const [token, setToken] = useState("");
  const [data, setData] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("smart-business-token");
    if (!saved) { window.location.replace("/"); return; }
    setToken(saved);
    fetch(`${API}/me`, { headers: { Accept: "application/json", Authorization: `Bearer ${saved}` } })
      .then(async r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(body => { if (body.user?.role !== "admin") { window.location.replace(body.user?.role === "owner" ? "/owner/dashboard" : "/kasir"); return; } load(saved); })
      .catch(() => { localStorage.removeItem("smart-business-token"); window.location.replace("/"); });
  }, [section]);

  async function load(auth: string, search = "") {
    setError("");
    try {
      const headers = { Accept: "application/json", Authorization: `Bearer ${auth}` };
      const params = search ? `?search=${encodeURIComponent(search)}` : "";
      const endpoint = section === "dashboard" ? "/admin/dashboard" : section === "inventory" || section === "product-create" ? `/admin/products${params}` : section === "suppliers" || section === "supplier-create" ? `/admin/suppliers${params}` : "";
      if (endpoint) { const r = await fetch(`${API}${endpoint}`, { headers }); const body = await r.json(); if (!r.ok) throw new Error(body.message || "Gagal memuat data."); setData(body); }
      if (section === "product-create") {
        const [c, s] = await Promise.all([fetch(`${API}/admin/categories`, { headers }), fetch(`${API}/admin/suppliers`, { headers })]);
        setCategories((await c.json()).categories || []); setSuppliers((await s.json()).data || []);
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Gagal memuat data."); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; setBusy(true); setError(""); setNotice("");
    const raw = Object.fromEntries(new FormData(form).entries());
    const payload = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v === "" ? null : v]));
    try {
      const endpoint = section === "product-create" ? "/admin/products" : "/admin/suppliers";
      const r = await fetch(`${API}${endpoint}`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) });
      const body = await r.json(); if (!r.ok) throw new Error(body.message || "Data belum berhasil disimpan.");
      setNotice(body.message || "Berhasil disimpan."); form.reset();
    } catch (e) { setError(e instanceof Error ? e.message : "Data belum berhasil disimpan."); }
    finally { setBusy(false); }
  }

  const titles: Record<string, string> = { dashboard: "Dashboard", inventory: "Inventory", "product-create": "Tambah product", suppliers: "Supplier", "supplier-create": "Tambah supplier" };
  return <main className="admin-app"><aside className="admin-sidebar"><a className="admin-brand" href="/kasir"><span><LuSparkles /></span><b>tokokita<small>SMART POS</small></b></a><div className="sidebar-label">MENU ADMIN</div>{nav.map(({ label, href, icon: Icon, section: navSection }) => <a key={href} href={href} className={`nav-item ${navSection === section ? "nav-active" : ""}`}><span><Icon size={18} strokeWidth={1.8} /></span>{label}</a>)}<a className="nav-item admin-cashier-link" href="/kasir"><span><LuShoppingBasket size={18} strokeWidth={1.8} /></span> Kasir</a><button className="admin-logout" onClick={() => { localStorage.removeItem("smart-business-token"); localStorage.removeItem("smart-business-user"); window.location.replace("/"); }}><LuLogOut size={16} strokeWidth={1.8} />Keluar dari akun</button></aside>
    <section className="admin-main"><header className="admin-topbar"><div className="breadcrumb">Admin <LuChevronRight size={14} /><strong>{titles[section]}</strong></div><a className="admin-open-cashier" href="/kasir">Buka kasir <LuArrowRight size={15} /></a></header><div className="admin-content"><div className="admin-heading"><div><div className="eyebrow">TOKOKITA · ADMINISTRASI</div><h1>{titles[section]}</h1><p>{section === "dashboard" ? "Ringkasan aktivitas dan kondisi tokomu hari ini." : section === "inventory" ? "Pantau jumlah stok produk yang tersedia." : section === "suppliers" ? "Daftar pemasok yang terhubung dengan produk." : "Lengkapi informasi untuk menyimpan data baru."}</p></div>{section === "inventory" && <a className="admin-primary" href="/admin/products/new"><LuPlus size={16} />Tambah product</a>}{section === "suppliers" && <a className="admin-primary" href="/admin/suppliers/new"><LuPlus size={16} />Tambah supplier</a>}</div>
      {error && <div className="admin-error">{error}</div>}{notice && <div className="admin-notice">{notice}</div>}
      {section === "dashboard" && data?.stats && <><div className="admin-stats">{[{label:"Produk aktif",value:data.stats.product_count,Icon:LuPackage},{label:"Stok menipis",value:data.stats.low_stock_count,Icon:LuTriangleAlert},{label:"Supplier aktif",value:data.stats.supplier_count,Icon:LuTruck},{label:"Transaksi hari ini",value:data.stats.sales_today,Icon:LuReceipt},{label:"Pendapatan hari ini",value:money(data.stats.revenue_today),Icon:LuWalletCards},{label:"Barang terjual hari ini",value:data.stats.items_sold_today,Icon:LuChartNoAxesCombined}].map(({label,value,Icon}) => <article className="admin-stat" key={label}><span>{label}</span><div><strong>{value}</strong><i><Icon size={19} strokeWidth={1.8} /></i></div></article>)}</div><div className="admin-card"><h2>Pergerakan stok terbaru</h2><div className="admin-table-wrap"><table><thead><tr><th>Produk</th><th>Pergerakan</th><th>Perubahan stok</th><th>Waktu</th></tr></thead><tbody>{(data.recent_stock_movements || []).map((m: any) => <tr key={m.id}><td>{m.product?.name || "Produk dihapus"}</td><td>{m.movement_type === "sale" ? "Barang keluar · transaksi kasir" : m.movement_type}</td><td>{stockNumber(m.stock_before)} → {stockNumber(m.stock_after)} {m.product?.unit}</td><td>{new Date(m.created_at).toLocaleString("id-ID")}</td></tr>)}</tbody></table>{!data.recent_stock_movements?.length && <p className="admin-empty">Belum ada pergerakan stok.</p>}</div></div></>}
      {section === "inventory" && <div className="admin-card"><div className="admin-card-head"><h2>Daftar inventory</h2><input className="admin-search" placeholder="Cari produk…" value={query} onChange={e => { setQuery(e.target.value); void load(token, e.target.value); }} /></div><div className="admin-table-wrap"><table><thead><tr><th>Produk</th><th>SKU / Barcode</th><th>Kategori</th><th>Supplier</th><th>Stok</th><th>Harga jual / satuan jual</th></tr></thead><tbody>{(data?.data || []).map((p: Product) => <tr key={p.id}><td><strong>{p.name}</strong></td><td>{p.sku || p.barcode || "—"}</td><td>{p.category?.name || "—"}</td><td>{p.supplier?.name || "—"}</td><td><span className={`stock-status ${Number(p.stock) <= Number(p.minimum_stock) ? "stock-status-low" : ""}`}>{stockNumber(p.stock)} {p.unit}</span></td><td>{money(p.selling_price)} / {p.sale_unit || p.unit}</td></tr>)}</tbody></table>{data && !data.data?.length && <p className="admin-empty">Produk tidak ditemukan.</p>}</div></div>}
      {section === "suppliers" && <div className="admin-card"><div className="admin-card-head"><h2>Daftar supplier</h2><input className="admin-search" placeholder="Cari supplier…" value={query} onChange={e => { setQuery(e.target.value); void load(token, e.target.value); }} /></div><div className="admin-table-wrap"><table><thead><tr><th>Nama supplier</th><th>Kontak</th><th>Telepon</th><th>Email</th><th>Jumlah produk</th></tr></thead><tbody>{(data?.data || []).map((s: Supplier) => <tr key={s.id}><td><strong>{s.name}</strong></td><td>{s.contact_person || "—"}</td><td>{s.phone || "—"}</td><td>{s.email || "—"}</td><td>{s.products_count || 0}</td></tr>)}</tbody></table>{data && !data.data?.length && <p className="admin-empty">Belum ada supplier.</p>}</div></div>}
      {section === "product-create" && <form className="admin-card admin-form" onSubmit={submit}><label>Nama product<input name="name" required maxLength={150} /></label><div className="admin-form-grid"><label>Kategori<select name="category_id" defaultValue=""><option value="">Pilih kategori</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Supplier<select name="supplier_id" defaultValue=""><option value="">Pilih supplier</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>SKU<input name="sku" /></label><label>Barcode<input name="barcode" /></label><label>Satuan stok<input name="unit" required placeholder="kg, pcs, botol" /></label><label>Stok awal<input name="stock" type="number" min="0" step="0.001" required /></label><label>Satuan jual<input name="sale_unit" required placeholder="0,5 kg, pcs, botol" /></label><label>Isi per satuan jual<input name="sale_unit_quantity" type="number" min="0.001" step="0.001" defaultValue="1" required /></label><label>Stok minimum<input name="minimum_stock" type="number" min="0" step="0.001" required /></label><label>Harga beli per satuan stok (Rp)<input name="purchase_price" type="number" min="0" step="1" required /></label><label>Harga jual per satuan jual (Rp)<input name="selling_price" type="number" min="0" step="1" required /></label></div><label>Deskripsi<textarea name="description" rows={3} /></label><button className="admin-primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan product"}</button></form>}
      {section === "supplier-create" && <form className="admin-card admin-form" onSubmit={submit}><div className="admin-form-grid"><label>Nama supplier<input name="name" required maxLength={150} /></label><label>Nama kontak<input name="contact_person" /></label><label>Nomor telepon<input name="phone" /></label><label>Email<input name="email" type="email" /></label></div><label>Alamat<textarea name="address" rows={3} /></label><label>Catatan<textarea name="notes" rows={3} /></label><button className="admin-primary" disabled={busy}>{busy ? "Menyimpan…" : "Simpan supplier"}</button></form>}
    </div></section></main>;
}
