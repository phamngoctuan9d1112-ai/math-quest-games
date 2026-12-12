import { createClient } from "@supabase/supabase-js";
import { getAuthenticatedUser } from "../../lib/server-auth";

export async function POST(req: Request) {
  const { user, error: authError } = await getAuthenticatedUser(req);
  if (!user) {
    return Response.json({ success: false, error: authError }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return Response.json({ success: false, error: "Máy chủ chưa được cấu hình." }, { status: 500 });
  }

  // Dùng JWT người chơi để auth.uid() trong RPC là tài khoản đang đăng nhập.
  const userDb = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: req.headers.get("authorization")! } },
  });

  const { data, error } = await userDb.rpc("claim_minigame_daily_reward");
  if (error) {
    console.error("MINIGAME REWARD RPC ERROR", error);
    return Response.json({ success: false, error: "Không thể nhận thưởng lúc này." }, { status: 500 });
  }

  const result = Array.isArray(data) ? data[0] : data;
  if (!result?.claimed) {
    return Response.json({ success: true, claimed: false, error: "Bạn đã nhận thưởng hôm nay." });
  }

  return Response.json({
    success: true,
    claimed: true,
    xp: result.xp,
    coins: result.coins,
  });
}
