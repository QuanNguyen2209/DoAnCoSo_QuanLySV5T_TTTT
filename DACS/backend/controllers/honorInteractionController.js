// Tương tác trên tường vinh danh: thả tim + gửi lời chúc mừng cho sinh viên đạt danh hiệu
const supabase = require('../config/db');
const { HttpError, handleError, requireId } = require('../utils/http');
const { isMissingSchema } = require('../utils/eventEvidence');
const { canSeeHonorRoll } = require('./vinhDanhController');

const MAX_LEN = 300;
const LIST_LIMIT = 50;
const MIGRATION_MSG = 'Tính năng lượt thích / lời chúc chưa sẵn sàng: quản trị viên cần chạy database/add_honor_interactions.sql';

// Chỉ tương tác khi bảng vinh danh đã công bố và sinh viên thật sự có hồ sơ được duyệt
async function assertHonoredStudent(user, rawId) {
  const svId = requireId(rawId, 'Mã sinh viên');
  if (!(await canSeeHonorRoll(user))) throw new HttpError(403, 'Bảng vinh danh chưa được công bố');
  const { data, error } = await supabase
    .from('ho_so')
    .select('id')
    .eq('sinh_vien_id', svId)
    .eq('trang_thai', 'approved')
    .limit(1);
  if (error) throw error;
  if (!data || data.length === 0) throw new HttpError(404, 'Sinh viên này chưa có trên tường vinh danh');
  return svId;
}

function schemaError(err) {
  if (isMissingSchema(err)) throw new HttpError(503, MIGRATION_MSG);
  throw err;
}

async function countLikes(svId) {
  const { count, error } = await supabase
    .from('vinh_danh_luot_thich')
    .select('id', { count: 'exact', head: true })
    .eq('sinh_vien_id', svId);
  if (error) schemaError(error);
  return count || 0;
}

