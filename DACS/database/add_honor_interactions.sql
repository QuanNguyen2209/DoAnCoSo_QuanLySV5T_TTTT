-- ================================================================
-- MIGRATION: Tương tác trên tường vinh danh (lượt thích + lời chúc mừng)
-- Paste vào Supabase Dashboard → SQL Editor → New Query → Run
-- Chạy lại nhiều lần vẫn an toàn (IF NOT EXISTS).
-- ================================================================

-- ----------------------------------------------------------------
-- 1. Lượt thích: mỗi người dùng thích 1 sinh viên vinh danh tối đa 1 lần
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vinh_danh_luot_thich (
    id              SERIAL PRIMARY KEY,
    sinh_vien_id    INT NOT NULL,   -- sinh viên được vinh danh
    user_id         INT NOT NULL,   -- người thả tim
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT vinh_danh_luot_thich_sinh_vien_id_fkey FOREIGN KEY (sinh_vien_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT vinh_danh_luot_thich_user_id_fkey      FOREIGN KEY (user_id)      REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT vinh_danh_luot_thich_unique UNIQUE (sinh_vien_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_vd_luot_thich_sinh_vien ON vinh_danh_luot_thich(sinh_vien_id);
CREATE INDEX IF NOT EXISTS idx_vd_luot_thich_user      ON vinh_danh_luot_thich(user_id);

-- ----------------------------------------------------------------
-- 2. Lời chúc mừng gửi tới sinh viên đạt danh hiệu
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vinh_danh_loi_chuc (
    id              SERIAL PRIMARY KEY,
    sinh_vien_id    INT NOT NULL,   -- sinh viên được vinh danh
    user_id         INT NOT NULL,   -- người gửi lời chúc
    noi_dung        VARCHAR(300) NOT NULL CHECK (char_length(btrim(noi_dung)) > 0),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT vinh_danh_loi_chuc_sinh_vien_id_fkey FOREIGN KEY (sinh_vien_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT vinh_danh_loi_chuc_user_id_fkey      FOREIGN KEY (user_id)      REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_vd_loi_chuc_sinh_vien ON vinh_danh_loi_chuc(sinh_vien_id, created_at DESC);

-- Backend dùng service_role key nên bỏ qua RLS; bật RLS để chặn truy cập trực tiếp bằng anon key
ALTER TABLE vinh_danh_luot_thich ENABLE ROW LEVEL SECURITY;
ALTER TABLE vinh_danh_loi_chuc   ENABLE ROW LEVEL SECURITY;
