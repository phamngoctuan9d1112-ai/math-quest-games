import { createClient } from "@supabase/supabase-js";
import { getAuthenticatedUser } from "../../lib/server-auth";

export const runtime = "nodejs";

type Stage = 1 | 2 | 3;

/** Lỗi do yêu cầu của người chơi (hiển thị được cho họ). Các lỗi khác chỉ ghi log, không lộ chi tiết nội bộ. */
class UserError extends Error {}

function toPublicError(error: unknown): { message: string; status: number } {
  if (error instanceof UserError) return { message: error.message, status: 400 };
  const e = error as { code?: string; message?: string } | null;
  const msg = typeof e?.message === "string" ? e.message : "";
  // Hàm SQL của dự án báo lỗi cho người chơi bằng tiếng Việt (có ký tự ngoài ASCII)
  if (msg && (e?.code === "22023" || e?.code === "42501") && /[^\x00-\x7F]/.test(msg)) return { message: msg, status: 400 };
  if (msg.includes("World stage has not been completed")) {
    return { message: "Bạn cần trả lời hết các câu của Chặng 3 trước khi nhận thưởng.", status: 400 };
  }
  return { message: "Không thể xử lý giao dịch lúc này. Hãy thử lại sau.", status: 500 };
}
// Tỉ lệ câu đúng tối thiểu để nhận thưởng hoàn thành World (người chơi thật chỉ được sai vài câu vì còn tim)
const COMPLETION_MIN_CORRECT = 0.8;

const norm = (value: unknown) => String(value ?? "").trim().toLocaleLowerCase("vi-VN").replace(/\s+/g, "").replace(/,/g, ".");

const worldLoaders: Record<number, () => Promise<{ default: any }>> = {
  1: () => import("../../../app/data/questions/world1.json"),
  2: () => import("../../../app/data/questions/world2.json"),
  3: () => import("../../../app/data/questions/world3.json"),
  4: () => import("../../../app/data/questions/world4.json"),
  5: () => import("../../../app/data/questions/world5.json"),
  6: () => import("../../../app/data/questions/world6.json"),
  7: () => import("../../../app/data/questions/world7.json"),
  8: () => import("../../../app/data/questions/world8.json"),
  9: () => import("../../../app/data/questions/world9.json"),
  10: () => import("../../../app/data/questions/world10.json"),
  11: () => import("../../../app/data/questions/world11.json"),
  12: () => import("../../../app/data/questions/world12.json"),
  13: () => import("../../../app/data/questions/world13.json"),
  14: () => import("../../../app/data/questions/world14.json"),
  15: () => import("../../../app/data/questions/world15.json"),
  16: () => import("../../../app/data/questions/world16.json"),
  17: () => import("../../../app/data/questions/world17.json"),
  18: () => import("../../../app/data/questions/world18.json"),
  19: () => import("../../../app/data/questions/world19.json"),
  20: () => import("../../../app/data/questions/world20.json"),
  21: () => import("../../../app/data/questions/world21.json"),
  22: () => import("../../../app/data/questions/world22.json"),
  23: () => import("../../../app/data/questions/world23.json"),
  24: () => import("../../../app/data/questions/world24.json"),
  25: () => import("../../../app/data/questions/world25.json"),
  26: () => import("../../../app/data/questions/world26.json"),
  27: () => import("../../../app/data/questions/world27.json"),
  28: () => import("../../../app/data/questions/world28.json"),
  29: () => import("../../../app/data/questions/world29.json"),
  30: () => import("../../../app/data/questions/world30.json"),
  31: () => import("../../../app/data/questions/world31.json"),
  32: () => import("../../../app/data/questions/world32.json"),
  33: () => import("../../../app/data/questions/world33.json"),
  34: () => import("../../../app/data/questions/world34.json"),
  35: () => import("../../../app/data/questions/world35.json"),
  36: () => import("../../../app/data/questions/world36.json"),
  37: () => import("../../../app/data/questions/world37.json"),
  38: () => import("../../../app/data/questions/world38.json"),
  39: () => import("../../../app/data/questions/world39.json"),
  40: () => import("../../../app/data/questions/world40.json"),
  41: () => import("../../../app/data/questions/world41.json"),
  42: () => import("../../../app/data/questions/world42.json"),
  43: () => import("../../../app/data/questions/world43.json"),
  44: () => import("../../../app/data/questions/world44.json"),
  45: () => import("../../../app/data/questions/world45.json"),
  46: () => import("../../../app/data/questions/world46.json"),
  47: () => import("../../../app/data/questions/world47.json"),
  48: () => import("../../../app/data/questions/world48.json"),
  49: () => import("../../../app/data/questions/world49.json"),
  50: () => import("../../../app/data/questions/world50.json"),
  51: () => import("../../../app/data/questions/world51.json"),
  52: () => import("../../../app/data/questions/world52.json"),
  53: () => import("../../../app/data/questions/world53.json"),
  54: () => import("../../../app/data/questions/world54.json"),
  55: () => import("../../../app/data/questions/world55.json"),
  56: () => import("../../../app/data/questions/world56.json"),
  57: () => import("../../../app/data/questions/world57.json"),
  58: () => import("../../../app/data/questions/world58.json"),
  59: () => import("../../../app/data/questions/world59.json"),
  60: () => import("../../../app/data/questions/world60.json"),
  61: () => import("../../../app/data/questions/world61.json"),
  62: () => import("../../../app/data/questions/world62.json"),
  63: () => import("../../../app/data/questions/world63.json"),
  64: () => import("../../../app/data/questions/world64.json"),
  65: () => import("../../../app/data/questions/world65.json"),
  66: () => import("../../../app/data/questions/world66.json"),
  67: () => import("../../../app/data/questions/world67.json"),
  68: () => import("../../../app/data/questions/world68.json"),
  69: () => import("../../../app/data/questions/world69.json"),
  70: () => import("../../../app/data/questions/world70.json"),
  71: () => import("../../../app/data/questions/world71.json"),
  72: () => import("../../../app/data/questions/world72.json"),
  73: () => import("../../../app/data/questions/world73.json"),
  74: () => import("../../../app/data/questions/world74.json"),
  75: () => import("../../../app/data/questions/world75.json"),
  76: () => import("../../../app/data/questions/world76.json"),
};

