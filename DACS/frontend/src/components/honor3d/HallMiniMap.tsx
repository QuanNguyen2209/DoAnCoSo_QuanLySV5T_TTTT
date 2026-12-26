"use client";

// Bản đồ mini (nhìn từ trên xuống) + thanh điều hướng nhanh tới từng khu trưng bày.
// Vị trí máy quay được cập nhật thẳng vào SVG bằng requestAnimationFrame (không re-render React mỗi khung hình).
import { useEffect, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Map as MapIcon } from "lucide-react";
import type { FrameSlot, Vec3 } from "./hallLayout";
import { PILLAR_RADIUS, pillarAngle } from "./TrophyPodium";
import { SV5T } from "@/lib/sv5t";

export interface CameraState {
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
}

export const createCameraState = (): CameraState => ({ x: 0, z: 0, dirX: 0, dirZ: -1 });

// Đặt trong <Canvas>: ghi vị trí + hướng nhìn của máy quay vào ref dùng chung
export function CameraTracker({ stateRef }: { stateRef: MutableRefObject<CameraState> }) {
  const dir = useRef(new THREE.Vector3());
  useFrame(({ camera }) => {
    camera.getWorldDirection(dir.current);
    const s = stateRef.current;
    s.x = camera.position.x;
    s.z = camera.position.z;
    const len = Math.hypot(dir.current.x, dir.current.z) || 1;
    s.dirX = dir.current.x / len;
    s.dirZ = dir.current.z / len;
  });
  return null;
}

export interface QuickNavItem {
  key: string;
  label: string;
  active?: boolean;
  onClick: () => void;
}

const SIZE = 172;
const C = SIZE / 2;

