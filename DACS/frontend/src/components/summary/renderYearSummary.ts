// Vẽ "ảnh tổng kết năm học" (1080×1350, tỉ lệ 4:5 hợp đăng mạng xã hội) từ dữ liệu /api/tong-ket.
// Vẽ hoàn toàn bằng Canvas 2D: không cần ảnh mẫu, không cần thư viện ngoài.
import { SV5T } from "@/lib/sv5t";

export interface YearSummary {
  sinh_vien: { id: number; ho_ten: string; ma_sv: string | null; avatar_url: string | null; lop: string | null; khoa: string | null };
  nam_hoc: string | null;
  nam_hoc_list: string[];
  danh_hieu: { ten_ky: string; cap_xet_duyet: string; ten: string; ngay_duyet: string | null }[];
  ho_so: { ten_ky: string; trang_thai: string; trang_thai_label: string }[];
  tieu_chi: { key: string; ten: string; so_minh_chung: number; so_su_kien: number; thanh_tich: { ten: string; cap: string | null }[] }[];
  tong_minh_chung: number;
  su_kien: { so_luong: number; tieu_bieu: { id: number; title: string; start_time: string }[] };
}

export interface SummaryTheme {
  key: string;
  ten: string;
  bg: [string, string, string];
  accent: string;
  card: string;
  cardBorder: string;
  text: string;
  sub: string;
}

export const SUMMARY_THEMES: SummaryTheme[] = [
  { key: "doan", ten: "Đỏ Đoàn", bg: ["#5c0606", "#b3150f", "#6e0909"], accent: "#FFCC00", card: "rgba(0,0,0,0.28)", cardBorder: "rgba(255,204,0,0.35)", text: "#ffffff", sub: "#ffd9c2" },
  { key: "xanh", ten: "Xanh thanh niên", bg: ["#001a40", "#00408c", "#001f4e"], accent: "#FFCC00", card: "rgba(255,255,255,0.08)", cardBorder: "rgba(255,204,0,0.3)", text: "#ffffff", sub: "#c7dcff" },
  { key: "dem", ten: "Đêm vinh danh", bg: ["#05070f", "#141a2e", "#0a0d18"], accent: "#f5c451", card: "rgba(255,255,255,0.06)", cardBorder: "rgba(245,196,81,0.35)", text: "#f8fafc", sub: "#a5b4cf" },
];

const W = 1080;
const H = 1350;
const FONT = "'Segoe UI', 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', Roboto, Arial, sans-serif";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
  return t + "…";
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.42 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

const initials = (name: string) => (name || "SV").trim().split(/\s+/).map((w) => w[0]).slice(-2).join("").toUpperCase();

