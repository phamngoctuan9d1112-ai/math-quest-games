"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import {
  Activity, Coins, Crown, Download,
  RefreshCw, Search, ShieldCheck, Sparkles, Users, X, Zap,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const EVENT_LIMIT = 500;
const LEDGER_LIMIT = 300;
type Tab = "overview" | "players" | "economy" | "activity";
type Player = {
  id: string; display_name?: string | null; nickname?: string | null;
  xp?: number | null; coins?: number | null; streak?: number | null;
  created_at?: string | null; avatar?: string | null;
};
type LedgerEntry = {
  id: string; user_id: string; actor_user_id: string | null;
  currency: "xp" | "coins"; delta: number; balance_after: number;
  source: string; reason: string | null; created_at: string;
};
type EventRow = { id: string; user_id: string; event_type: string; world_id: number | null; created_at: string };

const number = (n: unknown) => Number(n || 0).toLocaleString("vi-VN");
const date = (s?: string | null) => s ? new Date(s).toLocaleString("vi-VN") : "Chưa có dữ liệu";

function StatCard({ label, value, note, icon: Icon, tone }: {
  label: string; value: string; note: string; icon: React.ElementType; tone: string;
}) {
  return <div className="rounded-2xl border border-white/10 bg-[#111c31] p-5 shadow-lg shadow-black/10">
    <div className="flex items-center justify-between"><span className="text-sm text-slate-400">{label}</span><span className={`rounded-xl p-2 ${tone}`}><Icon size={19}/></span></div>
    <div className="mt-4 text-3xl font-black tracking-tight text-white">{value}</div>
    <div className="mt-1 text-xs text-slate-500">{note}</div>
  </div>;
}

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const [players, setPlayers] = useState<Player[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Player | null>(null);
  const [currency, setCurrency] = useState<"xp" | "coins">("xp");
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true); setError("");
    const [p, e, l] = await Promise.all([
      supabase.from("profiles").select("id,display_name,nickname,xp,coins,streak,created_at,avatar").order("xp", { ascending: false }).limit(1000),
      supabase.from("player_events").select("id,user_id,event_type,world_id,created_at").order("created_at", { ascending: false }).limit(EVENT_LIMIT),
      supabase.from("economy_ledger").select("id,user_id,actor_user_id,currency,delta,balance_after,source,reason,created_at").order("created_at", { ascending: false }).limit(LEDGER_LIMIT),
    ]);
    const failure = p.error || e.error || l.error;
    if (failure) setError(failure.message);
    setPlayers((p.data || []) as Player[]);
    setEvents((e.data || []) as EventRow[]);
    setLedger((l.data || []) as LedgerEntry[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { if (active) { setAuthorized(false); setChecking(false); } return; }
      const { data, error: authError } = await supabase.rpc("is_admin");
      if (active) { setAuthorized(!authError && data === true); setChecking(false); }
    })();
    return () => { active = false; };
  }, []);
  useEffect(() => { if (authorized) void loadData(); }, [authorized, loadData]);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return players;
    return players.filter(p => `${p.display_name || ""} ${p.nickname || ""} ${p.id}`.toLowerCase().includes(q));
  }, [players, search]);
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const activeToday = new Set(events.filter(e => new Date(e.created_at) >= todayStart).map(e => e.user_id)).size;
  const totalXP = players.reduce((s, p) => s + Number(p.xp || 0), 0);
  const totalCoins = players.reduce((s, p) => s + Number(p.coins || 0), 0);
  const worldData = useMemo(() => {
    const counts = new Map<number, number>();
    events.forEach(e => { if (e.event_type === "world_complete" && e.world_id) counts.set(e.world_id, (counts.get(e.world_id) || 0) + 1); });
    return [...counts.entries()].sort((a,b) => a[0]-b[0]).map(([world, count]) => ({ world: `W${world}`, count }));
  }, [events]);
  const activityData = useMemo(() => {
    const days = new Map<string, number>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      days.set(d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }), 0);
    }
    events.forEach(e => { const key = new Date(e.created_at).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }); if (days.has(key)) days.set(key, (days.get(key) || 0) + 1); });
    return [...days].map(([day, count]) => ({ day, count }));
  }, [events]);

  async function adjustBalance() {
    if (!selected) return;
    const amount = Number(delta);
    if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 100000) { setNotice("Số lượng phải là số nguyên khác 0, tối đa 100.000."); return; }
    if (reason.trim().length < 5) { setNotice("Hãy nhập lý do ít nhất 5 ký tự."); return; }
    const label = currency === "xp" ? "XP" : "Coin";
    if (!window.confirm(`${amount > 0 ? "Cộng" : "Trừ"} ${Math.abs(amount).toLocaleString("vi-VN")} ${label} cho ${selected.nickname || selected.display_name || selected.id}?`)) return;
    setSaving(true); setNotice("");
    const { data, error: rpcError } = await supabase.rpc("admin_adjust_balance", {
      p_user_id: selected.id, p_currency: currency, p_delta: amount, p_reason: reason.trim(),
    });
    setSaving(false);
    if (rpcError || !data?.success) { setNotice(rpcError?.message || "Không thể cập nhật số dư."); return; }
    setNotice(`Đã cập nhật thành công. Số dư mới: ${number(data.balance)} ${label}.`);
    setDelta(""); setReason("");
    await loadData();
    setSelected(current => current ? { ...current, [currency]: data.balance } : current);
  }

  function exportPlayers() {
    const rows = [["id", "display_name", "nickname", "xp", "coins", "streak"], ...filteredPlayers.map(p => [p.id, p.display_name || "", p.nickname || "", p.xp || 0, p.coins || 0, p.streak || 0])];
    const csv = rows.map(row => row.map(v => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "math-quest-players.csv"; a.click(); URL.revokeObjectURL(url);
  }

  if (checking) return <div className="min-h-screen bg-[#080f1e] grid place-items-center text-slate-300">Đang xác thực quyền quản trị...</div>;
  if (!authorized) return <div className="min-h-screen bg-[#080f1e] grid place-items-center p-6 text-white"><div className="max-w-md rounded-3xl border border-red-400/20 bg-[#111c31] p-8 text-center"><ShieldCheck className="mx-auto mb-4 text-red-400" size={42}/><h1 className="text-2xl font-black">Không có quyền truy cập</h1><p className="mt-2 text-slate-400">Tài khoản này không nằm trong danh sách quản trị Math Quest.</p></div></div>;

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "overview", label: "Tổng quan", icon: Activity }, { id: "players", label: "Người chơi", icon: Users }, { id: "economy", label: "Kinh tế game", icon: Coins }, { id: "activity", label: "Hoạt động", icon: Zap },
  ];

  return <main className="min-h-screen bg-[#080f1e] text-slate-100">
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#0b1425] p-5 lg:flex lg:flex-col">
        <div className="flex items-center gap-3 px-2 py-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500"><Crown size={22}/></div><div><div className="font-black tracking-wide">MATH QUEST</div><div className="text-xs text-slate-500">CONTROL CENTER</div></div></div>
        <div className="mt-10 text-[10px] font-bold uppercase tracking-[.2em] text-slate-600">Quản trị</div>
        <nav className="mt-3 space-y-1">{tabs.map(item => <button key={item.id} onClick={() => setTab(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${tab === item.id ? "bg-violet-500/15 text-violet-200 ring-1 ring-violet-400/20" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}><item.icon size={18}/>{item.label}</button>)}</nav>
        <div className="mt-auto rounded-2xl border border-emerald-400/15 bg-emerald-400/5 p-4"><div className="flex items-center gap-2 text-sm font-bold text-emerald-300"><ShieldCheck size={16}/> Bảo vệ quản trị</div><p className="mt-2 text-xs leading-5 text-slate-500">Quyền được xác thực bằng Supabase RPC và RLS.</p></div>
      </aside>
      <section className="min-w-0 flex-1 p-4 sm:p-7 lg:p-9">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><div className="text-xs font-bold uppercase tracking-[.22em] text-violet-300">Math Quest / Admin</div><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{tabs.find(t => t.id === tab)?.label}</h1><p className="mt-1 text-sm text-slate-500">Trung tâm điều hành và giám sát hệ thống học tập.</p></div><div className="flex gap-2"><button onClick={() => void loadData()} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm hover:bg-white/10"><RefreshCw size={16}/> Làm mới</button><button onClick={exportPlayers} className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold hover:bg-violet-500"><Download size={16}/> Xuất CSV</button></div></header>
        <div className="mb-6 flex gap-2 overflow-x-auto lg:hidden">{tabs.map(item => <button key={item.id} onClick={() => setTab(item.id)} className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm ${tab === item.id ? "bg-violet-600 text-white" : "bg-white/5 text-slate-400"}`}>{item.label}</button>)}</div>
        {error && <div className="mb-5 rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-200">Không tải được một phần dữ liệu: {error}. Hãy chạy migration `20261213_admin_economy.sql` nếu bảng ledger chưa tồn tại.</div>}
        {notice && <div className="mb-5 rounded-xl border border-sky-400/20 bg-sky-400/10 p-3 text-sm text-sky-200">{notice}</div>}
        {loading ? <div className="rounded-2xl border border-white/10 bg-[#111c31] p-10 text-center text-slate-400">Đang tải dữ liệu...</div> : <>
          {tab === "overview" && <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Tổng người chơi" value={number(players.length)} note="Hồ sơ đã tải (tối đa 1.000)" icon={Users} tone="bg-blue-400/10 text-blue-300"/><StatCard label="Tổng XP" value={number(totalXP)} note="Tổng số dư trong hồ sơ đã tải" icon={Sparkles} tone="bg-amber-400/10 text-amber-300"/><StatCard label="Tổng Coin" value={number(totalCoins)} note="Tổng số dư trong hồ sơ đã tải" icon={Coins} tone="bg-yellow-400/10 text-yellow-300"/><StatCard label="Hoạt động hôm nay" value={number(activeToday)} note="Người có event từ 00:00 hôm nay" icon={Activity} tone="bg-emerald-400/10 text-emerald-300"/></div>
            <div className="mt-6 grid gap-5 xl:grid-cols-2"><div className="rounded-2xl border border-white/10 bg-[#111c31] p-5"><h2 className="font-bold">Hoạt động 7 ngày gần nhất</h2><p className="mt-1 text-xs text-slate-500">Số event được ghi nhận, không đồng nghĩa số phiên đăng nhập.</p><div className="mt-5 h-64"><ResponsiveContainer width="100%" height="100%"><AreaChart data={activityData}><defs><linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={.35}/><stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#ffffff12" vertical={false}/><XAxis dataKey="day" stroke="#64748b" tickLine={false}/><YAxis stroke="#64748b" allowDecimals={false} tickLine={false}/><Tooltip contentStyle={{ background: "#101a2d", border: "1px solid #334155", borderRadius: 12 }}/><Area type="monotone" dataKey="count" name="Số hoạt động" stroke="#a78bfa" fill="url(#activityFill)" strokeWidth={2}/></AreaChart></ResponsiveContainer></div></div><div className="rounded-2xl border border-white/10 bg-[#111c31] p-5"><h2 className="font-bold">World được hoàn thành</h2><p className="mt-1 text-xs text-slate-500">Dựa trên event world_complete đã ghi nhận.</p><div className="mt-5 h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={worldData}><CartesianGrid stroke="#ffffff12" vertical={false}/><XAxis dataKey="world" stroke="#64748b"/><YAxis stroke="#64748b" allowDecimals={false}/><Tooltip contentStyle={{ background: "#101a2d", border: "1px solid #334155", borderRadius: 12 }}/><Bar dataKey="count" name="Lượt hoàn thành" fill="#38bdf8" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></div></div>
          </>}
          {tab === "players" && <div className="rounded-2xl border border-white/10 bg-[#111c31] p-5"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Danh sách người chơi</h2><p className="mt-1 text-xs text-slate-500">Chọn người chơi để xem số dư hoặc điều chỉnh có kiểm toán.</p></div><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm tên hoặc UUID..." className="w-full rounded-xl border border-white/10 bg-[#0a1323] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-violet-400 sm:w-80"/></div></div><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="text-xs uppercase tracking-wider text-slate-500"><tr><th className="pb-3">Người chơi</th><th className="pb-3">XP</th><th className="pb-3">Coin</th><th className="pb-3">Streak</th><th className="pb-3">Thao tác</th></tr></thead><tbody>{filteredPlayers.map(p => <tr key={p.id} className="border-t border-white/5"><td className="py-4"><div className="font-semibold">{p.nickname || p.display_name || "Người chơi"}</div><div className="mt-1 max-w-[260px] truncate text-[11px] text-slate-500">{p.id}</div></td><td className="py-4 font-bold text-amber-300">{number(p.xp)}</td><td className="py-4 font-bold text-yellow-300">{number(p.coins)}</td><td className="py-4 text-slate-300">🔥 {number(p.streak)}</td><td className="py-4"><button onClick={() => { setSelected(p); setNotice(""); }} className="rounded-lg border border-violet-400/20 bg-violet-500/10 px-3 py-2 text-xs font-bold text-violet-200 hover:bg-violet-500/20">Quản lý số dư</button></td></tr>)}</tbody></table>{filteredPlayers.length === 0 && <p className="py-10 text-center text-slate-500">Không tìm thấy người chơi.</p>}</div></div>}
          {tab === "economy" && <div className="rounded-2xl border border-white/10 bg-[#111c31] p-5"><h2 className="text-xl font-bold">Lịch sử XP & Coin</h2><p className="mt-1 text-xs text-slate-500">Các điều chỉnh quản trị được ghi vào Reward Ledger.</p><div className="mt-5 space-y-2">{ledger.map(row => <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-[#0b1527] p-4"><div className="min-w-0"><div className="font-semibold">{row.currency === "xp" ? "⭐ XP" : "🪙 Coin"} <span className="ml-2 text-xs text-slate-500">{row.source}</span></div><div className="mt-1 text-xs text-slate-500">Người chơi: {row.user_id} · {date(row.created_at)}</div>{row.reason && <div className="mt-1 text-xs text-slate-400">Lý do: {row.reason}</div>}</div><div className={`font-black ${row.delta > 0 ? "text-emerald-300" : "text-rose-300"}`}>{row.delta > 0 ? "+" : ""}{number(row.delta)}<div className="text-right text-[10px] font-normal text-slate-500">Số dư: {number(row.balance_after)}</div></div></div>)}{ledger.length === 0 && <p className="py-10 text-center text-slate-500">Chưa có giao dịch trong ledger. Các giao dịch cũ chưa được tự động nhập ngược.</p>}</div></div>}
          {tab === "activity" && <div className="rounded-2xl border border-white/10 bg-[#111c31] p-5"><h2 className="text-xl font-bold">Nhật ký hoạt động</h2><p className="mt-1 text-xs text-slate-500">Tối đa {EVENT_LIMIT} sự kiện mới nhất.</p><div className="mt-5 space-y-2">{events.map(e => <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0b1527] p-3"><div><div className="font-semibold">{e.event_type.replaceAll("_", " ")}</div><div className="mt-1 text-[11px] text-slate-500">{e.user_id}{e.world_id ? ` · World ${e.world_id}` : ""}</div></div><time className="text-xs text-slate-500">{date(e.created_at)}</time></div>)}</div></div>}
        </>}
      </section>
    </div>
    {selected && <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}><div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#111c31] p-6 shadow-2xl"><div className="flex items-start justify-between"><div><div className="text-xs font-bold uppercase tracking-widest text-violet-300">Điều chỉnh có kiểm toán</div><h2 className="mt-2 text-xl font-black">{selected.nickname || selected.display_name || "Người chơi"}</h2><p className="mt-1 break-all text-[11px] text-slate-500">{selected.id}</p></div><button onClick={() => setSelected(null)} className="rounded-lg p-2 text-slate-400 hover:bg-white/10"><X size={18}/></button></div><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-[#0a1323] p-4"><div className="text-xs text-slate-500">XP hiện tại</div><div className="mt-1 text-2xl font-black text-amber-300">{number(selected.xp)}</div></div><div className="rounded-xl bg-[#0a1323] p-4"><div className="text-xs text-slate-500">Coin hiện tại</div><div className="mt-1 text-2xl font-black text-yellow-300">{number(selected.coins)}</div></div></div><label className="mt-5 block text-sm font-semibold">Loại số dư</label><select value={currency} onChange={e => setCurrency(e.target.value as "xp" | "coins")} className="mt-2 w-full rounded-xl border border-white/10 bg-[#0a1323] p-3"><option value="xp">XP</option><option value="coins">Coin</option></select><label className="mt-4 block text-sm font-semibold">Số lượng (+ cộng, - trừ)</label><input type="number" value={delta} onChange={e => setDelta(e.target.value)} placeholder="Ví dụ: 100 hoặc -50" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0a1323] p-3 outline-none focus:border-violet-400"/><label className="mt-4 block text-sm font-semibold">Lý do bắt buộc</label><textarea value={reason} onChange={e => setReason(e.target.value)} rows={3} maxLength={300} placeholder="Ví dụ: Bù thưởng do lỗi nhiệm vụ..." className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-[#0a1323] p-3 outline-none focus:border-violet-400"/><button disabled={saving} onClick={() => void adjustBalance()} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 font-bold hover:bg-violet-500 disabled:opacity-50">{saving ? "Đang xử lý..." : "Xác nhận điều chỉnh"}</button><p className="mt-3 text-center text-[11px] leading-5 text-slate-500">Thao tác được kiểm tra quyền tại database và ghi vào Economy Ledger + Admin Audit Log.</p></div></div>}
  </main>;
}