async function loadWorld(worldId: number) {
  if (!Number.isInteger(worldId) || worldId < 1 || worldId > 79) throw new UserError("World không hợp lệ.");
  const loader = worldLoaders[worldId];
  if (!loader) throw new UserError("World này chưa có câu hỏi.");
  return (await loader()).default as Record<string, Array<{ id: string; type: string; answer?: string | number; subQuestions?: Array<{label:string;correctAnswer:string}> }>>;
}

export async function POST(req: Request) {
  const { user, error: authError } = await getAuthenticatedUser(req);
  if (!user) return Response.json({ success: false, error: authError }, { status: 401 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return Response.json({ success: false, error: "Máy chủ chưa được cấu hình." }, { status: 500 });

  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") throw new UserError("Dữ liệu gửi lên không hợp lệ.");
    const action = String(body.action ?? "");

    if (action === "answer") {
      const worldId = Number(body.worldId);
      const stage = Number(body.stage) as Stage;
      const questionId = String(body.questionId ?? "");
      if (![1,2,3].includes(stage) || !questionId || questionId.length > 100) throw new UserError("Thông tin câu hỏi không hợp lệ.");
      const world = await loadWorld(worldId);
      const stageQuestions = world[`stage${stage}`] ?? [];
      const q = stageQuestions.find(item => item.id === questionId);
      if (!q) throw new UserError("Câu hỏi không thuộc World/Chặng này.");
      const { data: progression, error: progressionError } = await db.from("profiles")
        .select("pet,unlocked_worlds,sub_node_progress").eq("id", user.id).single();
      if (progressionError) throw progressionError;
      const unlocked = Array.isArray(progression.unlocked_worlds) ? progression.unlocked_worlds.map(Number) : [];
      const currentStage = Number(progression.sub_node_progress?.[String(worldId)] ?? 1);
      if (!unlocked.includes(worldId)) throw new UserError("World này chưa được mở khóa.");
      if (stage > currentStage) throw new UserError("Bạn cần hoàn thành chặng trước đó.");

      const { error: attemptError } = await db.from("game_question_attempts").upsert({
        user_id: user.id, world_id: worldId, stage, question_id: questionId,
        last_attempt_at: new Date().toISOString(),
      }, { onConflict: "user_id,world_id,stage,question_id", ignoreDuplicates: false });
      if (attemptError) throw attemptError;
      if (stage < 3) {
        const { count, error: countError } = await db.from("game_question_attempts")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id).eq("world_id", worldId).eq("stage", stage);
        if (countError) throw countError;
        if ((count ?? 0) >= stageQuestions.length && currentStage <= stage) {
          const nextProgress = { ...(progression.sub_node_progress ?? {}), [String(worldId)]: stage + 1 };
          const { error: advanceError } = await db.from("profiles").update({ sub_node_progress: nextProgress }).eq("id", user.id);
          if (advanceError) throw advanceError;
        }
      }

      let correct = false;
      if (stage === 2) {
        const submitted = body.answers && typeof body.answers === "object" ? body.answers as Record<string,string> : {};
        correct = !!q.subQuestions?.length && q.subQuestions.every(part => submitted[part.label] === part.correctAnswer);
      } else {
        correct = norm(body.answer) === norm(q.answer);
      }
      if (!correct) return Response.json({ success: true, correct: false });

      const pet = progression?.pet;
      const xp = stage === 1 ? 10 : stage === 2 ? 15 : 20;
      let coins = stage === 1 ? 5 : stage === 2 ? 10 : 15;
      if (pet === "🐶") coins += stage === 1 ? 1 : 1;
      if (pet === "🐱") coins += stage === 1 ? 2 : 2;
      if (pet === "🐉") coins += stage === 1 ? 5 : 5;
      const { data, error } = await db.rpc("award_game_answer", {
        p_user_id: user.id, p_world_id: worldId, p_stage: stage,
        p_question_id: questionId, p_xp: xp, p_coins: coins,
      });
      if (error) throw error;
      const result = Array.isArray(data) ? data[0] : data;
      return Response.json({ success: true, correct: true, ...result });
    }

    if (action === "world_complete") {
      const worldId = Number(body.worldId);
      const world = await loadWorld(worldId);
      const required = (world.stage3 ?? []).map(q => q.id);
      if (!required.length) throw new UserError("World chưa có câu hỏi ở Chặng 3.");

      // Lượt "đã gửi đáp án" thì ai cũng gửi được. Điều kiện thật: số câu đã được máy chủ chấm ĐÚNG
      // (game_answer_claims chỉ có dòng khi đáp án đúng) phải đạt ít nhất 80% tổng số câu của World.
      const total = [1, 2, 3].reduce((n, st) => n + (world[`stage${st}`]?.length ?? 0), 0);
      const needed = Math.ceil(total * COMPLETION_MIN_CORRECT);
      const { count: correctCount, error: claimsError } = await db.from("game_answer_claims")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id).eq("world_id", worldId);
      if (claimsError) throw claimsError;
      if ((correctCount ?? 0) < needed) {
        throw new UserError(`Cần trả lời đúng ít nhất ${needed}/${total} câu của World này để nhận thưởng hoàn thành.`);
      }
      const { data, error } = await db.rpc("award_world_completion", {
        p_user_id: user.id, p_world_id: worldId, p_required_question_ids: required,
      });
      if (error) throw error;
      return Response.json({ success: true, ...(Array.isArray(data) ? data[0] : data) });
    }

    if (action === "purchase") {
      const itemId = String(body.itemId ?? "");
      const { data, error } = await db.rpc("purchase_game_item", { p_user_id: user.id, p_item_id: itemId });
      if (error) throw error;
      return Response.json({ success: true, ...(Array.isArray(data) ? data[0] : data) });
    }

    if (action === "daily_login" || action === "daily_quest") {
      const { data, error } = await db.rpc("claim_daily_economy", { p_user_id: user.id, p_claim_type: action });
      if (error) throw error;
      return Response.json({ success: true, ...(Array.isArray(data) ? data[0] : data) });
    }

    return Response.json({ success: false, error: "Hành động không được hỗ trợ." }, { status: 400 });
  } catch (error) {
    console.error("GAME ECONOMY ERROR", error);
    const { message, status } = toPublicError(error);
    return Response.json({ success: false, error: message }, { status });
  }
}
