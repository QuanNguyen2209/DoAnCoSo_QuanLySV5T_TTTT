"use client";

// Ảnh tổng kết năm học: tự gom minh chứng + sự kiện đã điểm danh của sinh viên theo 5 tiêu chí,
// vẽ thành ảnh theo mẫu, cho xem trước và tải về.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Award, CalendarDays, Download, ImageIcon, Loader2, Palette, Sparkles } from "lucide-react";
import api from "@/lib/axios";
import { SV5T } from "@/lib/sv5t";
import { renderYearSummary, SUMMARY_THEMES, type YearSummary } from "@/components/summary/renderYearSummary";

export default function YearSummaryPage() {
  const [namHoc, setNamHoc] = useState<string>(""); // "" = năm học gần nhất
  const [data, setData] = useState<YearSummary | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [themeKey, setThemeKey] = useState(SUMMARY_THEMES[0].key);
  const [rendered, setRendered] = useState<{ key: string; url: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastRequested = useRef<string | null>(null);
  const requestId = useRef(0);

  const loading = loadedFor === null || (namHoc !== "" && loadedFor !== namHoc);

  // Tải dữ liệu tổng kết khi đổi năm học
  useEffect(() => {
    if (lastRequested.current === namHoc) return;
    lastRequested.current = namHoc;
    // Dùng mã yêu cầu thay vì cờ huỷ trong cleanup: ở chế độ dev (StrictMode) effect chạy 2 lần,
    // lần 2 bị chặn bởi lastRequested nên kết quả của lần 1 vẫn phải được nhận.
    const id = ++requestId.current;
    api
      .get("/tong-ket", { params: namHoc ? { nam_hoc: namHoc } : {} })
      .then((res) => {
        if (id !== requestId.current) return;
        const d: YearSummary = res.data.data;
        setError(null);
        setData(d);
        const year = d?.nam_hoc || "";
        // lần đầu (chưa chọn năm): ghi nhận năm gần nhất mà không tải lại
        if (!namHoc && year) { lastRequested.current = year; setNamHoc(year); }
        setLoadedFor(namHoc || year);
      })
      .catch((err) => {
        if (id !== requestId.current) return;
        setError(err?.response?.data?.error || "Không tải được dữ liệu tổng kết.");
        setLoadedFor(namHoc);
      });
  }, [namHoc]);

  // Vẽ lại ảnh khi đổi dữ liệu hoặc mẫu
  const renderKey = data?.nam_hoc ? `${data.sinh_vien.id}|${data.nam_hoc}|${themeKey}|${data.tong_minh_chung}|${data.su_kien.so_luong}` : "";
  const drawing = !!renderKey && rendered?.key !== renderKey;
  const imageUrl = rendered?.url ?? null;
  useEffect(() => {
    if (!data?.nam_hoc || !canvasRef.current || !renderKey) return;
    let cancelled = false;
    const theme = SUMMARY_THEMES.find((t) => t.key === themeKey) || SUMMARY_THEMES[0];
    const canvas = canvasRef.current;
    renderYearSummary(canvas, data, theme)
      .then(() => { if (!cancelled) setRendered({ key: renderKey, url: canvas.toDataURL("image/png") }); })
      .catch((err) => console.error("Lỗi vẽ ảnh tổng kết:", err));
    return () => { cancelled = true; };
  }, [data, themeKey, renderKey]);

  const download = () => {
    if (!imageUrl || !data) return;
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `tong-ket-${data.sinh_vien.ma_sv || data.sinh_vien.id}-${data.nam_hoc}.png`;
    a.click();
  };

  return (
    <div className="space-y-8 p-4 md:p-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-amber-500" /> Ảnh tổng kết năm học
          </h1>
          <p className="text-slate-500 font-medium mt-1">
            Hệ thống tự gom minh chứng và sự kiện bạn đã tham gia theo 5 tiêu chí, tạo thành ảnh để lưu giữ hoặc chia sẻ.
          </p>
        </div>
        {data && data.nam_hoc_list.length > 0 && (
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <CalendarDays className="w-4 h-4" /> Năm học
            <select value={namHoc} onChange={(e) => setNamHoc(e.target.value)}
              className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-300">
              {data.nam_hoc_list.map((nh) => <option key={nh} value={nh}>{nh}</option>)}
            </select>
          </label>
        )}
      </div>

      {loading && !data ? (
        <div className="flex justify-center items-center h-[50vh]"><Loader2 className="w-10 h-10 text-amber-500 animate-spin" /></div>
      ) : error ? (
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">{error}</div>
      ) : !data?.nam_hoc ? (
        <div className="text-center py-20 bg-white border border-slate-200 rounded-3xl">
          <ImageIcon className="w-14 h-14 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-700">Chưa có dữ liệu để tổng kết</h3>
          <p className="text-sm text-slate-500 mt-1">Bạn cần có ít nhất một hồ sơ xét duyệt để tạo ảnh tổng kết năm học.</p>
          <Link href="/student/register" className="inline-block mt-5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700">
            Đăng ký xét duyệt
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-8 items-start">
          {/* Xem trước ảnh */}
          <div className="bg-slate-100 border border-slate-200 rounded-3xl p-4 md:p-6 flex justify-center relative">
            {(drawing || loading) && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/50 rounded-3xl z-10">
                <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
              </div>
            )}
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt={`Ảnh tổng kết năm học ${data.nam_hoc}`} className="w-full max-w-[540px] h-auto rounded-2xl shadow-xl" />
            ) : (
              <div className="w-full max-w-[540px] aspect-[4/5] rounded-2xl bg-slate-200 animate-pulse" />
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {/* Bảng điều khiển */}
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-3xl p-5">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-3"><Palette className="w-4 h-4 text-amber-500" /> Chọn mẫu</h2>
              <div className="grid grid-cols-3 gap-2">
                {SUMMARY_THEMES.map((t) => (
                  <button key={t.key} onClick={() => setThemeKey(t.key)}
                    className={`rounded-xl p-2 border-2 text-[11px] font-bold transition ${themeKey === t.key ? "border-amber-400" : "border-transparent hover:border-slate-200"}`}>
                    <div className="h-12 rounded-lg mb-1.5" style={{ background: `linear-gradient(135deg, ${t.bg[0]}, ${t.bg[1]}, ${t.bg[2]})` }}>
                      <div className="h-full flex items-center justify-center text-base" style={{ color: t.accent }}>★</div>
                    </div>
                    <span className="text-slate-700">{t.ten}</span>
                  </button>
                ))}
              </div>
              <button onClick={download} disabled={!imageUrl || drawing}
                className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold shadow-md hover:from-amber-600 hover:to-orange-600 disabled:opacity-50">
                <Download className="w-5 h-5" /> Tải ảnh PNG
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2"><Award className="w-4 h-4 text-amber-500" /> Số liệu năm học {data.nam_hoc}</h2>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-2xl bg-amber-50 p-3"><p className="text-2xl font-black text-amber-600">{data.tong_minh_chung}</p><p className="text-[11px] font-bold text-slate-500">Minh chứng</p></div>
                <div className="rounded-2xl bg-indigo-50 p-3"><p className="text-2xl font-black text-indigo-600">{data.su_kien.so_luong}</p><p className="text-[11px] font-bold text-slate-500">Sự kiện đã tham gia</p></div>
              </div>
              <ul className="space-y-1.5">
                {SV5T.map((c) => {
                  const t = data.tieu_chi.find((x) => x.key === c.key);
                  return (
                    <li key={c.key} className="flex items-center gap-2 text-sm">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: c.color }} />
                      <span className="flex-1 text-slate-700">{c.emoji} {c.ten}</span>
                      <span className="text-xs font-bold text-slate-500">{t?.so_minh_chung || 0} MC · {t?.so_su_kien || 0} SK</span>
                    </li>
                  );
                })}
              </ul>
              {data.danh_hieu.length > 0 ? (
                <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2">🏆 {data.danh_hieu.map((d) => d.ten).join(", ")}</p>
              ) : data.ho_so.length > 0 ? (
                <p className="text-xs text-slate-500">Trạng thái hồ sơ: {data.ho_so.map((h) => `${h.ten_ky} — ${h.trang_thai_label}`).join("; ")}</p>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