export default function HallMiniMap({
  radius,
  slots,
  names,
  selectedIndex,
  activeCriterion,
  stateRef,
  navItems,
  onWalk,
  onSelectSlot,
  onSelectPillar,
}: {
  radius: number;
  slots: FrameSlot[];
  names: string[];
  selectedIndex: number;
  activeCriterion: number | null;
  stateRef: MutableRefObject<CameraState>;
  navItems: QuickNavItem[];
  onWalk: (point: Vec3) => void;
  onSelectSlot: (index: number) => void;
  onSelectPillar: (index: number) => void;
}) {
  const marker = useRef<SVGGElement>(null);
  const k = (C - 12) / radius; // mét → điểm ảnh trên bản đồ
  const toMap = (x: number, z: number) => [C + x * k, C + z * k] as const; // lối vào (+Z) ở phía dưới

  // Cập nhật vị trí máy quay ~mỗi khung hình
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const s = stateRef.current;
      const el = marker.current;
      if (el) {
        const [sx, sy] = [C + s.x * k, C + s.z * k];
        const deg = (Math.atan2(s.dirX, -s.dirZ) * 180) / Math.PI;
        el.setAttribute("transform", `translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${deg.toFixed(1)})`);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stateRef, k]);

  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * SIZE;
    const py = ((e.clientY - rect.top) / rect.height) * SIZE;
    const x = (px - C) / k;
    const z = (py - C) / k;
    if (Math.hypot(x, z) < radius - 0.9) onWalk([x, 0, z]);
  };

  // Cung lối vào (góc 0 = hướng +Z)
  const gate = Math.PI / 7;
  const [gx1, gy1] = toMap(Math.sin(-gate) * radius, Math.cos(-gate) * radius);
  const [gx2, gy2] = toMap(Math.sin(gate) * radius, Math.cos(gate) * radius);

  return (
    <div className="hidden sm:flex flex-col gap-2 absolute left-5 bottom-5 z-20 pointer-events-auto w-[188px]">
      {/* Thanh điều hướng nhanh */}
      <div className="flex flex-wrap gap-1.5">
        {navItems.map((n) => (
          <button
            key={n.key}
            onClick={n.onClick}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border backdrop-blur-md transition-all hover:scale-105 ${
              n.active ? "text-red-950 border-yellow-300" : "text-white border-red-900/60 hover:border-yellow-400"
            }`}
            style={{ background: n.active ? "#FFCC00" : "rgba(10,5,0,0.85)" }}
          >
            {n.label}
          </button>
        ))}
      </div>

      {/* Bản đồ mini */}
      <div className="rounded-2xl p-2 backdrop-blur-md border shadow-lg" style={{ background: "rgba(10,5,0,0.85)", borderColor: "rgba(218,37,29,0.45)" }}>
        <div className="flex items-center gap-1.5 px-1 pb-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: "#FFCC00" }}>
          <MapIcon className="w-3 h-3" /> Bản đồ sảnh
        </div>
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="w-full h-auto cursor-crosshair"
          onClick={handleMapClick}
          role="img"
          aria-label="Bản đồ mini sảnh vinh danh, bấm để di chuyển"
        >
          <title>Bấm vào sàn để đi tới, bấm chấm vàng để xem sinh viên</title>
          {/* sàn + tường */}
          <circle cx={C} cy={C} r={radius * k} fill="rgba(240,230,210,0.08)" stroke="#d4a73c" strokeWidth={2} />
          <circle cx={C} cy={C} r={(radius - 0.9) * k} fill="none" stroke="rgba(212,167,60,0.25)" strokeWidth={1} strokeDasharray="2 3" />
          {/* lối vào + thảm đỏ */}
          <line x1={gx1} y1={gy1} x2={gx2} y2={gy2} stroke="#04060d" strokeWidth={5} />
          <rect x={C - 1 * k} y={C + 2.7 * k} width={2 * k} height={(radius - 3.1) * k} fill="rgba(218,37,29,0.55)" />
          <text x={C} y={SIZE - 2} textAnchor="middle" fontSize={8} fill="#ff9090" fontWeight={700}>LỐI VÀO</text>

          {/* bục cúp */}
          <circle cx={C} cy={C} r={2.5 * k} fill="rgba(139,10,10,0.7)" stroke="#d4a73c" strokeWidth={1} />
          <text x={C} y={C + 3.5} textAnchor="middle" fontSize={10}>🏆</text>

          {/* 5 trụ tiêu chí */}
          {SV5T.map((c, i) => {
            const a = pillarAngle(i);
            const [x, y] = toMap(Math.sin(a) * PILLAR_RADIUS, Math.cos(a) * PILLAR_RADIUS);
            return (
              <circle
                key={c.key}
                cx={x}
                cy={y}
                r={activeCriterion === i ? 5 : 3.6}
                fill={c.color}
                stroke={activeCriterion === i ? "#fff" : "none"}
                strokeWidth={1.2}
                className="cursor-pointer"
                onClick={(e) => { e.stopPropagation(); onSelectPillar(i); }}
              >
                <title>{c.ten}</title>
              </circle>
            );
          })}

          {/* khung ảnh trên tường (tầng 2 vẽ lùi vào trong một chút) */}
          {slots.map((s) => {
            const rr = radius - (s.tier === 0 ? 0.35 : 1.15);
            const [x, y] = toMap(Math.sin(s.angle) * rr, Math.cos(s.angle) * rr);
            const sel = s.index === selectedIndex;
            return (
              <circle
                key={`${s.tier}-${s.index}`}
                cx={x}
                cy={y}
                r={sel ? 4.2 : 2.6}
                fill={sel ? "#DA251D" : s.tier === 0 ? "#FFCC00" : "#f59e0b"}
                stroke={sel ? "#FFCC00" : "none"}
                strokeWidth={1.2}
                className="cursor-pointer"
                onClick={(e) => { e.stopPropagation(); onSelectSlot(s.index); }}
              >
                <title>{names[s.index] || ""}</title>
              </circle>
            );
          })}

          {/* máy quay: tam giác chỉ hướng nhìn */}
          <g ref={marker}>
            <circle r={7} fill="rgba(56,189,248,0.18)" />
            <path d="M0,-7 L4.5,4 L0,2 L-4.5,4 Z" fill="#38bdf8" stroke="#fff" strokeWidth={0.8} />
          </g>
        </svg>
      </div>
    </div>
  );
}
