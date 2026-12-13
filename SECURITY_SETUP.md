# Hướng dẫn triển khai bảo mật Math Quest

## 1. Biến môi trường bắt buộc

Giữ các biến hiện có và bổ sung `SUPABASE_SERVICE_ROLE_KEY` trong môi trường chạy Next.js:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (**chỉ phía server**, tuyệt đối không thêm tiền tố `NEXT_PUBLIC_`)
- `GROQ_API_KEY` (nếu dùng AI)
- `GEMINI_API_KEY` (nếu dùng tính năng models)

Có thể sao chép `.env.example` thành `.env.local` rồi điền giá trị thật. Không commit `.env.local` và không gửi Service Role Key cho người chơi.

## 2. Chạy migration theo đúng thứ tự

Trước khi chạy, tạo backup database. Mở Supabase Dashboard → SQL Editor và chạy lần lượt:

1. `supabase/migrations/20261212_security_hardening.sql`
2. `supabase/migrations/20261213_admin_economy.sql`
3. `supabase/migrations/20261214_secure_player_economy.sql`

Migration mới tạo bảng theo dõi lần làm câu hỏi, lượt nhận thưởng theo ngày và vật phẩm đã mua; khóa cập nhật XP/Coin trực tiếp từ `anon`/`authenticated`; khóa cập nhật tiến trình World từ client; chuyển việc xác minh đáp án, thưởng, mua vật phẩm và mở khóa World sang API/RPC phía server.

> Nếu hai migration đầu đã chạy trước đó trên Supabase, không cần chạy lại. Chỉ chạy migration `20261214_secure_player_economy.sql`.

## 3. Cấp quyền Admin

Trong Supabase → Authentication → Users, sao chép UUID tài khoản quản trị và chạy:

```sql
insert into public.admin_users(user_id)
values ('UUID_TAI_KHOAN_ADMIN')
on conflict (user_id) do nothing;
```

Không dùng email hard-code trong frontend để cấp quyền.

## 4. Cài đặt và triển khai ứng dụng

```bash
npm ci
npm run build
npm run start
```

Cập nhật biến môi trường trên hosting (ví dụ Vercel) rồi deploy lại. Đặc biệt phải thêm `SUPABASE_SERVICE_ROLE_KEY` vào Environment Variables của hosting; chỉ đặt ở `.env.local` trên máy cá nhân là chưa đủ.

## 5. Những luồng đã chuyển sang server

- Câu trả lời trắc nghiệm, đúng/sai và trả lời ngắn: server đọc bộ câu hỏi gốc, tự kiểm tra đáp án và tính mức thưởng cố định.
- Mỗi câu hỏi chỉ được nhận XP/Coin một lần cho mỗi tài khoản và World/Chặng.
- Tiến trình Chặng chỉ được server nâng sau khi đã ghi nhận lần làm tất cả câu hỏi của chặng trước.
- Hoàn thành World: server kiểm tra đã làm đủ câu hỏi của cả ba chặng, thưởng lần đầu và mở khóa World kế tiếp.
- Daily Quest: server yêu cầu ít nhất 5 câu trả lời đúng được xác minh trong ngày UTC và chỉ cho nhận một lần/ngày.
- Daily login và mini game: mỗi tài khoản nhận tối đa một lần/ngày; mini game có RPC chỉ được gọi từ server.
- Mua vật phẩm: giá do database quy định, kiểm tra số dư và trừ Coin trong transaction.
- Admin: RPC `admin_adjust_balance(...)` vẫn kiểm tra `admin_users`, ghi `economy_ledger` và `admin_audit_log`.

## 6. Kiểm thử sau khi triển khai

Dùng tài khoản thử nghiệm, không thử trực tiếp trên tài khoản có dữ liệu quan trọng:

1. Đăng nhập, mở DevTools và thử cập nhật `profiles.xp` hoặc `profiles.coins` trực tiếp. Database phải từ chối.
2. Gọi `/api/game-economy` với đáp án sai: không được cộng XP/Coin.
3. Gửi lại request cùng câu hỏi đã nhận thưởng: số dư không tăng lần hai.
4. Gọi API cho World chưa mở hoặc Chặng chưa đến: server phải từ chối.
5. Làm đủ các câu hỏi của từng Chặng: tiến trình phải được cập nhật và có thể đi tiếp.
6. Hoàn thành đủ ba Chặng: nhận thưởng World lần đầu và mở khóa World kế tiếp. Gửi lại request không được nhận thưởng lần hai.
7. Daily Quest trước khi có 5 câu đúng trong ngày: server từ chối; sau khi đủ điều kiện chỉ nhận một lần.
8. Mua vật phẩm: thử sửa giá gửi từ trình duyệt; giá tính phải theo bảng giá phía database. Thử mua khi không đủ Coin và mua lại vật phẩm không stack.
9. Mini game: nhận thưởng lần đầu, gửi lại request cùng ngày không được cộng thêm.
10. Admin điều chỉnh thử trên tài khoản test; xác nhận có bản ghi trong `economy_ledger` và `admin_audit_log`.

## 7. Lưu ý vận hành

- Không bao giờ đưa `SUPABASE_SERVICE_ROLE_KEY` vào mã frontend, biến `NEXT_PUBLIC_*`, Git hoặc file ZIP gửi cho người chơi.
- Nếu dự án Supabase của bạn có schema khác với cấu trúc mà mã nguồn đang sử dụng (đặc biệt kiểu cột `unlocked_worlds`, `sub_node_progress`), kiểm tra schema trước khi chạy migration.
- Các câu hỏi được xác minh dựa trên JSON trong bundle server; nếu cập nhật câu hỏi, deploy lại ứng dụng.
- Mini game hiện giới hạn thưởng ở một lần/ngày và cấp số thưởng cố định từ server. Việc xác minh toàn bộ thao tác điều khiển bên trong mini game vẫn không phải mô phỏng server-authoritative từng bước.
