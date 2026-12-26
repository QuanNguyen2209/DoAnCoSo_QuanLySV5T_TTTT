"use client";

// Tương tác trên tường vinh danh: thả tim + lời chúc mừng cho sinh viên đạt danh hiệu.
// Dùng ở khung chi tiết trong sảnh 3D (theme "dark") và ở danh sách 2D (theme "light").
import { useCallback, useEffect, useState } from "react";
import { Heart, Loader2, MessageCircleHeart, Send, Trash2 } from "lucide-react";
import api from "@/lib/axios";
import { useAuthStore } from "@/lib/authStore";

export interface InteractionCounts {
  luot_thich: number;
  so_loi_chuc: number;
  da_thich: boolean;
}

interface Wish {
  id: number;
  noi_dung: string;
  created_at: string;
  nguoi_gui: { id: number; ho_ten: string; avatar_url: string | null; role?: string } | null;
}

const MAX_LEN = 300;

const errorText = (err: unknown, fallback: string) => {
  const e = err as { response?: { data?: { error?: string } } };
  return e?.response?.data?.error || fallback;
};

const formatTime = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
};

const initials = (name: string) =>
  (name || "?").trim().split(/\s+/).map((w) => w[0]).slice(-2).join("").toUpperCase();

// ── Nút thả tim gọn (dùng trên thẻ sinh viên) ──────────────────────
export function LikeButton({
  studentId,
  liked,
  count,
  onChange,
  theme = "light",
  size = "md",
}: {
  studentId: number;
  liked: boolean;
  count: number;
  onChange?: (next: { da_thich: boolean; luot_thich: number }) => void;
  theme?: "light" | "dark";
  size?: "sm" | "md";
}) {
  const [busy, setBusy] = useState(false);
  const toggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    // Cập nhật ngay trên giao diện, sai thì trả lại như cũ
    onChange?.({ da_thich: !liked, luot_thich: Math.max(0, count + (liked ? -1 : 1)) });
    try {
      const res = await api.post(`/vinh-danh/${studentId}/thich`);
      onChange?.(res.data.data);
    } catch (err) {
      onChange?.({ da_thich: liked, luot_thich: count });
      alert(errorText(err, "Không thể thả tim lúc này."));
    } finally {
      setBusy(false);
    }
  };
  const base = size === "sm" ? "px-2 py-1 text-[11px] gap-1" : "px-3 py-1.5 text-xs gap-1.5";
  const look =
    theme === "dark"
      ? liked
        ? "bg-rose-500/25 border-rose-400/60 text-rose-200"
        : "bg-white/5 border-white/15 text-slate-200 hover:border-rose-400/60"
      : liked
        ? "bg-rose-50 border-rose-300 text-rose-600"
        : "bg-white border-slate-200 text-slate-600 hover:border-rose-300 hover:text-rose-500";
  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-pressed={liked}
      title={liked ? "Bỏ thích" : "Thả tim chúc mừng"}
      className={`inline-flex items-center rounded-full border font-bold transition-all active:scale-95 ${base} ${look}`}
    >
      <Heart className={size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4"} fill={liked ? "currentColor" : "none"} />
      {count}
    </button>
  );
}

