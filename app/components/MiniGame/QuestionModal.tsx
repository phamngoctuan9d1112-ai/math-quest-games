"use client";

import { useEffect, useRef, useState } from "react";
import MathText from "../MathText";
import type { MiniQuestion } from "./data/grades";

type Props = {
    npcName: string;
    accent: string;
    /** câu đố thứ mấy trong lớp (bắt đầu từ 1) */
    index: number;
    total: number;
    question: MiniQuestion;
    onWrong: () => void;
    onCorrect: () => void;
    onClose: () => void;
};

const LETTERS = ["A", "B", "C", "D"];

export default function QuestionModal({ npcName, accent, index, total, question, onWrong, onCorrect, onClose }: Props) {
    const [picked, setPicked] = useState<number | null>(null);
    const [result, setResult] = useState<"correct" | "wrong" | null>(null);
    const [shakeKey, setShakeKey] = useState(0);
    const continueRef = useRef<HTMLButtonElement>(null);

    function choose(i: number) {
        if (result === "correct") return;
        setPicked(i);
        if (i === question.answer) {
            setResult("correct");
        } else {
            setResult("wrong");
            setShakeKey((k) => k + 1);
            onWrong();
        }
    }

    function finish() {
        onCorrect();
        onClose();
    }

    // Phím 1–4 / A–D để chọn, Enter để tiếp tục
    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            if (result === "correct") {
                if (e.key === "Enter") {
                    e.preventDefault();
                    finish();
                }
                return;
            }
            const k = e.key.toUpperCase();
            const n = LETTERS.indexOf(k);
            const num = Number(e.key);
            if (n >= 0) choose(n);
            else if (num >= 1 && num <= 4) choose(num - 1);
        }
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    useEffect(() => {
        if (result === "correct") continueRef.current?.focus();
    }, [result]);

    return (
        <div
            className="absolute inset-0 z-50 flex items-end justify-center bg-[#050b16]/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-4 [@media(max-height:500px)]:items-center [@media(max-height:500px)]:p-2"
            role="dialog"
            aria-modal="true"
            aria-label={`Câu đố của ${npcName}`}
        >
            <div className="mq-pop max-h-full w-full overflow-y-auto overscroll-contain rounded-t-3xl border border-white/10 bg-[#0e1726] p-5 text-white shadow-2xl sm:max-w-[640px] sm:rounded-3xl sm:p-7 [@media(max-height:500px)]:max-w-[640px] [@media(max-height:500px)]:rounded-2xl [@media(max-height:500px)]:p-3">
                <div className="flex items-center gap-4">
                    <div
                        className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-[#162338] [@media(max-height:500px)]:h-10 [@media(max-height:500px)]:w-10"
                        style={{ border: `3px solid ${accent}` }}
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/minigame/npc-portrait.png" alt="" className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-lg font-extrabold leading-tight">{npcName}</p>
                        <p className="text-sm font-semibold text-white/60">
                            Câu đố {index}/{total}
                        </p>
                    </div>
                </div>

                <div className="mq-math mt-5 text-xl font-semibold leading-relaxed sm:text-[22px] [@media(max-height:500px)]:mt-2 [@media(max-height:500px)]:text-base">
                    <MathText text={question.q} />
                </div>

                <div key={shakeKey} className={`mt-5 grid gap-3 sm:grid-cols-2 [@media(max-height:500px)]:mt-2 [@media(max-height:500px)]:grid-cols-2 [@media(max-height:500px)]:gap-2 ${result === "wrong" ? "mq-shake" : ""}`}>
                    {question.options.map((opt, i) => {
                        const isPicked = picked === i;
                        const good = isPicked && result === "correct";
                        const bad = isPicked && result === "wrong";
                        return (
                            <button
                                key={i}
                                onClick={() => choose(i)}
                                disabled={result === "correct"}
                                className={`flex min-h-[52px] touch-manipulation items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default [@media(max-height:500px)]:min-h-[44px] [@media(max-height:500px)]:py-1.5 [@media(max-height:500px)]:text-base ${
                                    good
                                        ? "border-[#3ecf8e] bg-[#3ecf8e]/20"
                                        : bad
                                          ? "border-[#ff6b6b] bg-[#ff6b6b]/20"
                                          : "border-white/12 bg-[#162338] hover:border-white/40 hover:bg-[#1c2d49]"
                                }`}
                                style={{ outlineColor: accent }}
                            >
                                <span
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold"
                                    style={{
                                        background: good ? "#3ecf8e" : bad ? "#ff6b6b" : "rgba(255,255,255,.1)",
                                        color: good || bad ? "#0e1726" : "#fff",
                                    }}
                                >
                                    {LETTERS[i]}
                                </span>
                                <span className="mq-math min-w-0">
                                    <MathText text={opt} />
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div aria-live="polite" className="mt-5 [@media(max-height:500px)]:mt-2">
                    {result === "wrong" && (
                        <p className="rounded-xl bg-[#ff6b6b]/12 px-4 py-3 text-base font-semibold text-[#ff9a9a]">
                            Chưa đúng. Đọc lại đề và thử đáp án khác nhé.
                        </p>
                    )}

                    {result === "correct" && (
                        <div className="rounded-2xl bg-[#3ecf8e]/12 p-4">
                            <p className="text-lg font-extrabold text-[#5be3a4]">Chính xác!</p>
                            <div className="mq-math mt-1 text-base font-medium leading-relaxed text-white/85">
                                <MathText text={question.explain} />
                            </div>
                            <button
                                ref={continueRef}
                                onClick={finish}
                                className="mt-4 w-full rounded-xl py-3 text-lg font-extrabold text-[#0e1726] transition-transform hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-offset-2"
                                style={{ background: accent, outlineColor: accent }}
                            >
                                Tiếp tục
                            </button>
                        </div>
                    )}
                </div>

                {result !== "correct" && (
                    <button onClick={onClose} className="mt-3 min-h-[44px] px-1 text-sm font-semibold text-white/60 underline underline-offset-4 hover:text-white [@media(max-height:500px)]:mt-1 [@media(max-height:500px)]:min-h-[36px]">
                        Để sau
                    </button>
                )}
            </div>
        </div>
    );
}
