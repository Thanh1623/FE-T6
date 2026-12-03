// Bộ định dạng ngày giờ VN (YYYY-MM-DD) DÙNG CHUNG — KHÔNG tạo `new Intl.DateTimeFormat` trong hàm được gọi nhiều lần.
// Mỗi bộ định dạng giữ bộ nhớ NGOÀI heap JavaScript (thư viện ICU), bộ dọn rác không thấy áp lực nên không giải phóng kịp: bước chấm điểm tạo hàng trăm
// nghìn bộ → bộ nhớ tiến trình phình tới ~1,9 GB (heap chỉ ~60 MB) → Vercel giết hàm, số liệu mẫu đứng yên từ 21/11/2026 (nhịp tim đo 26/11/2026).
export const VN_DAY_FMT = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
