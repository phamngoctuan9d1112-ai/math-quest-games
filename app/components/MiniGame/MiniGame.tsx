"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import GameScene, { type RunStats } from "./GameScene";
import GradeSelect from "./GradeSelect";
import ResultModal from "./ResultModal";
import { gameFont } from "./fonts";
import { getGrade } from "./data/grades";
import { MINIGAME_REWARD } from "../rewards";

type Props = {
    onClose: () => void;
    // Hôm nay còn được nhận thưởng không (mỗi ngày 1 lần)
    rewardAvailable?: boolean;
    // Gọi khi người chơi hoàn thành nhiệm vụ và được nhận thưởng
    onReward?: (reward: { xp: number; coins: number }) => Promise<boolean>;
};

const DONE_KEY = "mq-minigame-done-grades";

function readDone(): number[] {
    try {
        const raw = localStorage.getItem(DONE_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr.filter((n) => typeof n === "number") : [];
    } catch {
        return [];
    }
}

type Result = RunStats & { stars: number; gotReward: boolean };

export default function MiniGame({ onClose, rewardAvailable = false, onReward }: Props) {
    const [gradeNo, setGradeNo] = useState<number | null>(null);
    const [run, setRun] = useState(0);
    const [result, setResult] = useState<Result | null>(null);
    const [doneGrades, setDoneGrades] = useState<number[]>([]);
    const completingRef = useRef(false);

    useEffect(() => {
        setDoneGrades(readDone());
    }, []);

    // Khóa cuộn / kéo-để-tải-lại của trang nền khi mini game đang mở (quan trọng trên điện thoại)
    useEffect(() => {
        const body = document.body;
        const html = document.documentElement;
        const prev = { overflow: body.style.overflow, overscroll: html.style.overscrollBehavior };
        body.style.overflow = "hidden";
        html.style.overscrollBehavior = "none";
        return () => {
            body.style.overflow = prev.overflow;
            html.style.overscrollBehavior = prev.overscroll;
        };
    }, []);

    const handleComplete = useCallback(
        async (stats: RunStats) => {
            if (gradeNo === null || completingRef.current) return;
            completingRef.current = true;

            // Server kiểm tra và ghi nhận phần thưởng. localStorage không quyết định quyền nhận.
            let gotReward = false;
            try {
                gotReward = onReward ? await onReward(MINIGAME_REWARD) : false;
            } catch (error) {
                console.error("Không thể xác nhận phần thưởng mini game:", error);
            } finally {
                const stars = stats.wrong <= 1 ? 3 : stats.wrong <= 4 ? 2 : 1;
                setResult({ ...stats, stars, gotReward });

                setDoneGrades((prev) => {
                    if (prev.includes(gradeNo)) return prev;
                    const next = [...prev, gradeNo];
                    try {
                        localStorage.setItem(DONE_KEY, JSON.stringify(next));
                    } catch {}
                    return next;
                });
                completingRef.current = false;
            }
        },
        [gradeNo, onReward]
    );

    const backToSelect = useCallback(() => {
        setResult(null);
        setGradeNo(null);
    }, []);

    const grade = gradeNo !== null ? getGrade(gradeNo) : null;

    return (
        <div className={`${gameFont.className} fixed inset-0 z-[9999] touch-manipulation overscroll-none bg-[#0b1220] text-white`}>
            {grade ? (
                <>
                    <GameScene
                        key={`${grade.grade}-${run}`}
                        grade={grade}
                        onComplete={handleComplete}
                        onExit={onClose}
                        onChangeGrade={backToSelect}
                    />
                    {result && (
                        <ResultModal
                            grade={grade}
                            stars={result.stars}
                            wrong={result.wrong}
                            seconds={result.seconds}
                            gotReward={result.gotReward}
                            onReplay={() => {
                                setResult(null);
                                setRun((r) => r + 1);
                            }}
                            onChangeGrade={backToSelect}
                            onExit={onClose}
                        />
                    )}
                </>
            ) : (
                <GradeSelect
                    doneGrades={doneGrades}
                    rewardAvailable={rewardAvailable}
                    onPick={(g) => {
                        setRun((r) => r + 1);
                        setGradeNo(g);
                    }}
                    onClose={onClose}
                />
            )}
        </div>
    );
}
