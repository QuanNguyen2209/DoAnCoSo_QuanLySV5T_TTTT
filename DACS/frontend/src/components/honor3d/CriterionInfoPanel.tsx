"use client";

// Bảng giới thiệu 1 tiêu chí "Sinh viên 5 tốt" — mở khi bấm vào trụ tiêu chí (hoặc biểu tượng bay quanh cúp).
// Nội dung: mô tả tóm tắt + các tiêu chí con đang cấu hình trong hệ thống + sinh viên nổi bật ở tiêu chí này.
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ListChecks, Loader2, Sparkles, Users, X } from "lucide-react";
import api from "@/lib/axios";
import { SV5T, matchCriterionName } from "@/lib/sv5t";
import type { HonorStudentData } from "./HonorFrame3D";

interface TieuChiNode {
  id: number;
  ten_tieu_chi: string;
  mo_ta: string | null;
  children?: TieuChiNode[];
}

// Tải 1 lần cho cả phiên xem sảnh
let treeCache: Promise<TieuChiNode[]> | null = null;
function loadCriteriaTree() {
  if (!treeCache) {
    treeCache = api
      .get("/tieu-chi", { params: { loai_doi_tuong: "individual" } })
      .then((res) => (res.data.data || []) as TieuChiNode[])
      .catch(() => {
        treeCache = null;
        return [];
      });
  }
  return treeCache;
}

export default function CriterionInfoPanel({
  index,
  students,
  onClose,
  onStep,
  onSelectStudent,
}: {
  index: number | null;
  students: HonorStudentData[];
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
  onSelectStudent: (s: HonorStudentData) => void;
}) {
  const [tree, setTree] = useState<TieuChiNode[] | null>(null);

  useEffect(() => {
    if (index === null) return;
    let alive = true;
    loadCriteriaTree().then((t) => { if (alive) setTree(t); });
    return () => { alive = false; };
  }, [index]);

  if (index === null) return null;
  const info = SV5T[index];
  const node = tree?.find((t) => matchCriterionName(t.ten_tieu_chi, info.key));
  const standouts = students
    .filter((s) => s.tieu_chi_noi_bat?.includes(info.key))
    .sort((a, b) => (b.tieu_chi_minh_chung?.[info.key] || 0) - (a.tieu_chi_minh_chung?.[info.key] || 0));

  return (
    <div className="absolute inset-x-3 top-3 bottom-3 sm:inset-x-auto sm:right-6 sm:top-6 sm:bottom-6 sm:w-full sm:max-w-sm z-30 pointer-events-auto flex flex-col">
      <div
        className="relative backdrop-blur-xl rounded-3xl p-6 text-white shadow-2xl flex-1 overflow-y-auto"
        style={{ background: "rgba(8,2,0,0.92)", border: `1px solid ${info.color}88`, boxShadow: `0 0 32px ${info.color}33` }}
      >
        <div className="absolute top-0 left-0 right-0 h-1.5 rounded-t-3xl" style={{ background: info.color }} />

        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: "#FFCC00" }}>
            Tiêu chí {index + 1}/5
          </span>
          <div className="flex items-center gap-1.5">
            <button onClick={() => onStep(-1)} className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-white/30" title="Tiêu chí trước">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => onStep(1)} className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-white/30" title="Tiêu chí tiếp theo">
              <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-white/30" title="Đóng">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-lg"
            style={{ background: `${info.color}33`, border: `1px solid ${info.color}` }}>
            {info.emoji}
          </div>
          <div>
            <h3 className="text-2xl font-black leading-tight" style={{ color: info.color }}>{info.ten}</h3>
            <p className="text-[11px] text-slate-400">Biểu tượng trên trụ: {info.bieu_tuong}</p>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-200 leading-relaxed">{info.mo_ta}</p>

        <div className="mt-5">
          <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-yellow-300">
            <ListChecks className="w-4 h-4" /> Tiêu chí cụ thể trong hệ thống
          </h4>
          {tree === null ? (
            <Loader2 className="w-4 h-4 animate-spin text-slate-400 mt-2" />
          ) : node?.children?.length ? (
            <ul className="mt-2 space-y-1.5">
              {node.children.map((c) => (
                <li key={c.id} className="text-xs text-slate-200 rounded-lg px-3 py-2 bg-white/[0.04] border border-white/10">
                  <span className="font-semibold">{c.ten_tieu_chi}</span>
                  {c.mo_ta && <span className="block text-[11px] text-slate-400 mt-0.5">{c.mo_ta}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <ul className="mt-2 space-y-1 text-xs text-slate-300 list-disc pl-5">
              {info.goi_y.map((g) => <li key={g}>{g}</li>)}
            </ul>
          )}
        </div>

        <div className="mt-5">
          <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-yellow-300">
            <Users className="w-4 h-4" /> Nổi bật ở tiêu chí này ({standouts.length})
          </h4>
          {standouts.length === 0 ? (
            <p className="text-xs text-slate-400 mt-2 italic">Chưa có sinh viên nào trong sảnh nổi bật ở tiêu chí này.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {standouts.slice(0, 8).map((s) => (
                <button key={s.sinh_vien.id} onClick={() => onSelectStudent(s)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full border transition hover:scale-105"
                  style={{ borderColor: `${info.color}99`, background: `${info.color}1f` }}>
                  {s.sinh_vien.ho_ten} · {s.tieu_chi_minh_chung?.[info.key] || 0} MC
                </button>
              ))}
              {standouts.length > 8 && <span className="text-[11px] text-slate-400 self-center">+{standouts.length - 8} bạn khác</span>}
            </div>
          )}
        </div>

        <p className="mt-6 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-yellow-500/60">
          <Sparkles className="w-3 h-3" /> Bấm vào trụ hoặc biểu tượng bay quanh cúp để xem tiêu chí khác
        </p>
      </div>
    </div>
  );
}
