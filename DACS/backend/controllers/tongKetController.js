// Tổng kết năm học của 1 sinh viên: gom minh chứng + sự kiện đã điểm danh theo 5 tiêu chí,
// làm dữ liệu cho "ảnh tổng kết thành tích cá nhân" (vẽ ở frontend).
const supabase = require('../config/db');
const { handleError, requireId } = require('../utils/http');
const { assertCanViewStudentData } = require('../utils/access');
const { isMissingSchema } = require('../utils/eventEvidence');
const { SV5T_CRITERIA, getCriteriaKeyMap, schoolYearRange } = require('../utils/criteria');

const CAP_LABEL = { khoa: 'cấp Khoa', truong: 'cấp Trường', thanh: 'cấp Thành phố', trung_uong: 'cấp Trung ương' };
const STATUS_LABEL = {
  draft: 'Đang soạn', pending: 'Chờ duyệt', reviewing: 'Đang xét duyệt', approved: 'Đã đạt', rejected: 'Cần bổ sung',
};
const TOP_PER_CRITERION = 3;

// Sự kiện đã điểm danh trong năm học (bỏ qua êm nếu chưa có bảng sự kiện)
async function loadAttendedEvents(studentId, namHoc) {
  const range = schoolYearRange(namHoc);
  if (!range) return [];
  const { data, error } = await supabase
    .from('event_registrations')
    .select('id, status, events!inner ( id, title, start_time, criteria_ids )')
    .eq('student_id', studentId)
    .eq('status', 'attended')
    .gte('events.start_time', range.from)
    .lt('events.start_time', range.to);
  if (error) {
    if (isMissingSchema(error)) return [];
    throw error;
  }
  return (data || [])
    .map((r) => r.events)
    .filter(Boolean)
    .sort((a, b) => String(b.start_time).localeCompare(String(a.start_time)));
}

// ──────────────────────────────────────────────────
// GET /api/tong-ket?nam_hoc=2025-2026[&sinh_vien_id=..]
// Sinh viên xem của mình; admin / cán bộ phụ trách lớp xem được của sinh viên khác
// ──────────────────────────────────────────────────
exports.getYearSummary = async (req, res) => {
  try {
    const studentId = req.query.sinh_vien_id ? requireId(req.query.sinh_vien_id, 'Mã sinh viên') : req.user.id;
    await assertCanViewStudentData(req.user, studentId);
    const namHocParam = typeof req.query.nam_hoc === 'string' ? req.query.nam_hoc.trim() : '';
    if (namHocParam && !/^\d{4}-\d{4}$/.test(namHocParam)) {
      return res.status(400).json({ success: false, error: 'Năm học không hợp lệ (định dạng 2025-2026)' });
    }

    const [{ data: sv, error: svErr }, { data: hoSoList, error: hsErr }] = await Promise.all([
      supabase
        .from('users')
        .select('id, ho_ten, ma_sv, avatar_url, lop_hoc ( ma_lop, ten_lop, khoa ( ten_khoa ) )')
        .eq('id', studentId)
        .maybeSingle(),
      supabase
        .from('ho_so')
        .select(`
          id, trang_thai, cap_xet_duyet, ngay_duyet, loai_doi_tuong,
          ky_xet_duyet ( id, ten_ky, nam_hoc, loai ),
          minh_chung ( id, tieu_chi_id, ten_thanh_tich, cap_thanh_tich, ngay_ghi_nhan )
        `)
        .eq('sinh_vien_id', studentId),
    ]);
    if (svErr) throw svErr;
    if (hsErr) throw hsErr;
    if (!sv) return res.status(404).json({ success: false, error: 'Không tìm thấy sinh viên' });

    const personal = (hoSoList || []).filter((h) => h.loai_doi_tuong !== 'collective');
    const namHocList = [...new Set(personal.map((h) => h.ky_xet_duyet?.nam_hoc).filter(Boolean))]
      .sort((a, b) => b.localeCompare(a));
    const namHoc = namHocParam || namHocList[0] || null;

    const inYear = personal.filter((h) => h.ky_xet_duyet?.nam_hoc === namHoc);
    const criteriaKeyOf = await getCriteriaKeyMap();

    // Minh chứng của các hồ sơ trong năm học (gộp, bỏ trùng)
    const seen = new Set();
    const groups = new Map(SV5T_CRITERIA.map((c) => [c.key, { key: c.key, ten: c.ten, so_minh_chung: 0, so_su_kien: 0, thanh_tich: [] }]));
    for (const h of inYear) {
      for (const mc of h.minh_chung || []) {
        if (seen.has(mc.id)) continue;
        seen.add(mc.id);
        const g = groups.get(criteriaKeyOf.get(mc.tieu_chi_id));
        if (!g) continue;
        g.so_minh_chung += 1;
        g.thanh_tich.push({ ten: mc.ten_thanh_tich, cap: mc.cap_thanh_tich, ngay: mc.ngay_ghi_nhan });
      }
    }

    const events = namHoc ? await loadAttendedEvents(studentId, namHoc) : [];
    for (const ev of events) {
      const keys = new Set((ev.criteria_ids || []).map((id) => criteriaKeyOf.get(id)).filter(Boolean));
      keys.forEach((k) => { groups.get(k).so_su_kien += 1; });
    }

    // Thành tích tiêu biểu: ưu tiên cấp Trường, rồi mới nhất
    const capRank = { truong: 0, khoa: 1, khac: 2 };
    const tieuChi = [...groups.values()].map((g) => ({
      ...g,
      thanh_tich: g.thanh_tich
        .sort((a, b) => (capRank[a.cap] ?? 3) - (capRank[b.cap] ?? 3) || String(b.ngay || '').localeCompare(String(a.ngay || '')))
        .slice(0, TOP_PER_CRITERION),
    }));

    const danhHieu = inYear
      .filter((h) => h.trang_thai === 'approved')
      .map((h) => ({
        ten_ky: h.ky_xet_duyet?.ten_ky,
        cap_xet_duyet: h.cap_xet_duyet,
        ten: `Sinh viên 5 Tốt ${CAP_LABEL[h.cap_xet_duyet] || ''}`.trim(),
        ngay_duyet: h.ngay_duyet,
      }));

    res.json({
      success: true,
      data: {
        sinh_vien: {
          id: sv.id,
          ho_ten: sv.ho_ten,
          ma_sv: sv.ma_sv,
          avatar_url: sv.avatar_url || null,
          lop: sv.lop_hoc ? `${sv.lop_hoc.ten_lop || sv.lop_hoc.ma_lop}` : null,
          khoa: sv.lop_hoc?.khoa?.ten_khoa || null,
        },
        nam_hoc: namHoc,
        nam_hoc_list: namHocList,
        danh_hieu: danhHieu,
        ho_so: inYear.map((h) => ({
          ten_ky: h.ky_xet_duyet?.ten_ky,
          trang_thai: h.trang_thai,
          trang_thai_label: STATUS_LABEL[h.trang_thai] || h.trang_thai,
        })),
        tieu_chi: tieuChi,
        tong_minh_chung: seen.size,
        su_kien: {
          so_luong: events.length,
          tieu_bieu: events.slice(0, 3).map((e) => ({ id: e.id, title: e.title, start_time: e.start_time })),
        },
      },
    });
  } catch (err) {
    handleError(res, err, 'tongKet');
  }
};
