import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { normalizeQuestion } from "../../lib/normalizeQuestion";
import { getAuthenticatedUser } from "../../lib/server-auth";

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY!,
  baseURL: "https://api.groq.com/openai/v1",
});

const adminDb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

function createHash(text: string) {
  return crypto.createHash("sha256").update(text.trim()).digest("hex");
}

async function consumeRateLimit(userId: string) {
  const { data, error } = await adminDb.rpc("consume_ai_rate_limit", {
    p_user_id: userId,
    p_limit: 20,
    p_window_seconds: 3600,
  });
  if (error) {
    console.error("AI rate limit error:", error);
    throw new Error("Không thể kiểm tra giới hạn sử dụng AI.");
  }
  return data === true;
}

export async function POST(req: Request) {
  try {
    const { user, error: authError } = await getAuthenticatedUser(req);
    if (!user) {
      return Response.json({ success: false, error: authError }, { status: 401 });
    }

    const allowed = await consumeRateLimit(user.id);
    if (!allowed) {
      return Response.json(
        { success: false, error: "Bạn đã dùng hết 20 lượt AI trong 1 giờ. Hãy thử lại sau." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const type = typeof body.type === "string" ? body.type : "";
    const question = typeof body.question === "string" ? body.question.trim() : "";
    const options = Array.isArray(body.options) ? body.options.slice(0, 10) : [];
    const subQuestions = Array.isArray(body.subQuestions) ? body.subQuestions.slice(0, 10) : [];

    if (!question || question.length > 6000) {
      return Response.json({ success: false, error: "Đề bài không hợp lệ hoặc quá dài." }, { status: 400 });
    }

    const normalized = JSON.stringify({
      type,
      question: normalizeQuestion(question),
      options,
      subQuestions,
    });
    const questionHash = createHash(normalized);

    const { data: cache, error: cacheError } = await adminDb
      .from("ai_cache")
      .select("id, answer, usage_count")
      .eq("question_hash", questionHash)
      .maybeSingle();

    if (cacheError) console.error("AI cache read error:", cacheError);

    if (cache) {
      await adminDb.from("ai_cache")
        .update({
          usage_count: (cache.usage_count ?? 0) + 1,
          updated_at: new Date().toISOString(),
        })
        .eq("id", cache.id);

      return Response.json({ success: true, answer: cache.answer, cached: true });
    }

    let prompt = "";
    if (type === "multiple-choice") {
      prompt = `Bạn là giáo viên Toán THPT Việt Nam.\n\nĐề bài:\n${question}\n\nCác đáp án:\n${options.map((o: unknown, i: number) => `${String.fromCharCode(65 + i)}. ${String(o)}`).join("\n")}\n\nPhân tích đề, giải thích từng bước và đưa ra gợi ý chi tiết. Không đưa đáp án cuối cùng.`;
    } else if (type === "true-false") {
      prompt = `Bạn là giáo viên Toán THPT Việt Nam.\n\nĐề bài:\n${question}\n\nCác mệnh đề:\n${subQuestions.map((q: any) => `${String(q.label ?? "")}) ${String(q.text ?? "")}`).join("\n")}\n\nPhân tích và hướng dẫn từng mệnh đề, chỉ đưa gợi ý, không kết luận đáp án thay học sinh.`;
    } else {
      prompt = `Bạn là giáo viên Toán THPT Việt Nam.\n\nĐề bài:\n${question}\n\nHãy giải thích từng bước, rõ ràng, chọn cách ngắn gọn nếu có nhiều cách. Chỉ đưa gợi ý, không đưa đáp án cuối cùng.`;
    }

    const completion = await client.chat.completions.create({
      model: "openai/gpt-oss-120b",
      temperature: 0.2,
      messages: [
        { role: "system", content: "Bạn là giáo viên Toán THPT Việt Nam. Luôn giải đúng, trình bày từng bước rõ ràng." },
        { role: "user", content: prompt },
      ],
    });

    const answer = completion.choices[0]?.message?.content ?? "Không có phản hồi.";
    const { error: insertError } = await adminDb.from("ai_cache").insert({
      question_hash: questionHash,
      question: normalized,
      answer,
      source: "groq",
    });
    if (insertError) console.error("AI cache insert error:", insertError);

    return Response.json({ success: true, answer, cached: false });
  } catch (err: any) {
    console.error("AI SOLVE ERROR", err);
    return Response.json(
      { success: false, error: "Không thể xử lý yêu cầu AI lúc này." },
      { status: 500 }
    );
  }
}
