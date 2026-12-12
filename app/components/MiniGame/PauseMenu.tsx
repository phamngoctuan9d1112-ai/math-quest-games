"use client";

import { useEffect, useRef } from "react";

type Props = {
    accent: string;
    onResume: () => void;
    onChangeGrade: () => void;
    onExit: () => void;
};

export default function PauseMenu({ accent, onResume, onChangeGrade, onExit }: Props) {
    const first = useRef<HTMLButtonElement>(null);
    useEffect(() => first.current?.focus(), []);

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#050b16]/70 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="Tạm dừng">
            <div className="mq-pop w-full max-w-xs rounded-3xl border border-white/10 bg-[#0e1726] p-6 text-center text-white shadow-2xl">
                <h2 className="text-2xl font-extrabold">Tạm dừng</h2>
                <div className="mt-5 flex flex-col gap-3">
                    <button
                        ref={first}
                        onClick={onResume}
                        className="rounded-xl py-3 text-lg font-extrabold text-[#0e1726] focus-visible:outline-2 focus-visible:outline-offset-2"
                        style={{ background: accent, outlineColor: accent }}
                    >
                        Tiếp tục chơi
                    </button>
                    <button onClick={onChangeGrade} className="rounded-xl bg-white/10 py-3 text-base font-bold hover:bg-white/20">
                        Chọn lớp khác
                    </button>
                    <button onClick={onExit} className="rounded-xl py-3 text-base font-bold text-[#ff9a9a] hover:bg-[#ff6b6b]/15">
                        Thoát mini game
                    </button>
                </div>
            </div>
        </div>
    );
}
