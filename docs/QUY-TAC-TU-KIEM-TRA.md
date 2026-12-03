# Quy tắc tự kiểm tra

Mỗi quy tắc dưới đây sinh ra từ một sự cố CÓ THẬT của dự án này, có ghi ngày và hậu quả. Đọc trước khi sửa thứ gì
liên quan tới số liệu, bảng dẫn xuất, đồng bộ hay schema. Nêu rõ ưu / nhược / phương án thay thế cho mỗi thay đổi.

## A. Trước khi nói "đã sửa"

1. **Chạy lại đúng đường người dùng đi, trên production.** Chạy được ở `localhost` hay trong SQL Editor KHÔNG chứng
   minh gì: hai môi trường đó không có giới hạn 8 giây/câu lệnh của kết nối API, cũng không có giới hạn bộ nhớ của
   hàm Vercel. Ghi lại số trước và sau.
   *23/11/2026: `refresh_video_views` chạy tay 3,1 giây là xong, nhưng gọi qua app thì `statement timeout` — cột View
   đứng yên 2 ngày mà không ai biết.*

2. **Kiểm tra DB có đúng bản trong file không**, đừng tin "đã chạy migration rồi".
   `select position('<chuỗi đặc trưng>' in pg_get_functiondef('sales.<ten_ham>()'::regprocedure));`
   *23/11/2026: migration 105 đã chạy nhưng là BẢN ĐẦU, không phải bản tổng quát — suýt kết luận sai.*

3. **Một lần chạy thành công không kết thúc được một lỗi ngẫu nhiên.** Lỗi do hết giờ / treo / tranh chấp phải thử
   lại nhiều lần, hoặc tìm ra nguyên nhân rồi mới đóng.
   *25/11/2026: gọi `?video=inc` lần 1 timeout, lần 2 thành công. Nếu chỉ chạy lần 2 thì đã tưởng không có lỗi.*

## B. Lỗi không được phép im lặng

4. **Hàm dựng bảng dẫn xuất: lỗi phải `console.error` và ghi `core.sync_runs`**, không chỉ trả về trong object kết quả.
   Trả về rồi không ai đọc là lỗi biến mất.
   *23–25/11/2026: `growth: { error: ... }` bị bỏ qua suốt, cột View / View 3N sai nhiều ngày.*

5. **Bảng dẫn xuất phải có cách biết nó cũ, và trang phải HIỆN cảnh báo** — không chỉ dựa vào cron tự sửa. Người dùng
   phát hiện ra trước hệ thống là hỏng về thiết kế, không phải xui.

6. **Bước nặng bị cắt giữa chừng không ghi được nhật ký.** Phải có dấu vết tiến độ riêng (vd `core.settings`
   `evaluate_progress`) ghi theo từng giai đoạn, nếu không thì không biết nó chết ở đâu.
   *21–25/11/2026: `evaluate` bị giết, không có dòng `sync_runs` nào — mất 3 ngày mới khoanh được vùng.*

## C. Một số liệu, một nguồn

7. **Hai đường cùng tính một con số thì phải có đối chiếu tự động định kỳ.** Không có đối chiếu thì gộp làm một.
   *23–25/11/2026: cột View (bảng `video_views_daily`) và cờ Win Traffic (hàm `spu_traffic_gain`) lệch nhau nhiều
   ngày; chỉ phát hiện vì người dùng nhìn thấy "Win Traffic nhưng View 3N = 0".*

8. **Thêm một chiều lọc mới (thị trường, team, kho…): liệt kê TỪNG số liệu và ghi rõ chiều đó có áp dụng hay không.**
   Mặc định "áp cho tất cả" là sai.
   *23/11/2026: bộ lọc thị trường áp nhầm vào số bán → B0049 bán 36/7 ngày nhưng mất Win Đơn hàng và không thành
   Ngôi sao.*

## D. Giới hạn nền tảng — phải thuộc

9. **PostgREST cắt 1.000 dòng và KHÔNG báo lỗi.** Mọi lần đọc có thể vượt 1.000 dòng phải đi qua `fetchAll` /
   `fetchAllByKey` / `inChunks` (xem `src/lib/paging.ts`).
   *20/11/2026: đọc `rnd.products` bị cắt ở 1.000 dòng → 28 mã bị coi là "chưa có" → lỗi trùng `products_code_key`.*

