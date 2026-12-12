"use client";

import { useEffect } from "react";
import { GRADES, QUESTIONS_PER_GRADE, TIERS, type GradeInfo } from "./data/grades";
import { mapUrls } from "./mapData";

type Props = {
    doneGrades: number[];
    rewardAvailable: boolean;
    onPick: (grade: number) => void;
    onClose: () => void;
};

// Số cột trên màn hình rộng = số lớp của cấp, để mỗi hàng đầy đặn
const TIER_COLS: Record<string, string> = {
    "Tiểu học": "xl:grid-cols-5",
    THCS: "xl:grid-cols-4",
    THPT: "xl:grid-cols-3",
};

function GradeCard({ g, done, onPick }: { g: GradeInfo; done: boolean; onPick: (grade: number) => void }) {
    return (
        <button
            onClick={() => onPick(g.grade)}
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#111c30] text-left transition-colors hover:border-white/35 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ outlineColor: g.accent }}
        >
            <div className="relative aspect-[16/9] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={mapUrls(g.grade).thumb}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111c30] via-[#111c30]/10 to-transparent" />
                <div
                    className="absolute left-3 top-3 flex h-12 min-w-12 items-center justify-center rounded-xl px-2 text-3xl font-extrabold leading-none text-[#0e1726] shadow-lg"
                    style={{ background: g.accent }}
                >
                    {g.grade}
                </div>
                {done && (
                    <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-[#0e1726]/85 px-2.5 py-1 text-xs font-bold text-[#5be3a4] backdrop-blur">
                        <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden>
                            <path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Đã hoàn thành
                    </span>
                )}
            </div>
            <div className="px-4 pb-4 pt-1">
                <p className="text-lg font-extrabold leading-tight text-white">{g.name}</p>
                <p className="mt-1 text-sm font-medium leading-snug text-white/60">{g.topic}</p>
                <p className="mt-2 text-xs font-bold" style={{ color: g.accent }}>
                    {QUESTIONS_PER_GRADE} câu đố
                </p>
            </div>
        </button>
    );
}

export default function GradeSelect({ doneGrades, rewardAvailable, onPick, onClose }: Props) {
    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <div className="absolute inset-0 overflow-y-auto bg-[#0b1220] bg-[radial-gradient(70%_45%_at_50%_0%,#1b2c4d_0%,#0b1220_72%)] text-white">
            <div className="mx-auto w-full max-w-7xl px-4 pb-14 pt-6 sm:px-8 sm:pt-10">
                <header className="flex items-start justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">Chọn lớp của bạn</h1>
                        <p className="mt-2 max-w-xl text-base font-medium text-white/65 sm:text-lg">
                            Mỗi lớp là một vùng đất riêng với 6 câu đố đúng chương trình. Đi tìm các nhân vật có dấu “!” để giải câu đố.
                        </p>
                        <p className="mt-3 inline-block rounded-2xl bg-white/8 px-3 py-1 text-sm font-bold text-[#f2c14e]">
                            {rewardAvailable ? "Hôm nay bạn còn 1 phần thưởng mini game" : "Bạn đã nhận thưởng mini game hôm nay"}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="shrink-0 rounded-xl border border-white/15 bg-white/8 px-4 py-2 text-sm font-bold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                        Thoát
                    </button>
                </header>

                {TIERS.map((t) => (
                    <section key={t.tier} className="mt-9">
                        <div className="mb-4 flex items-baseline gap-3">
                            <h2 className="text-2xl font-extrabold">{t.label}</h2>
                            <span className="text-sm font-semibold text-white/50">{t.range}</span>
                        </div>
                        <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${TIER_COLS[t.tier]}`}>
                            {GRADES.filter((g) => g.tier === t.tier).map((g) => (
                                <GradeCard key={g.grade} g={g} done={doneGrades.includes(g.grade)} onPick={onPick} />
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </div>
    );
}
