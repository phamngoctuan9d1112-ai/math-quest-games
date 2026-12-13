"use client";

import { useEffect, useRef, useState, type MutableRefObject, type PointerEvent as RPointerEvent } from "react";

// ---- Cấu hình (chỉnh ở đây) ----
const STICK_RADIUS = 46;   // bán kính tối đa của cần điều khiển (px màn hình)
const DRAG_START = 10;     // kéo quá ngần này px thì tính là kéo cần, nếu không là "chạm"
const TAP_MAX_MS = 380;    // chạm nhanh hơn thời gian này mới tính là "chạm để đi tới"
const HINT_KEY = "mq-touch-hint-done";

type Props = {
    accent: string;
    /** Vector điều khiển (-1..1). Vòng lặp game đọc giá trị này mỗi khung hình. */
    stickRef: MutableRefObject<{ x: number; y: number }>;
    /** Đang mở câu hỏi / tạm dừng / đã xong: tắt điều khiển */
    disabled: boolean;
    /** Chạm nhanh vào bản đồ (toạ độ màn hình) */
    onTap: (clientX: number, clientY: number) => void;
    /** Đang đứng đủ gần NPC để nói chuyện */
    nearNpc: boolean;
    /** Tên NPC gần nhất chưa giải (hiện trên nút) */
    npcName: string | null;
    /** Còn NPC nào chưa giải không */
    hasTarget: boolean;
    onAction: () => void;
};

type Stick = { bx: number; by: number; kx: number; ky: number };

