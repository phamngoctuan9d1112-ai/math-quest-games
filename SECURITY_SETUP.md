# Hướng dẫn áp dụng bản vá bảo mật

## 1. Cấu hình biến môi trường

Giữ các biến đang dùng và kiểm tra server có:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (chỉ dùng ở server, tuyệt đối không đặt tiền tố `NEXT_PUBLIC_`)
- `GROQ_API_KEY`

Không commit `.env.local` lên Git.

## 2. Chạy migration Supabase

Mở Supabase Dashboard → SQL Editor, chạy:
`supabase/migrations/20261212_security_hardening.sql`

Migration tạo:
- Giới hạn 20 request AI / tài khoản / 1 giờ.
- RPC nhận thưởng mini game, mỗi user 1 lần/ngày theo UTC.
- Danh sách `admin_users` và RPC `is_admin()`.

## 3. Cấp quyền Admin

Trong Supabase → Authentication → Users, sao chép UUID của tài khoản admin. Chạy SQL:

```sql
insert into public.admin_users(user_id)
values ('UUID_TAI_KHOAN_ADMIN')
on conflict (user_id) do nothing;
```

Không dùng email hard-code trong frontend để cấp quyền.

## 4. Triển khai ứng dụng

Cài dependencies nếu cần, sau đó chạy:

```bash
npm install
npm run build
```

Triển khai lại Next.js sau khi đã thêm migration và các biến môi trường.

## 5. Những điểm cần kiểm tra sau khi triển khai

- Đăng xuất rồi gọi `/api/ai-solve` hoặc `/api/ai-chat`: phải nhận HTTP 401.
- Đăng nhập, gọi AI quá 20 lần trong một giờ: phải nhận HTTP 429.
- Dùng hai tài khoản khác nhau: không thể dùng `sessionId` của tài khoản còn lại.
- Nhận thưởng mini game lần đầu: được cộng 40 XP và 15 Coin.
- Gửi lại request nhận thưởng trong cùng ngày hoặc xóa localStorage: không được cộng thêm.
- Tài khoản không có trong `admin_users` không được xem dữ liệu Admin. Kiểm tra cả RLS policies của `profiles` và `player_events`.

## 6. Lưu ý quan trọng về XP/Coin ngoài mini game

Bản vá đã chuyển phần thưởng mini game sang RPC phía database. Tuy nhiên, project hiện còn luồng gameplay khác cập nhật `xp` và `coins` thông qua `saveProgress()` từ trình duyệt. Vì vậy **chưa được xem là đã khóa hoàn toàn việc tự sửa XP/Coin**.

Không nên bật trigger chặn cập nhật XP/Coin ngay khi chưa chuyển toàn bộ luồng thưởng còn lại (hoàn thành World, nhiệm vụ, achievement...) sang RPC/server, vì sẽ làm mất khả năng lưu một số phần thưởng hợp lệ. Bước tiếp theo là gom toàn bộ logic cộng/trừ XP/Coin vào các RPC có kiểm tra điều kiện ở database, sau đó mới khóa quyền update trực tiếp các cột này.

Tương tự, hãy rà soát các RLS policies cũ. Supabase kết hợp các policy permissive bằng OR, nên policy mới không vô hiệu hóa một policy cũ đang cho phép đọc/ghi quá rộng.
