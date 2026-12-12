import { createClient } from "@supabase/supabase-js";

/**
 * Xác thực access token do Supabase phát hành.
 * Không tin user_id gửi từ trình duyệt.
 */
export async function getAuthenticatedUser(req: Request) {
  const authorization = req.headers.get("authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) return { user: null, error: "Bạn cần đăng nhập." };

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    console.error("Missing Supabase public environment variables.");
    return { user: null, error: "Máy chủ chưa được cấu hình Supabase." };
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data, error } = await authClient.auth.getUser(token);
  if (error || !data.user) return { user: null, error: "Phiên đăng nhập không hợp lệ." };

  return { user: data.user, error: null };
}
