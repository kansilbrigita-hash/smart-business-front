"use client";

import { FormEvent, useEffect, useState } from "react";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");

export default function LoginPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("smart-business-token")) {
      const user = JSON.parse(localStorage.getItem("smart-business-user") || "{}");
      window.location.replace(user.role === "owner" ? "/owner/dashboard" : user.role === "admin" ? "/admin/dashboard" : "/kasir");
    }
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`${API}/login`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Username atau password belum cocok.");
      localStorage.setItem("smart-business-token", body.token);
      localStorage.setItem("smart-business-user", JSON.stringify(body.user));
      window.location.assign(body.user?.role === "owner" ? "/owner/dashboard" : body.user?.role === "admin" ? "/admin/dashboard" : "/kasir");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "";
      setError(cause instanceof TypeError ? "Server backend belum bisa dijangkau. Pastikan backend berjalan di 127.0.0.1:8000." : message || "Tidak dapat terhubung ke server.");
      setBusy(false);
    }
  }

  return <main className="login-page">
    <section className="login-visual">
      <a className="login-brand" href="#"><span className="login-brand-mark">✳</span><span>tokokita<small>SMART POS</small></span></a>
      <div className="login-message"><span className="login-kicker"><i /> SISTEM KASIR TOKO</span><h1>Semua urusan<br />toko, jadi <em>lebih</em><br /><em>mudah.</em></h1><p>Kelola transaksi penjualan harian dengan cepat dan nyaman, dalam satu tempat.</p><div className="login-illustration"><div className="illustration-glow" /><div className="receipt receipt-back"><i /><i /><i /><i /></div><div className="receipt receipt-front"><b>tokokita</b><small>STRUK PEMBELIAN</small><span /><i /><i /><i /><div>TERIMA KASIH!</div></div><div className="illustration-coin">✳</div><div className="illustration-dot dot-one" /><div className="illustration-dot dot-two" /></div></div>
      <div className="login-visual-footer"><span>✳ &nbsp; Dibuat untuk bantu bisnis bertumbuh</span><span>01 — 03</span></div>
    </section>
    <section className="login-side"><div className="login-form-wrap"><div className="login-mobile-brand"><span className="login-brand-mark">✳</span><span>tokokita<small>SMART POS</small></span></div><div className="login-welcome"><span className="login-form-kicker">SELAMAT DATANG KEMBALI</span><h2>Masuk ke tokomu</h2><p>Masukkan akunmu untuk melanjutkan ke kasir.</p></div><form className="login-form" onSubmit={login}><label htmlFor="username">Username</label><div className="login-input"><span className="input-symbol">@</span><input id="username" name="username" type="text" autoComplete="username" placeholder="Masukkan username" required autoFocus /></div><div className="password-label"><label htmlFor="password">Password</label><a href="mailto:bantuan@tokokita.id">Butuh bantuan?</a></div><div className="login-input"><span className="input-symbol password-symbol">⌑</span><input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Masukkan password" required /><button type="button" className="show-password" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Sembunyikan" : "Lihat"}</button></div>{error && <div className="login-error">{error}</div>}<button className="login-submit" disabled={busy}><span>{busy ? "Sedang masuk…" : "Masuk"}</span><b>→</b></button></form><div className="login-secure"><span>◇</span> Akunmu terlindungi dan aman.</div></div><footer className="login-side-footer"><span>© 2026 Tokokita POS</span><a href="mailto:bantuan@tokokita.id">Pusat bantuan ↗</a></footer></section>
  </main>;
}
