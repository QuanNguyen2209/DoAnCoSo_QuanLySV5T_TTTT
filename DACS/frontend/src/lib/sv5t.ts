// 5 tiêu chí "Sinh viên 5 tốt" dùng chung cho sảnh 3D, bộ lọc vinh danh và ảnh tổng kết.
// key trùng với backend (utils/criteria.js); thứ tự trùng với 5 trụ quanh bục cúp.
export type CriterionKey = "dao_duc" | "hoc_tap" | "the_luc" | "tinh_nguyen" | "hoi_nhap";

export interface CriterionInfo {
  key: CriterionKey;
  ten: string;
  color: string;
  bieu_tuong: string; // tên hình 3D trên trụ
  emoji: string;
  mo_ta: string;
  goi_y: string[];    // ví dụ minh chứng thường dùng
}

export const SV5T: CriterionInfo[] = [
  {
    key: "dao_duc",
    ten: "Đạo đức tốt",
    color: "#f43f5e",
    bieu_tuong: "Hoa sen",
    emoji: "🌸",
    mo_ta: "Có lối sống lành mạnh, chấp hành tốt nội quy, quy chế của nhà trường; kết quả rèn luyện đạt yêu cầu và không vi phạm kỷ luật.",
    goi_y: ["Kết quả đánh giá rèn luyện", "Học tập chủ nghĩa Mác – Lênin, tư tưởng Hồ Chí Minh", "Gương người tốt việc tốt"],
  },
  {
    key: "hoc_tap",
    ten: "Học tập tốt",
    color: "#3b82f6",
    bieu_tuong: "Mũ tốt nghiệp",
    emoji: "🎓",
    mo_ta: "Kết quả học tập đạt yêu cầu của kỳ xét; tích cực nghiên cứu khoa học, tham gia các cuộc thi học thuật.",
    goi_y: ["Bảng điểm trung bình học tập", "Đề tài nghiên cứu khoa học", "Giải thưởng cuộc thi học thuật"],
  },
  {
    key: "the_luc",
    ten: "Thể lực tốt",
    color: "#22c55e",
    bieu_tuong: "Vợt cầu lông",
    emoji: "🏸",
    mo_ta: "Rèn luyện thân thể thường xuyên, đạt chuẩn sức khoẻ hoặc tích cực tham gia các hoạt động thể dục thể thao.",
    goi_y: ["Danh hiệu Sinh viên khoẻ", "Giải thể thao các cấp", "Hoạt động thể dục thể thao của trường"],
  },
  {
    key: "tinh_nguyen",
    ten: "Tình nguyện tốt",
    color: "#f59e0b",
    bieu_tuong: "Ngọn đuốc",
    emoji: "🔥",
    mo_ta: "Tích cực tham gia các hoạt động tình nguyện vì cộng đồng như Mùa hè xanh, Xuân tình nguyện, hiến máu nhân đạo.",
    goi_y: ["Chiến dịch Mùa hè xanh", "Hiến máu nhân đạo", "Ngày tình nguyện, hoạt động vì cộng đồng"],
  },
  {
    key: "hoi_nhap",
    ten: "Hội nhập tốt",
    color: "#a855f7",
    bieu_tuong: "Quả địa cầu",
    emoji: "🌏",
    mo_ta: "Có trình độ ngoại ngữ, tin học, kỹ năng mềm; tham gia các hoạt động giao lưu, hội nhập trong và ngoài nước.",
    goi_y: ["Chứng chỉ ngoại ngữ, tin học", "Khoá kỹ năng mềm", "Hoạt động giao lưu quốc tế"],
  },
];

export const SV5T_BY_KEY = Object.fromEntries(SV5T.map((c) => [c.key, c])) as Record<CriterionKey, CriterionInfo>;

// Tìm tiêu chí gốc trong DB ứng với 1 key (theo tên, ví dụ "Học tập tốt" ↔ "hoc_tap")
export function matchCriterionName(name: string, key: CriterionKey) {
  const word = { dao_duc: "đạo đức", hoc_tap: "học tập", the_luc: "thể lực", tinh_nguyen: "tình nguyện", hoi_nhap: "hội nhập" }[key];
  return (name || "").toLowerCase().includes(word);
}
