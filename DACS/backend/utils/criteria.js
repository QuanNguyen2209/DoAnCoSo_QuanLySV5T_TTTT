// Quy đổi tiêu chí (kể cả tiêu chí con) về 5 tiêu chí gốc của "Sinh viên 5 tốt".
// Dùng cho bộ lọc "nổi bật theo tiêu chí" trên tường vinh danh và ảnh tổng kết năm học.
const supabase = require('../config/db');

const SV5T_CRITERIA = [
  { key: 'dao_duc', ten: 'Đạo đức tốt', match: 'đạo đức' },
  { key: 'hoc_tap', ten: 'Học tập tốt', match: 'học tập' },
  { key: 'the_luc', ten: 'Thể lực tốt', match: 'thể lực' },
  { key: 'tinh_nguyen', ten: 'Tình nguyện tốt', match: 'tình nguyện' },
  { key: 'hoi_nhap', ten: 'Hội nhập tốt', match: 'hội nhập' },
];
const CRITERIA_KEYS = SV5T_CRITERIA.map((c) => c.key);

const TTL = 5 * 60 * 1000;
let cache = { map: null, exp: 0 };

function keyOfName(name) {
  const n = String(name || '').toLowerCase();
  const hit = SV5T_CRITERIA.find((c) => n.includes(c.match));
  return hit ? hit.key : null;
}

// Map: tieu_chi_id -> key của tiêu chí gốc (đi ngược parent_id tới tiêu chí cha cá nhân)
async function getCriteriaKeyMap() {
  if (cache.map && cache.exp > Date.now()) return cache.map;
  const { data, error } = await supabase
    .from('tieu_chi')
    .select('id, ten_tieu_chi, parent_id, loai_doi_tuong');
  if (error) throw error;

  const byId = new Map((data || []).map((t) => [t.id, t]));
  const map = new Map();
  for (const t of data || []) {
    if (t.loai_doi_tuong === 'collective') continue;
    let cur = t;
    let guard = 0;
    while (cur && cur.parent_id && guard++ < 10) cur = byId.get(cur.parent_id);
    const key = keyOfName(cur?.ten_tieu_chi) || keyOfName(t.ten_tieu_chi);
    if (key) map.set(t.id, key);
  }
  cache = { map, exp: Date.now() + TTL };
  return map;
}

const emptyCounts = () => Object.fromEntries(CRITERIA_KEYS.map((k) => [k, 0]));

// Tiêu chí "nổi bật" = tiêu chí có nhiều minh chứng nhất (có thể đồng hạng)
function standoutKeys(counts) {
  const max = Math.max(0, ...CRITERIA_KEYS.map((k) => counts[k] || 0));
  if (max === 0) return [];
  return CRITERIA_KEYS.filter((k) => (counts[k] || 0) === max);
}

// "2025-2026" → khoảng thời gian của năm học (01/08 năm đầu → 31/07 năm sau)
function schoolYearRange(namHoc) {
  const m = String(namHoc || '').match(/(\d{4})\D+(\d{4})/);
  if (!m) return null;
  return { from: `${m[1]}-08-01T00:00:00+07:00`, to: `${m[2]}-08-01T00:00:00+07:00` };
}

module.exports = {
  SV5T_CRITERIA,
  CRITERIA_KEYS,
  getCriteriaKeyMap,
  emptyCounts,
  standoutKeys,
  schoolYearRange,
};
