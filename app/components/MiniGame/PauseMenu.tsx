"use client";

import { useEffect, useRef, useState } from "react";

export type ControlMode = "auto" | "on" | "off";

type Props = {
    accent: string;
    onResume: () => void;
    onChangeGrade: () => void;
    onExit: () => void;
    controlMode: ControlMode;
    onControlMode: (mode: ControlMode) => void;
};

const MODES: { value: ControlMode; label: string }[] = [
    { value: "auto", label: "Tự động" },
    { value: "on", label: "Bật" },
    { value: "off", label: "Tắt" },
];

export default function PauseMenu({ accent, onResume, onChangeGrade, onExit, controlMode, onControlMode }: Props) {
    const first = useRef<HTMLButtonElement>(null);
    const [canFullscreen, setCanFullscreen] = useState(false);
    const [isFull, setIsFull] = useState(false);

    useEffect(() => first.current?.focus(), []);

    useEffect(() => {
        setCanFullscreen(typeof document !== "undefined" && !!document.documentElement.requestFullscreen);
        const sync = () => setIsFull(!!document.fullscreenElement);
        document.addEventListener("fullscreenchange", sync);
        sync();
        return () => document.removeEventListener("fullscreenchange", sync);
    }, []);

    async function toggleFullscreen() {
        try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await document.documentElement.requestFullscreen();
        } catch {}
    }

    return (
        <div
            className="absolute inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#050b16]/70 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label="Tạm dừng"
        >
            <div className="mq-pop my-auto w-full max-w-xs rounded-3xl border border-white/10 bg-[#0e1726] p-6 text-center text-white shadow-2xl [@media(max-height:500px)]:p-4">
                <h2 className="text-2xl font-extrabold [@media(max-height:500px)]:text-xl">Tạm dừng</h2>

                <div className="mt-5 flex flex-col gap-3 [@media(max-height:500px)]:mt-3 [@media(max-height:500px)]:gap-2">
                    <button
                        ref={first}
                        onClick={onResume}
                        className="rounded-xl py-3 text-lg font-extrabold text-[#0e1726] focus-visible:outline-2 focus-visible:outline-offset-2 [@media(max-height:500px)]:py-2"
                        style={{ background: accent, outlineColor: accent }}
                    >
                        Tiếp tục chơi
                    </button>
                    <button onClick={onChangeGrade} className="rounded-xl bg-white/10 py-3 text-base font-bold hover:bg-white/20 [@media(max-height:500px)]:py-2">
                        Chọn lớp khác
                    </button>

                    <div className="rounded-xl bg-white/6 p-3 text-left">
                        <p className="text-sm font-bold text-white/80">Nút điều khiển trên màn hình</p>
                        <div className="mt-2 grid grid-cols-3 gap-1.5" role="group" aria-label="Nút điều khiển trên màn hình">
                            {MODES.map((m) => (
                                <button
                                    key={m.value}
                                    onClick={() => onControlMode(m.value)}
                                    aria-pressed={controlMode === m.value}
                                    className="rounded-lg py-2 text-sm font-bold"
                                    style={
                                        controlMode === m.value
                                            ? { background: accent, color: "#0e1726" }
                                            : { background: "rgba(255,255,255,.1)", color: "#fff" }
                                    }
                                >
                                    {m.label}
                                </button>
                            ))}
                        </div>
                        <p className="mt-2 text-xs font-medium text-white/50">
                            Điện thoại không thấy nút điều khiển? Hãy chọn “Bật”.
                        </p>
                    </div>

                    {canFullscreen && (
                        <button onClick={toggleFullscreen} className="rounded-xl bg-white/10 py-3 text-base font-bold hover:bg-white/20 [@media(max-height:500px)]:py-2">
                            {isFull ? "Thoát toàn màn hình" : "Toàn màn hình"}
                        </button>
                    )}

                    <button onClick={onExit} className="rounded-xl py-3 text-base font-bold text-[#ff9a9a] hover:bg-[#ff6b6b]/15 [@media(max-height:500px)]:py-2">
                        Thoát mini game
                    </button>
                </div>
            </div>
        </div>
    );
}