// Chuẩn hoá nội dung: bỏ ký tự điều khiển, gộp khoảng trắng, cắt 2 đầu
function cleanMessage(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const toWish = (r) => ({
  id: r.id,
  noi_dung: r.noi_dung,
  created_at: r.created_at,
  nguoi_gui: r.nguoi_gui
    ? { id: r.nguoi_gui.id, ho_ten: r.nguoi_gui.ho_ten, avatar_url: r.nguoi_gui.avatar_url || null, role: r.nguoi_gui.role }
    : null,
});

const WISH_SELECT = 'id, noi_dung, created_at, user_id, nguoi_gui:users!vinh_danh_loi_chuc_user_id_fkey ( id, ho_ten, avatar_url, role )';

// ──────────────────────────────────────────────────
// GET /api/vinh-danh/:sinhVienId/tuong-tac
// Số lượt thích, mình đã thích chưa, 50 lời chúc mới nhất
// ──────────────────────────────────────────────────
exports.getInteractions = async (req, res) => {
  try {
    const svId = await assertHonoredStudent(req.user, req.params.sinhVienId);

    const [likeCount, myLike, wishes] = await Promise.all([
      supabase.from('vinh_danh_luot_thich').select('id', { count: 'exact', head: true }).eq('sinh_vien_id', svId),
      supabase.from('vinh_danh_luot_thich').select('id').eq('sinh_vien_id', svId).eq('user_id', req.user.id).limit(1),
      supabase.from('vinh_danh_loi_chuc').select(WISH_SELECT, { count: 'exact' })
        .eq('sinh_vien_id', svId).order('created_at', { ascending: false }).limit(LIST_LIMIT),
    ]);
    const err = likeCount.error || myLike.error || wishes.error;
    if (err) {
      if (isMissingSchema(err)) {
        return res.json({
          success: true,
          data: { san_sang: false, luot_thich: 0, da_thich: false, so_loi_chuc: 0, loi_chuc: [] },
          message: MIGRATION_MSG,
        });
      }
      throw err;
    }

    res.json({
      success: true,
      data: {
        san_sang: true,
        luot_thich: likeCount.count || 0,
        da_thich: (myLike.data || []).length > 0,
        so_loi_chuc: wishes.count || 0,
        loi_chuc: (wishes.data || []).map(toWish),
      },
    });
  } catch (err) {
    handleError(res, err, 'honorInteraction');
  }
};

// ──────────────────────────────────────────────────
// POST /api/vinh-danh/:sinhVienId/thich — bật / tắt lượt thích
// ──────────────────────────────────────────────────
exports.toggleLike = async (req, res) => {
  try {
    const svId = await assertHonoredStudent(req.user, req.params.sinhVienId);

    const { data: existing, error: findErr } = await supabase
      .from('vinh_danh_luot_thich')
      .select('id')
      .eq('sinh_vien_id', svId)
      .eq('user_id', req.user.id)
      .limit(1);
    if (findErr) schemaError(findErr);

    let liked;
    if (existing && existing.length > 0) {
      const { error } = await supabase.from('vinh_danh_luot_thich').delete().eq('id', existing[0].id);
      if (error) throw error;
      liked = false;
    } else {
      const { error } = await supabase
        .from('vinh_danh_luot_thich')
        .insert({ sinh_vien_id: svId, user_id: req.user.id });
      // 23505: bấm 2 lần cùng lúc → bản ghi đã có, coi như đã thích
      if (error && error.code !== '23505') schemaError(error);
      liked = true;
    }

    res.json({ success: true, data: { da_thich: liked, luot_thich: await countLikes(svId) } });
  } catch (err) {
    handleError(res, err, 'honorInteraction');
  }
};

// ──────────────────────────────────────────────────
// POST /api/vinh-danh/:sinhVienId/loi-chuc — gửi lời chúc mừng
// Body: { noi_dung }
// ──────────────────────────────────────────────────
exports.addWish = async (req, res) => {
  try {
    const svId = await assertHonoredStudent(req.user, req.params.sinhVienId);
    const noiDung = cleanMessage(req.body?.noi_dung);
    if (!noiDung) throw new HttpError(400, 'Vui lòng nhập lời chúc');
    if (noiDung.length > MAX_LEN) throw new HttpError(400, `Lời chúc tối đa ${MAX_LEN} ký tự`);

    const { data, error } = await supabase
      .from('vinh_danh_loi_chuc')
      .insert({ sinh_vien_id: svId, user_id: req.user.id, noi_dung: noiDung })
      .select(WISH_SELECT)
      .single();
    if (error) schemaError(error);

    res.status(201).json({ success: true, data: toWish(data), message: 'Đã gửi lời chúc mừng' });
  } catch (err) {
    handleError(res, err, 'honorInteraction');
  }
};

// ──────────────────────────────────────────────────
// DELETE /api/vinh-danh/loi-chuc/:id
// Người gửi, chính sinh viên được chúc, hoặc admin được xoá
// ──────────────────────────────────────────────────
exports.removeWish = async (req, res) => {
  try {
    const id = requireId(req.params.id, 'Mã lời chúc');
    const { data: wish, error } = await supabase
      .from('vinh_danh_loi_chuc')
      .select('id, user_id, sinh_vien_id')
      .eq('id', id)
      .maybeSingle();
    if (error) schemaError(error);
    if (!wish) throw new HttpError(404, 'Không tìm thấy lời chúc');

    const me = req.user;
    const allowed = me.role === 'admin' || wish.user_id === me.id || wish.sinh_vien_id === me.id;
    if (!allowed) throw new HttpError(403, 'Bạn không thể xoá lời chúc này');

    const { error: delErr } = await supabase.from('vinh_danh_loi_chuc').delete().eq('id', id);
    if (delErr) throw delErr;
    res.json({ success: true, message: 'Đã xoá lời chúc' });
  } catch (err) {
    handleError(res, err, 'honorInteraction');
  }
};