export async function renderYearSummary(canvas: HTMLCanvasElement, data: YearSummary, theme: SummaryTheme) {
  if (typeof document !== "undefined" && document.fonts?.ready) await document.fonts.ready;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // ── Nền ──
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, theme.bg[0]);
  bg.addColorStop(0.5, theme.bg[1]);
  bg.addColorStop(1, theme.bg[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // sao trang trí mờ
  ctx.globalAlpha = 0.08;
  [[90, 120, 60], [990, 200, 80], [900, 610, 40], [170, 600, 34]].forEach(([x, y, r]) => star(ctx, x, y, r, theme.accent));
  ctx.globalAlpha = 1;
  // viền trong
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 3;
  roundRect(ctx, 28, 28, W - 56, H - 56, 36);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // ── Tiêu đề ──
  ctx.fillStyle = theme.accent;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText("ĐOÀN TNCS HỒ CHÍ MINH  •  HỘI SINH VIÊN HUTECH", W / 2, 88);
  ctx.fillStyle = theme.text;
  ctx.font = `900 64px ${FONT}`;
  ctx.fillText("TỔNG KẾT NĂM HỌC", W / 2, 152);
  ctx.fillStyle = theme.accent;
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText(data.nam_hoc || "", W / 2, 208);

  // ── Ảnh đại diện ──
  const ax = W / 2, ay = 345, ar = 105;
  ctx.save();
  ctx.beginPath();
  ctx.arc(ax, ay, ar + 10, 0, Math.PI * 2);
  ctx.fillStyle = theme.accent;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.fillStyle = theme.bg[2];
  ctx.fill();
  ctx.clip();
  let drewAvatar = false;
  if (data.sinh_vien.avatar_url) {
    try {
      const img = await loadImage(data.sinh_vien.avatar_url);
      const scale = Math.max((ar * 2) / img.width, (ar * 2) / img.height);
      const dw = img.width * scale, dh = img.height * scale;
      ctx.drawImage(img, ax - dw / 2, ay - dh / 2, dw, dh);
      drewAvatar = true;
    } catch {
      /* ảnh không cho phép CORS hoặc lỗi mạng → dùng chữ cái đầu */
    }
  }
  if (!drewAvatar) {
    ctx.fillStyle = theme.text;
    ctx.font = `900 84px ${FONT}`;
    ctx.fillText(initials(data.sinh_vien.ho_ten), ax, ay + 4);
  }
  ctx.restore();

  // ── Thông tin sinh viên ──
  ctx.fillStyle = theme.text;
  ctx.font = `900 50px ${FONT}`;
  ctx.fillText(ellipsize(ctx, data.sinh_vien.ho_ten.toUpperCase(), W - 160), W / 2, 505);
  ctx.fillStyle = theme.sub;
  ctx.font = `600 27px ${FONT}`;
  const line1 = [data.sinh_vien.ma_sv && `MSSV: ${data.sinh_vien.ma_sv}`, data.sinh_vien.lop].filter(Boolean).join("   •   ");
  ctx.fillText(ellipsize(ctx, line1, W - 160), W / 2, 558);
  if (data.sinh_vien.khoa) ctx.fillText(ellipsize(ctx, data.sinh_vien.khoa, W - 160), W / 2, 596);

  // ── Danh hiệu ──
  const badge = data.danh_hieu.length > 0
    ? `🏆  ${data.danh_hieu.map((d) => d.ten).filter((v, i, a) => a.indexOf(v) === i).join("  •  ")}`
    : "✨  Hành trình rèn luyện Sinh viên 5 Tốt";
  ctx.font = `800 30px ${FONT}`;
  const badgeText = ellipsize(ctx, badge, W - 220);
  const bw = Math.min(W - 160, ctx.measureText(badgeText).width + 80);
  roundRect(ctx, W / 2 - bw / 2, 632, bw, 64, 32);
  ctx.fillStyle = data.danh_hieu.length > 0 ? theme.accent : theme.card;
  ctx.fill();
  if (data.danh_hieu.length === 0) { ctx.strokeStyle = theme.cardBorder; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.fillStyle = data.danh_hieu.length > 0 ? "#3a0505" : theme.text;
  ctx.fillText(badgeText, W / 2, 665);

  // ── 3 ô số liệu ──
  const stats = [
    { value: data.tong_minh_chung, label: "Minh chứng" },
    { value: data.su_kien.so_luong, label: "Sự kiện đã tham gia" },
    { value: `${data.tieu_chi.filter((t) => t.so_minh_chung + t.so_su_kien > 0).length}/5`, label: "Tiêu chí có thành tích" },
  ];
  const sw = 296, sh = 128, sy = 728, gap = 26;
  const sx0 = (W - (sw * 3 + gap * 2)) / 2;
  stats.forEach((st, i) => {
    const x = sx0 + i * (sw + gap);
    roundRect(ctx, x, sy, sw, sh, 24);
    ctx.fillStyle = theme.card;
    ctx.fill();
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = theme.accent;
    ctx.font = `900 56px ${FONT}`;
    ctx.fillText(String(st.value), x + sw / 2, sy + 52);
    ctx.fillStyle = theme.sub;
    ctx.font = `600 23px ${FONT}`;
    ctx.fillText(st.label, x + sw / 2, sy + 100);
  });

  // ── 5 tiêu chí ──
  const maxCount = Math.max(1, ...data.tieu_chi.map((t) => t.so_minh_chung + t.so_su_kien));
  const rowH = 66, rowY0 = 886, rx = 78, rw = W - 156;
  SV5T.forEach((c, i) => {
    const t = data.tieu_chi.find((x) => x.key === c.key);
    const y = rowY0 + i * (rowH + 10);
    roundRect(ctx, rx, y, rw, rowH, 18);
    ctx.fillStyle = theme.card;
    ctx.fill();
    // thanh màu tiêu chí bên trái
    roundRect(ctx, rx, y, 12, rowH, 6);
    ctx.fillStyle = c.color;
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = theme.text;
    ctx.font = `800 28px ${FONT}`;
    ctx.fillText(`${c.emoji}  ${c.ten}`, rx + 32, y + 23);
    ctx.fillStyle = theme.sub;
    ctx.font = `500 21px ${FONT}`;
    const top = t?.thanh_tich?.[0]?.ten;
    ctx.fillText(ellipsize(ctx, top ? `Tiêu biểu: ${top}` : "Chưa có minh chứng trong năm học", 430), rx + 32, y + 49);

    // thanh tiến độ + số lượng
    const total = (t?.so_minh_chung || 0) + (t?.so_su_kien || 0);
    const bx = rx + 500, bwid = 250, by = y + rowH / 2 - 7;
    roundRect(ctx, bx, by, bwid, 14, 7);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fill();
    if (total > 0) {
      roundRect(ctx, bx, by, Math.max(14, (bwid * total) / maxCount), 14, 7);
      ctx.fillStyle = c.color;
      ctx.fill();
    }
    ctx.textAlign = "right";
    ctx.fillStyle = theme.text;
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(`${t?.so_minh_chung || 0} MC`, rx + rw - 24, y + 22);
    ctx.fillStyle = theme.sub;
    ctx.font = `500 19px ${FONT}`;
    ctx.fillText(`${t?.so_su_kien || 0} sự kiện`, rx + rw - 24, y + 47);
    ctx.textAlign = "center";
  });

  // ── Chân ảnh ──
  ctx.fillStyle = theme.sub;
  ctx.font = `500 20px ${FONT}`;
  const today = new Date().toLocaleDateString("vi-VN");
  ctx.fillText(`Hệ thống quản lý Sinh viên 5 Tốt — HUTECH  •  Tạo ngày ${today}`, W / 2, H - 52);
}