export default function TouchControls({ accent, stickRef, disabled, onTap, nearNpc, npcName, hasTarget, onAction }: Props) {
    const layerRef = useRef<HTMLDivElement>(null);
    const gesture = useRef<{ id: number; sx: number; sy: number; t: number; dragging: boolean; ox: number; oy: number } | null>(null);
    const [stick, setStick] = useState<Stick | null>(null);
    const [hint, setHint] = useState(false);

    // Gợi ý cách chơi chỉ hiện đến khi người chơi dùng thử lần đầu
    useEffect(() => {
        try {
            setHint(localStorage.getItem(HINT_KEY) !== "1");
        } catch {
            setHint(true);
        }
    }, []);

    function dismissHint() {
        setHint((h) => {
            if (h) {
                try {
                    localStorage.setItem(HINT_KEY, "1");
                } catch {}
            }
            return false;
        });
    }

    function reset() {
        gesture.current = null;
        stickRef.current = { x: 0, y: 0 };
        setStick(null);
    }

    // Mở hộp thoại / tạm dừng thì nhả cần ngay
    useEffect(() => {
        if (disabled) reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [disabled]);

    function onDown(e: RPointerEvent<HTMLDivElement>) {
        if (disabled || gesture.current) return;
        const rect = e.currentTarget.getBoundingClientRect();
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
        gesture.current = {
            id: e.pointerId,
            sx: e.clientX,
            sy: e.clientY,
            t: performance.now(),
            dragging: false,
            ox: rect.left,
            oy: rect.top,
        };
    }

    function onMove(e: RPointerEvent<HTMLDivElement>) {
        const g = gesture.current;
        if (!g || g.id !== e.pointerId) return;
        const dx = e.clientX - g.sx;
        const dy = e.clientY - g.sy;
        if (!g.dragging && Math.hypot(dx, dy) > DRAG_START) {
            g.dragging = true;
            dismissHint();
        }
        if (g.dragging) {
            const d = Math.hypot(dx, dy);
            const k = d > STICK_RADIUS ? STICK_RADIUS / d : 1;
            const kx = dx * k;
            const ky = dy * k;
            stickRef.current = { x: kx / STICK_RADIUS, y: ky / STICK_RADIUS };
            setStick({ bx: g.sx - g.ox, by: g.sy - g.oy, kx, ky });
        }
    }

    function onUp(e: RPointerEvent<HTMLDivElement>, cancelled = false) {
        const g = gesture.current;
        if (!g || g.id !== e.pointerId) return;
        const wasTap = !g.dragging && !cancelled && performance.now() - g.t < TAP_MAX_MS;
        reset();
        if (wasTap) {
            dismissHint();
            onTap(e.clientX, e.clientY);
        }
    }

    const label = nearNpc ? "Nói chuyện" : "Đi tới NPC";
    const canAct = nearNpc || hasTarget;

    return (
        <>
            {/* Lớp bắt cử chỉ: kéo = cần điều khiển, chạm nhanh = đi tới chỗ đó */}
            <div
                ref={layerRef}
                className="absolute inset-0 z-30 touch-none select-none"
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={(e) => onUp(e)}
                onPointerCancel={(e) => onUp(e, true)}
                onContextMenu={(e) => e.preventDefault()}
            >
                {stick && (
                    <div className="pointer-events-none absolute" style={{ left: stick.bx, top: stick.by }}>
                        <div
                            className="absolute rounded-full border-2 border-white/30 bg-[#0e1726]/45 backdrop-blur-[2px]"
                            style={{ left: -STICK_RADIUS - 14, top: -STICK_RADIUS - 14, width: (STICK_RADIUS + 14) * 2, height: (STICK_RADIUS + 14) * 2 }}
                        />
                        <div
                            className="absolute rounded-full shadow-lg"
                            style={{
                                left: stick.kx - 27,
                                top: stick.ky - 27,
                                width: 54,
                                height: 54,
                                background: accent,
                                border: "3px solid rgba(255,255,255,.75)",
                            }}
                        />
                    </div>
                )}
            </div>

            {/* Gợi ý cách chơi */}
            {hint && !disabled && (
                <div className="pointer-events-none absolute bottom-6 left-1/2 z-30 w-[min(86vw,420px)] -translate-x-1/2 rounded-2xl bg-[#0e1726]/88 px-4 py-3 text-center text-sm font-semibold leading-snug text-white shadow-lg backdrop-blur [@media(max-height:500px)]:bottom-3 [@media(max-height:500px)]:max-w-[300px] [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:text-xs">
                    <span style={{ color: accent }}>Kéo ngón tay</span> trên màn hình để đi,{" "}
                    <span style={{ color: accent }}>chạm</span> vào bản đồ để tự đi tới đó.
                </div>
            )}

            {/* Nút hành động */}
            <div className="absolute bottom-5 right-4 z-40 flex flex-col items-end gap-2 [@media(max-height:500px)]:bottom-3">
                {npcName && !disabled && (
                    <span
                        className="mq-pop max-w-[200px] truncate rounded-full border bg-[#0e1726]/92 px-3 py-1 text-sm font-bold text-white shadow-lg"
                        style={{ borderColor: accent }}
                    >
                        {npcName}
                    </span>
                )}
                <button
                    type="button"
                    onClick={onAction}
                    disabled={disabled || !canAct}
                    aria-label={nearNpc && npcName ? `Nói chuyện với ${npcName}` : "Tự đi tới NPC gần nhất"}
                    className="relative flex h-[84px] w-[84px] touch-manipulation select-none flex-col items-center justify-center rounded-full text-[#0e1726] shadow-xl transition-transform active:scale-95 disabled:opacity-40 [@media(max-height:500px)]:h-[70px] [@media(max-height:500px)]:w-[70px]"
                    style={{ background: accent, border: "4px solid rgba(255,255,255,.7)" }}
                >
                    {nearNpc && !disabled && <span className="mq-ping absolute inset-0 rounded-full" style={{ background: accent }} />}
                    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden className="relative [@media(max-height:500px)]:h-6 [@media(max-height:500px)]:w-6">
                        {nearNpc ? (
                            <path
                                d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z"
                                fill="currentColor"
                            />
                        ) : (
                            <path d="M12 2.5l8 18-8-4.2-8 4.2z" fill="currentColor" />
                        )}
                    </svg>
                    <span className="relative -mt-0.5 text-[11px] font-extrabold leading-none">{label}</span>
                </button>
            </div>
        </>
    );
}
