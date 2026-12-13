"use client";

import type { RefObject } from "react";
import type { GradeInfo } from "./data/grades";

type Props = {
    grade: GradeInfo;
    done: number;
    total: number;
    thumb: string;
    stations: [number, number][];
    mapW: number;
    mapH: number;
    completed: number[];
    dotRef: RefObject<HTMLDivElement | null>;
    isTouch: boolean;
    onPause: () => void;
};

export default function Hud({ grade, done, total, thumb, stations, mapW, mapH, completed, dotRef, isTouch, onPause }: Props) {
    return (
        <>
            {/* Thông tin lớp + tiến độ */}
            <div className="absolute left-3 top-3 z-40 flex max-w-[calc(100%-8.5rem)] items-center gap-2.5 rounded-2xl border border-white/10 bg-[#0e1726]/85 p-1.5 pr-3 text-white shadow-lg backdrop-blur sm:left-5 sm:top-5 sm:max-w-none sm:gap-3 sm:p-2 sm:pr-4 [@media(max-height:500px)]:left-2 [@media(max-height:500px)]:top-2 [@media(max-height:500px)]:max-w-[16rem]">
                <div
                    className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl leading-none text-[#0e1726] sm:h-12 sm:w-12"
                    style={{ background: grade.accent }}
                >
                    <span className="text-[10px] font-bold">Lớp</span>
                    <span className="text-2xl font-extrabold">{grade.grade}</span>
                </div>
                <div className="min-w-0">
                    <p className="truncate text-sm font-bold leading-tight sm:text-base">{grade.name}</p>
                    <div className="mt-1.5 flex items-center gap-2" aria-label={`Đã giải ${done} trên ${total} câu đố`}>
                        <div className="flex gap-1">
                            {Array.from({ length: total }, (_, i) => (
                                <span
                                    key={i}
                                    className="h-2 w-5 rounded-full transition-colors"
                                    style={{ background: i < done ? grade.accent : "rgba(255,255,255,.18)" }}
                                />
                            ))}
                        </div>
                        <span className="text-xs font-semibold text-white/70">
                            {done}/{total}
                        </span>
                    </div>
                </div>
            </div>

            {/* Minimap + nút tạm dừng */}
            <div className="absolute right-3 top-3 z-40 flex flex-col items-end gap-2 sm:right-5 sm:top-5 [@media(max-height:500px)]:right-2 [@media(max-height:500px)]:top-2 [@media(max-height:500px)]:gap-1.5">
                <button
                    onClick={onPause}
                    aria-label="Tạm dừng"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#0e1726]/85 text-white shadow-lg backdrop-blur transition-colors hover:bg-[#1b2b47] focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{ outlineColor: grade.accent }}
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
                        <rect x="3" y="2" width="3.4" height="12" rx="1" fill="currentColor" />
                        <rect x="9.6" y="2" width="3.4" height="12" rx="1" fill="currentColor" />
                    </svg>
                </button>

                <div
                    className="relative w-[104px] overflow-hidden rounded-xl border-2 shadow-lg sm:w-[172px] [@media(max-height:500px)]:w-[88px]"
                    style={{ borderColor: "rgba(255,255,255,.22)", aspectRatio: `${mapW} / ${mapH}` }}
                    aria-hidden
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumb} alt="" draggable={false} className="h-full w-full object-cover" />
                    {stations.map(([x, y], i) => {
                        const ok = completed.includes(i);
                        return (
                            <span
                                key={i}
                                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#0e1726]"
                                style={{ left: `${(x / mapW) * 100}%`, top: `${(y / mapH) * 100}%`, background: ok ? "#3ecf8e" : "#f2c14e" }}
                            />
                        );
                    })}
                    <div
                        ref={dotRef}
                        className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0e1726] bg-white"
                        style={{ left: "50%", top: "50%" }}
                    >
                        <span className="mq-ping absolute inset-0 rounded-full bg-white" />
                    </div>
                </div>
            </div>

            {!isTouch && (
                <p className="pointer-events-none absolute bottom-4 left-5 z-30 hidden rounded-lg bg-[#0e1726]/70 px-3 py-1.5 text-xs font-semibold text-white/75 backdrop-blur sm:block">
                    WASD hoặc phím mũi tên để đi · E để nói chuyện · Esc để tạm dừng
                </p>
            )}
        </>
    );
}
