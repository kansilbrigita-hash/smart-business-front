"use client";

import { useEffect, useState, type FormEvent } from "react";
import { LuArrowRight, LuBadgeDollarSign, LuChartNoAxesCombined, LuChevronRight, LuCircleAlert, LuLayoutDashboard, LuLogOut, LuPackage, LuReceipt, LuWalletCards, LuUpload } from "react-icons/lu";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");
const nav = [
  { label: "Dashboard", href: "/owner/dashboard", section: "dashboard", Icon: LuLayoutDashboard },
  { label: "Laporan Laba Rugi (P&L)", href: "/owner/profit-loss", section: "profit-loss", Icon: LuChartNoAxesCombined },
  { label: "Beban Operasional", href: "/owner/expenses", section: "expenses", Icon: LuReceipt },
  { label: "Laporan Arus Kas", href: "/owner/cash-flow", section: "cash-flow", Icon: LuWalletCards },
];
const rupiah = (value: number | string | null | undefined) => value == null ? "Belum dicatat" : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value) || 0);
export default function OwnerPage({ section }: { section: string }) {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [todayDate, setTodayDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [expenseMonth, setExpenseMonth] = useState("");
  const [expenseRows, setExpenseRows] = useState<any[]>([]);
  const [expenseTotal, setExpenseTotal] = useState(0);
  const [expenseMessage, setExpenseMessage] = useState("");
  const [expenseError, setExpenseError] = useState("");
  const [expenseSaving, setExpenseSaving] = useState(false);
  const [expenseCategory, setExpenseCategory] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expensePayment, setExpensePayment] = useState("cash");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseReceipt, setExpenseReceipt] = useState<File | null>(null);
  const title: Record<string, string> = { dashboard: "Dashboard Owner", "profit-loss": "Laporan Laba Rugi (P&L)", expenses: "Beban Operasional", "cash-flow": "Laporan Arus Kas" };

  useEffect(() => {
    const now = new Date();
    const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Makassar", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    const datePart = (type: string) => dateParts.find(part => part.type === type)?.value || "";
    const currentDate = `${datePart("year")}-${datePart("month")}-${datePart("day")}`;
    const startOfMonth = `${datePart("year")}-${datePart("month")}-01`;
    const initialFrom = from || startOfMonth;
    const initialTo = to || currentDate;
    const initialMonth = expenseMonth || currentDate.slice(0, 7);
    setTodayDate(currentDate);
    setFrom(initialFrom);
    setTo(initialTo);
    setExpenseMonth(initialMonth);
    setExpenseDate(value => value || currentDate);
    const token = localStorage.getItem("smart-business-token");
    if (!token) { window.location.replace("/"); return; }
    fetch(`${API}/me`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` } })
      .then(async r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(body => { if (body.user?.role !== "owner") { window.location.replace(body.user?.role === "admin" ? "/admin/dashboard" : "/kasir"); return; } void load(token, { from: initialFrom, to: initialTo, month: initialMonth }); })
      .catch(() => { localStorage.removeItem("smart-business-token"); window.location.replace("/"); });
  }, [section]);

  async function load(token = localStorage.getItem("smart-business-token") || "", dates = { from, to, month: expenseMonth }) {
    setLoading(true); setError("");
    if (section === "expenses") {
      try {
        const response = await fetch(`${API}/owner/expenses?month=${encodeURIComponent(dates.month)}`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` } });
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Riwayat pengeluaran tidak berhasil dimuat.");
        setExpenseRows(body.expenses || []); setExpenseTotal(Number(body.total) || 0);
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Riwayat pengeluaran tidak berhasil dimuat."); }
      finally { setLoading(false); }
      return;
    }
    const report = section === "dashboard" ? "dashboard" : section;
    const params = new URLSearchParams({ from: dates.from, to: dates.to });
    try {
      const response = await fetch(`${API}/owner/reports/${report}?${params}`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` } });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Laporan tidak berhasil dimuat.");
      setData(body);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Laporan tidak berhasil dimuat."); }
    finally { setLoading(false); }
  }

  const notes: string[] = data?.notes || [];
  async function saveExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const formElement = event.currentTarget; setExpenseError(""); setExpenseMessage(""); setExpenseSaving(true);
    const token = localStorage.getItem("smart-business-token") || "";
    const form = new FormData();
    form.set("category", expenseCategory); form.set("expense_date", expenseDate); form.set("amount", expenseAmount);
    form.set("payment_method", expensePayment); form.set("description", expenseDescription);
    if (expenseReceipt) form.set("receipt", expenseReceipt);
    try {
      const response = await fetch(`${API}/owner/expenses`, { method: "POST", headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, body: form });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || Object.values(body.errors || {}).flat().join(" ") || "Pengeluaran gagal disimpan.");
      formElement.reset();
      setExpenseMessage("Pengeluaran berhasil dicatat."); setExpenseCategory(""); setExpenseAmount(""); setExpenseDescription(""); setExpenseReceipt(null);
      if (expenseDate.slice(0, 7) === expenseMonth) await load(token, { from, to, month: expenseMonth });
    } catch (cause) { setExpenseError(cause instanceof Error ? cause.message : "Pengeluaran gagal disimpan."); }
    finally { setExpenseSaving(false); }
  }
  return <main className="owner-app"><aside className="owner-sidebar"><a className="owner-brand" href="/owner/dashboard"><span><LuBadgeDollarSign /></span><b>tokokita<small>SMART POS</small></b></a><div className="sidebar-label">MENU OWNER</div>{nav.map(({ label, href, section: navSection, Icon }) => <a key={href} href={href} className={`nav-item ${section === navSection ? "nav-active" : ""}`}><span><Icon size={18} strokeWidth={1.8} /></span>{label}</a>)}<button className="owner-logout" onClick={() => { localStorage.removeItem("smart-business-token"); localStorage.removeItem("smart-business-user"); window.location.replace("/"); }}><LuLogOut size={16} />Keluar dari akun</button></aside>
    <section className="owner-main"><header className="owner-topbar"><div className="breadcrumb">Owner <LuChevronRight size={14} /><strong>{title[section]}</strong></div><a href="/kasir" className="owner-cashier-link">Buka kasir <LuArrowRight size={15} /></a></header><div className="owner-content"><div className="owner-heading"><div><div className="eyebrow">TOKOKITA · LAPORAN USAHA</div><h1>{title[section]}</h1><p>{section === "dashboard" ? "Ringkasan kinerja keuangan dan usaha." : section === "profit-loss" ? "Pendapatan, HPP, dan beban operasional." : section === "expenses" ? "Catat dan tinjau pengeluaran operasional toko." : section === "balance-sheet" ? "Posisi aset yang dapat dihitung dari data saat ini." : "Arus kas masuk penjualan yang tercatat."}</p></div></div>
      {section === "expenses" && <>
        <form className="owner-period" onSubmit={e => { e.preventDefault(); void load(); }}><label>Pilih bulan riwayat<input type="month" value={expenseMonth} onChange={e => setExpenseMonth(e.target.value)} /></label><button className="owner-primary">Tampilkan riwayat</button></form>
        <article className="owner-expense-total"><span>{expenseMonth === todayDate.slice(0, 7) ? "Total pengeluaran bulan ini" : "Total pengeluaran bulan terpilih"}</span><strong>{rupiah(expenseTotal)}</strong></article>
        <form className="owner-card owner-expense-form" onSubmit={saveExpense}><h2>Catat pengeluaran</h2><div className="owner-expense-fields">
          <label>Nama kategori pengeluaran<input required maxLength={150} value={expenseCategory} onChange={e => setExpenseCategory(e.target.value)} placeholder="Contoh: Listrik" /></label>
          <label>Tanggal pengeluaran<input required type="date" value={expenseDate} onChange={e => setExpenseDate(e.target.value)} /></label>
          <label>Jumlah pengeluaran (Rp)<input required min="1" type="number" step="1" value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} placeholder="0" /></label>
          <label>Metode pembayaran<select value={expensePayment} onChange={e => setExpensePayment(e.target.value)}><option value="cash">Tunai</option><option value="bank_transfer">Transfer bank</option><option value="qris">QRIS</option></select></label>
          <label className="owner-expense-wide">Keterangan<textarea maxLength={2000} value={expenseDescription} onChange={e => setExpenseDescription(e.target.value)} placeholder="Catatan tambahan (opsional)" /></label>
          <label className="owner-expense-wide owner-upload">Bukti pengeluaran (foto)<span><LuUpload size={17} />{expenseReceipt ? expenseReceipt.name : "Pilih foto bukti"}<input required type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setExpenseReceipt(e.target.files?.[0] || null)} /></span></label>
        </div>{expenseError && <p className="owner-error">{expenseError}</p>}{expenseMessage && <p className="owner-success">{expenseMessage}</p>}<button className="owner-primary" disabled={expenseSaving}>{expenseSaving ? "Menyimpan…" : "Simpan pengeluaran"}</button></form>
        <div className="owner-card"><div className="owner-card-title"><div><h2>Riwayat pengeluaran</h2><p>{expenseRows.length} pengeluaran pada {expenseMonth || "bulan terpilih"}</p></div></div><div className="owner-expense-history">{expenseRows.length ? expenseRows.map(expense => <article className="owner-expense-item" key={expense.id}><div className="owner-expense-item-main"><strong>{expense.category}</strong><span>{expense.expense_date} · {({cash:"Tunai",bank_transfer:"Transfer bank",qris:"QRIS"} as Record<string,string>)[expense.payment_method] || expense.payment_method}</span>{expense.description && <p>{expense.description}</p>}</div><strong className="owner-expense-amount">{rupiah(expense.amount)}</strong>{expense.receipt_url && <a href={expense.receipt_url} target="_blank" rel="noreferrer">Lihat bukti</a>}</article>) : <p className="owner-empty">Belum ada pengeluaran pada bulan ini.</p>}</div></div>
      </>}
      {section !== "dashboard" && section !== "expenses" && <form className="owner-period" onSubmit={e => { e.preventDefault(); void load(); }}><label>Dari<input type="date" value={from} max={to} onChange={e => setFrom(e.target.value)} /></label><label>Sampai<input type="date" value={to} min={from} onChange={e => setTo(e.target.value)} /></label><button className="owner-primary">Tampilkan laporan</button></form>}
      {error && <div className="owner-error">{error}</div>}{loading && !data && <div className="owner-card owner-loading">Memuat laporan…</div>}
      {section === "dashboard" && data?.stats && <><div className="owner-report-grid">{[{label:"Pendapatan hari ini",value:rupiah(data.stats.revenue_today),Icon:LuReceipt},{label:"Transaksi hari ini",value:data.stats.sales_today,Icon:LuChartNoAxesCombined},{label:"Pendapatan bulan ini",value:rupiah(data.stats.revenue_month),Icon:LuWalletCards},{label:"Estimasi laba kotor bulan ini",value:rupiah(data.stats.estimated_gross_profit_month),Icon:LuBadgeDollarSign},{label:"Pengeluaran bulan ini",value:rupiah(data.stats.operating_expenses_month),Icon:LuReceipt},{label:"Nilai stok pada harga beli",value:rupiah(data.stats.inventory_at_purchase_cost),Icon:LuPackage}].map(({label,value,Icon}) => <article className="owner-metric" key={label}><span>{label}</span><div><strong>{value}</strong><i><Icon size={19} /></i></div></article>)}</div><NoteBox notes={notes} /></>}
      {section === "profit-loss" && data && <><div className="owner-card"><div className="owner-card-title"><div><h2>Laporan laba rugi</h2><p>Periode {data.period.from} sampai {data.period.to}</p></div></div><div className="owner-statement">
        <StatementSection title="Pendapatan" />
        <StatementRow label="Pendapatan penjualan" amount={rupiah(data.revenue)} />
        <StatementRow label="Diskon dan retur penjualan" amount={rupiah(data.sales_discounts_and_returns ?? 0)} />
        <StatementRow label="Total pendapatan bersih" amount={rupiah(data.net_revenue ?? data.revenue)} strong />
        <StatementSection title="Harga Pokok Penjualan (HPP)" />
        <StatementRow label="Harga pokok barang terjual" amount={rupiah(data.estimated_cogs)} />
        <StatementRow label="Laba kotor" amount={rupiah(data.gross_profit)} strong />
        <StatementSection title="Beban operasional" />
        {(data.operating_expenses?.categories || []).map((item: { category: string; amount: number | string }) => <StatementRow key={item.category} label={item.category} amount={rupiah(item.amount)} />)}
        <StatementRow label="Total beban operasional" amount={rupiah(data.operating_expenses?.amount ?? 0)} strong />
        <StatementRow label="Laba bersih sementara" amount={rupiah(data.net_profit_before_untracked_expenses)} strong prominent />
      </div></div><NoteBox notes={notes.length ? notes : ["Belum memperhitungkan pajak dan komponen lain yang belum dicatat."]} /></>}
      {section === "cash-flow" && data && <><div className="owner-card"><div className="owner-card-title"><div><h2>Arus kas tercatat</h2><p>Periode {data.period.from} sampai {data.period.to}</p></div></div><div className="owner-statement"><StatementRow label="Kas masuk dari pembayaran penjualan" amount={rupiah(data.operating.inflow)} /><StatementRow label="Kas keluar operasional tercatat" amount={rupiah(data.operating.outflow)} /><StatementRow label="Aktivitas investasi" amount="Belum dicatat" /><StatementRow label="Aktivitas pendanaan" amount="Belum dicatat" /><StatementRow label="Kas masuk penjualan yang tercatat" amount={rupiah(data.net_recorded_sales_cash_inflow)} strong /></div></div><NoteBox notes={notes} /></>}
    </div></section></main>;
}

function StatementRow({ label, amount, strong = false, prominent = false }: { label: string; amount: string; strong?: boolean; prominent?: boolean }) { return <div className={`owner-statement-row ${strong ? "owner-statement-strong" : ""} ${prominent ? "owner-statement-prominent" : ""}`}><span>{label}</span><strong>{amount}</strong></div>; }
function StatementSection({ title }: { title: string }) { return <h3 className="owner-statement-section">{title}</h3>; }
function NoteBox({ notes }: { notes: string[] }) { return <aside className="owner-note"><LuCircleAlert size={18} /><div><strong>Catatan data laporan</strong>{notes.map((note, i) => <p key={i}>{note}</p>)}</div></aside>; }