// ── Khối đầy đủ: tim + danh sách lời chúc + ô gửi lời chúc ──────────
export default function HonorInteractions({
  studentId,
  studentName,
  theme = "light",
  onCountsChange,
}: {
  studentId: number;
  studentName: string;
  theme?: "light" | "dark";
  onCountsChange?: (counts: InteractionCounts) => void;
}) {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(true);
  const [counts, setCounts] = useState<InteractionCounts>({ luot_thich: 0, so_loi_chuc: 0, da_thich: false });
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dark = theme === "dark";

  const publish = useCallback(
    (next: InteractionCounts) => {
      setCounts(next);
      onCountsChange?.(next);
    },
    [onCountsChange]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .get(`/vinh-danh/${studentId}/tuong-tac`)
      .then((res) => {
        if (cancelled) return;
        const d = res.data.data;
        setReady(d.san_sang !== false);
        setWishes(d.loi_chuc || []);
        setCounts({ luot_thich: d.luot_thich || 0, so_loi_chuc: d.so_loi_chuc || 0, da_thich: !!d.da_thich });
      })
      .catch((err) => { if (!cancelled) setError(errorText(err, "Không tải được lời chúc.")); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [studentId]);

  const send = async () => {
    const noiDung = text.trim();
    if (!noiDung || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await api.post(`/vinh-danh/${studentId}/loi-chuc`, { noi_dung: noiDung });
      setWishes((w) => [res.data.data, ...w]);
      setText("");
      publish({ ...counts, so_loi_chuc: counts.so_loi_chuc + 1 });
    } catch (err) {
      setError(errorText(err, "Không gửi được lời chúc."));
    } finally {
      setSending(false);
    }
  };

  const remove = async (id: number) => {
    if (!confirm("Xoá lời chúc này?")) return;
    try {
      await api.delete(`/vinh-danh/loi-chuc/${id}`);
      setWishes((w) => w.filter((x) => x.id !== id));
      publish({ ...counts, so_loi_chuc: Math.max(0, counts.so_loi_chuc - 1) });
    } catch (err) {
      alert(errorText(err, "Không xoá được lời chúc."));
    }
  };

  const canDelete = (w: Wish) =>
    !!user && (user.role === "admin" || user.id === w.nguoi_gui?.id || user.id === studentId);

  const muted = dark ? "text-slate-400" : "text-slate-500";
  const card = dark ? "bg-white/[0.04] border-white/10" : "bg-slate-50 border-slate-200";
  const heading = dark ? "text-yellow-300" : "text-slate-800";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${heading}`}>
          <MessageCircleHeart className="w-4 h-4 text-rose-400" />
          Lời chúc mừng ({counts.so_loi_chuc})
        </h4>
        <LikeButton
          studentId={studentId}
          liked={counts.da_thich}
          count={counts.luot_thich}
          theme={theme}
          onChange={(n) => publish({ ...counts, ...n })}
        />
      </div>

      {!ready && (
        <p className={`text-[11px] ${muted}`}>Tính năng lời chúc chưa được bật trên máy chủ.</p>
      )}

      {ready && (
        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) send(); }}
              rows={2}
              placeholder={`Gửi lời chúc mừng tới ${studentName}...`}
              className={`w-full resize-none rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 ${
                dark
                  ? "input-dark bg-black/30 border border-white/15 text-white placeholder-slate-500 focus:ring-yellow-400/40"
                  : "bg-white border border-slate-200 text-slate-800 placeholder-slate-400 focus:ring-amber-300"
              }`}
            />
            <div className={`text-[10px] text-right ${muted}`}>{text.length}/{MAX_LEN}</div>
          </div>
          <button
            onClick={send}
            disabled={!text.trim() || sending}
            className="mb-4 shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-rose-500 to-red-600 disabled:opacity-40 hover:brightness-110 transition"
          >
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Gửi
          </button>
        </div>
      )}

      {error && <p className="text-[11px] text-rose-400">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-3"><Loader2 className={`w-5 h-5 animate-spin ${muted}`} /></div>
      ) : wishes.length === 0 ? (
        ready && <p className={`text-xs italic ${muted}`}>Chưa có lời chúc nào. Hãy là người đầu tiên chúc mừng!</p>
      ) : (
        <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {wishes.map((w) => (
            <li key={w.id} className={`rounded-xl border p-2.5 flex gap-2.5 ${card}`}>
              {w.nguoi_gui?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={w.nguoi_gui.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" />
              ) : (
                <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[10px] font-black text-white bg-gradient-to-br from-red-500 to-amber-500">
                  {initials(w.nguoi_gui?.ho_ten || "?")}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold truncate ${dark ? "text-white" : "text-slate-800"}`}>
                    {w.nguoi_gui?.ho_ten || "Người dùng"}
                  </span>
                  <span className={`text-[10px] shrink-0 ${muted}`}>{formatTime(w.created_at)}</span>
                  {canDelete(w) && (
                    <button onClick={() => remove(w.id)} title="Xoá lời chúc"
                      className={`ml-auto shrink-0 ${muted} hover:text-rose-400`}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className={`text-xs mt-0.5 whitespace-pre-line break-words ${dark ? "text-slate-200" : "text-slate-600"}`}>
                  {w.noi_dung}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
