import { createClient } from "@supabase/supabase-js";
import { getAuthenticatedUser } from "../../lib/server-auth";

export async function POST(req: Request) {
  const { user, error: authError } = await getAuthenticatedUser(req);
  if (!user) {
    return Response.json({ success: false, error: authError }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json({ success: false, error: "Máy chủ chưa được cấu hình." }, { status: 500 });
  }

  // RPC chỉ cấp quyền service_role; user_id lấy từ token đã xác thực, không nhận từ body.
  const userDb = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await userDb.rpc("claim_minigame_daily_reward", { p_user_id: user.id });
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
