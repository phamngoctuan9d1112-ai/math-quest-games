# Math Quest – trạng thái bảo mật kinh tế

## Bản cập nhật 2026-12-14

- `app/api/game-economy/route.ts`: xác thực Supabase access token, kiểm tra đáp án từ dữ liệu JSON phía server, ghi nhận lượt làm câu hỏi, xác minh World/Chặng đã mở, cấp thưởng cố định, daily reward và mua vật phẩm.
- `app/api/minigame-reward/route.ts`: gọi RPC bằng Service Role sau khi xác minh access token; không nhận user ID từ trình duyệt.
- `app/page.tsx`: bỏ ghi XP/Coin trực tiếp trong `saveProgress()`; mọi thay đổi số dư nhận từ phản hồi API/RPC.
- `app/components/QuestPanel.tsx`, `app/components/dashboard/PlayerCard.tsx`, `app/components/WorldSelect.tsx`: Daily Quest nhận thưởng qua API.
- `supabase/migrations/20261214_secure_player_economy.sql`: trigger chặn thay đổi XP/Coin và tiến trình World từ role `anon`/`authenticated`; thêm bảng attempt/claim; RPC thưởng câu hỏi, hoàn thành World, daily reward, mua hàng và ledger.
- `.env.example`, `SECURITY_SETUP.md`: hướng dẫn cấu hình Service Role Key và triển khai migration.

## Thứ tự triển khai

1. Backup Supabase.
2. Nếu chưa chạy, áp dụng migration `20261212_security_hardening.sql`.
3. Nếu chưa chạy, áp dụng migration `20261213_admin_economy.sql`.
4. Áp dụng `20261214_secure_player_economy.sql`.
5. Thêm `SUPABASE_SERVICE_ROLE_KEY` vào môi trường server của Next.js/hosting.
6. Cài dependencies, chạy build và deploy ứng dụng mới.
7. Kiểm thử theo danh sách trong `SECURITY_SETUP.md`.

## Giới hạn cần biết

- Chưa thể xác nhận migration chạy thành công trên Supabase của chủ dự án vì không có quyền truy cập project database.
- Việc kiểm thử build cần chạy trong môi trường có đầy đủ npm dependencies; nếu môi trường đóng gói không tải được dependencies, cần chạy `npm ci && npm run build` trên máy phát triển/CI trước khi deploy.
- Mini game đã giới hạn thưởng cố định một lần/ngày, nhưng xác minh từng thao tác chơi vẫn ở client; không coi đây là chống bot tuyệt đối.
