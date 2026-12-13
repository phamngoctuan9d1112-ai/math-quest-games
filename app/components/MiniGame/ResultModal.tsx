"use client";

import { MINIGAME_REWARD } from "../rewards";
import type { GradeInfo } from "./data/grades";

type Props = {
    grade: GradeInfo;
    stars: number;
    wrong: number;
    seconds: number;
    gotReward: boolean;
    onReplay: () => void;
    onChangeGrade: () => void;
    onExit: () => void;
};

function Star({ on, accent }: { on: boolean; accent: string }) {
    return (
        <svg width="56" height="56" viewBox="0 0 24 24" aria-hidden>
            <path
                d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9z"
                fill={on ? accent : "rgba(255,255,255,.12)"}
                stroke={on ? accent : "rgba(255,255,255,.2)"}
                strokeWidth="1.2"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function fmt(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m} phút ${s} giây` : `${s} giây`;
}

export default function ResultModal({ grade, stars, wrong, seconds, gotReward, onReplay, onChangeGrade, onExit }: Props) {
    return (
        <div className="absolute inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#050b16]/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Kết quả">
            <div className="mq-pop my-auto w-full max-w-md rounded-3xl border border-white/10 bg-[#0e1726] p-7 text-center text-white shadow-2xl [@media(max-height:500px)]:p-4">
                <p className="text-sm font-bold" style={{ color: grade.accent }}>
                    Lớp {grade.grade} · {grade.name}
                </p>
                <h2 className="mt-1 text-3xl font-extrabold">Hoàn thành!</h2>

                <div className="mt-4 flex justify-center gap-1" role="img" aria-label={`${stars} trên 3 sao`}>
                    {[1, 2, 3].map((n) => (
                        <Star key={n} on={n <= stars} accent={grade.accent} />
                    ))}
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-3 text-left">
                    <div className="rounded-2xl bg-white/6 px-4 py-3">
                        <dt className="text-xs font-bold text-white/55">Thời gian</dt>
                        <dd className="mt-0.5 text-lg font-extrabold">{fmt(seconds)}</dd>
                    </div>
                    <div className="rounded-2xl bg-white/6 px-4 py-3">
                        <dt className="text-xs font-bold text-white/55">Lần trả lời sai</dt>
                        <dd className="mt-0.5 text-lg font-extrabold">{wrong}</dd>
                    </div>
                </dl>

                {gotReward ? (
                    <p className="mt-5 rounded-2xl bg-[#f2c14e]/12 px-4 py-3 text-xl font-extrabold text-[#f2c14e]">
                        +{MINIGAME_REWARD.xp} XP · +{MINIGAME_REWARD.coins} 🪙
                    </p>
                ) : (
                    <p className="mt-5 text-sm font-medium text-white/55">
                        Hôm nay bạn đã nhận thưởng mini game rồi. Quay lại vào ngày mai nhé!
                    </p>
                )}

                <div className="mt-6 grid gap-3">
                    <button
                        onClick={onChangeGrade}
                        className="rounded-xl py-3 text-lg font-extrabold text-[#0e1726] focus-visible:outline-2 focus-visible:outline-offset-2"
                        style={{ background: grade.accent, outlineColor: grade.accent }}
                    >
                        Chọn lớp khác
                    </button>
                    <div className="grid grid-cols-2 gap-3">
                        <button onClick={onReplay} className="rounded-xl bg-white/10 py-3 text-base font-bold hover:bg-white/20">
                            Chơi lại
                        </button>
                        <button onClick={onExit} className="rounded-xl bg-white/10 py-3 text-base font-bold hover:bg-white/20">
                            Thoát
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