10. **Kết nối API có hạn ~8 giây mỗi câu lệnh.** Hàm SQL gọi từ app phải đo bằng `EXPLAIN (ANALYZE)` và còn dư biên
    rộng, vì database lúc bận sẽ chậm hơn lúc đo. Gộp nhiều việc vào một hàm là cách chắc chắn để vượt hạn — tách ra
    thành nhiều lệnh gọi độc lập, mỗi lệnh tự thử lại khi timeout.
    *23/11/2026: `refresh_video_views` gọi `refresh_channel_market` bên trong → 10,7 giây → luôn hỏng khi gọi từ app.*

11. **Hàm Vercel: 300 giây VÀ có giới hạn bộ nhớ.** Bước nặng phải là route riêng với ngân sách riêng, không dồn vào
    cuối một lượt khác. Tiến trình bị giết vì hết bộ nhớ thì KHÔNG ném lỗi, không chạy `finally`, không ghi gì.
    *21/11/2026: `evaluate` (~140s) nằm cuối lượt đồng bộ → cả lượt vượt 300 giây → số liệu mẫu đứng yên 2 ngày.*

12. **`social.post_daily` upsert theo (bài, ngày).** Lượt đồng bộ sau trong CÙNG NGÀY ghi đè dòng cũ, nên so
    "ngày lớn nhất" KHÔNG phát hiện được dữ liệu đã đổi. Dùng mốc theo nội dung, hoặc cứ dựng lại.
    *25/11/2026: K0005 lúc 00:05 ghi 6.963 view, lúc 08:30 ghi 56.912 view, `max(date)` không đổi.*

## E. Khi sửa hai lần vẫn không được

13. **Dừng đoán.** Lấy tín hiệu chẩn đoán thật: log Vercel, dấu vết tiến độ, `EXPLAIN ANALYZE`, `pg_stat_activity`.
    Mỗi vòng "sửa mù → deploy → thử lại" tốn ~5 phút và làm nhiễu nguyên nhân thật.

14. **Đọc kiểu hỏng trước khi đặt giả thuyết.** Điểm chết ĐỨNG YÊN một chỗ = chỗ đó thật sự chậm hoặc treo. Điểm chết
    DI CHUYỂN giữa các lần chạy = không phải một chỗ cụ thể, nghi hết bộ nhớ hoặc bị nền tảng giết.
    *25/11/2026: `evaluate` chết ở `sales` (31s) rồi lần sau ở `products` (18s) — sửa timeout kết nối là sai hướng.*

## F. Trước khi đề xuất đổi schema

15. **Đọc TẤT CẢ truy vấn đang đọc bảng đó trước khi chọn khoá.**
    *25/11/2026: đề xuất khoá `(day, code, market, team)` là sai — `spu_query` lọc "Video đăng" theo Page nhưng
    "View" thì không; khoá đúng phải có `channel_id`.*

16. **Bảng dẫn xuất phải luôn "vứt đi dựng lại được".** Đừng đưa số tính toán (vd lượt tăng) vào bảng nguồn bằng
    trigger: dựng lại hết chỉ mất vài giây, còn trigger sai là hỏng dữ liệu gốc và phải tính lại toàn bộ để sửa.

17. **Đo dung lượng thật trước khi nói "gọn hơn":**
    `select relname, reltuples::bigint, pg_size_pretty(pg_total_relation_size(oid)) from pg_class where ...`

## G. Quy mô thay đổi

18. **Vừa sửa xong một cụm lỗi thì KHÔNG refactor ngay chính cụm đó.** Dọn dẹp không sửa lỗi nào; để hệ thống chạy
    yên vài ngày và có số liệu kiểm toán rồi hãy đụng vào.

19. **Thay đổi DB do người dùng tự chạy.** Viết migration vào `supabase/migrations/`, nêu rõ chạy xong thì gọi hàm
    nào, và nói trước kết quả kỳ vọng để đối chiếu.

20. **Trước khi đổi cách tính Win / số liệu: chạy câu SELECT so sánh danh sách trước và sau**, báo rõ mã nào đổi cờ.
    Không đổi khi chưa biết ai bị ảnh hưởng.
