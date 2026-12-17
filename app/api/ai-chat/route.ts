import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";
import { ChatCompletionMessageParam } from "openai/resources/chat/completions";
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
    if (!user) return Response.json({ success: false, error: authError }, { status: 401 });

    const body = await req.json();
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!sessionId || !message || message.length > 4000) {
      return Response.json({ success: false, error: "Tin nhắn không hợp lệ hoặc quá dài." }, { status: 400 });
    }

    // Không cho phép dùng session_id của tài khoản khác.
    const { data: session, error: sessionError } = await adminDb
      .from("chat_sessions")
      .select("id, user_id")
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (sessionError || !session) {
      return Response.json({ success: false, error: "Không tìm thấy cuộc trò chuyện." }, { status: 404 });
    }

    const allowed = await consumeRateLimit(user.id);
    if (!allowed) {
      return Response.json(
        { success: false, error: "Bạn đã dùng hết 20 lượt AI trong 1 giờ. Hãy thử lại sau." },
        { status: 429 }
      );
    }

    const { data: history, error } = await adminDb
      .from("chat_messages")
      .select("role, content")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(40);

    if (error) {
      console.error("CHAT HISTORY ERROR", error);
      return Response.json({ success: false, error: "Không tải được lịch sử trò chuyện." }, { status: 500 });
    }

    const systemPrompt = `Bạn là Quest AI, giáo viên Toán THPT Việt Nam.\nNhiệm vụ: giải toán, giải thích công thức, chứng minh và hướng dẫn từng bước.\nKhông trả lời lan man. Trình bày đẹp bằng Markdown. Công thức Toán dùng KaTeX.`;

    // Lấy các tin MỚI nhất (đã xếp giảm dần) rồi đảo lại thứ tự cũ -> mới
    const conversationHistory = [...(history ?? [])].reverse().map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    // Phòng trường hợp client không lưu được tin nhắn user trước khi gọi API.
    const lastMessage = conversationHistory[conversationHistory.length - 1];
    if (lastMessage?.role !== "user" || lastMessage.content !== message) {
      conversationHistory.push({ role: "user", content: message });
    }

    const messages: ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...conversationHistory,
    ];

    const completion = await client.chat.completions.create({
      model: "openai/gpt-oss-120b",
      temperature: 0.2,
      messages,
    });

    const aiMessage = completion.choices[0]?.message?.content ?? "Xin lỗi, mình chưa có câu trả lời.";
    const { error: insertError } = await adminDb.from("chat_messages").insert({
      session_id: sessionId,
      role: "assistant",
      content: aiMessage,
    });
    if (insertError) throw insertError;

    await adminDb.from("chat_sessions")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", sessionId)
      .eq("user_id", user.id);

    return Response.json({ success: true, message: aiMessage });
  } catch (err) {
    console.error("AI CHAT ERROR", err);
    return Response.json(
      { success: false, error: "Không thể xử lý tin nhắn AI lúc này." },
      { status: 500 }
    );
  }
}
