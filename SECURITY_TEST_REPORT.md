# Báo cáo kiểm thử bản vá XP/Coin

Ngày: 2026-12-13

## Đã kiểm tra tĩnh và đạt

- 76 file dữ liệu World có JSON hợp lệ.
- Mỗi World có đủ `stage1`, `stage2`, `stage3`; ID câu hỏi không trùng trong cùng World; đáp án có cấu trúc cần thiết.
- Không còn thao tác tăng/giảm XP/Coin bằng state setter ở client.
- `saveProgress()` không còn ghi XP/Coin hoặc tiến trình World lên `profiles`.
- Luồng trả lời, hoàn thành World, daily reward và mua hàng gọi API server.
- API xác thực access token, dùng Service Role Key phía server, kiểm tra đáp án từ JSON gốc và dùng RPC có quyền execute chỉ dành cho `service_role`.
- Migration có trigger chặn cập nhật trực tiếp XP/Coin và tiến trình World từ `anon`/`authenticated`.
- Kiểm tra cân bằng dấu ngoặc và cặp dollar-quote trong migration.

## Chưa thể kiểm tra trong môi trường đóng gói

- `npm ci` không hoàn tất vì môi trường không tải được một package từ npm registry (`zwitch@2.0.4`). Vì vậy chưa thể xác nhận `npm run build` hoặc chạy ứng dụng end-to-end ở đây.
- Không có kết nối tới Supabase của chủ dự án và không có PostgreSQL local, nên migration chưa được thực thi trên database thật.
- Mini game vẫn cấp thưởng cố định tối đa một lần/ngày từ server, nhưng chưa xác minh từng thao tác chơi trên server; đây không phải chống bot tuyệt đối.

Trước khi deploy production, chạy `npm ci`, `npm run build`, áp dụng migration lên Supabase test/staging và hoàn tất checklist trong `SECURITY_SETUP.md`.
