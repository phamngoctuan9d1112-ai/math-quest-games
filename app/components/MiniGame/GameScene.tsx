"use client";

import { memo, useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";

import Hud from "./HUD";
import PauseMenu, { type ControlMode } from "./PauseMenu";
import QuestionModal from "./QuestionModal";
import TouchControls from "./TouchControls";
import { findPath, isBlocked, loadMap, type LoadedMap, type Point } from "./mapData";
import type { GradeInfo } from "./data/grades";

// ---- Cấu hình (chỉnh ở đây) ----
const SPEED = 300;        // px logic / giây
const HIT_W = 11;         // nửa bề rộng hộp va chạm ở chân nhân vật
const HIT_H = 7;          // nửa chiều cao hộp va chạm
const TALK_DIST = 84;     // khoảng cách tối đa để nói chuyện với NPC
const PLAYER_H = 66;      // chiều cao nhân vật (px logic)
const PLAYER_W = Math.round(PLAYER_H * 0.958);
const ARRIVE_TALK = 56;   // tự đi tới NPC: dừng và mở câu đố khi còn cách chừng này
const CONTROL_KEY = "mq-touch-controls";

export type RunStats = { wrong: number; seconds: number };

type Props = {
    grade: GradeInfo;
    onComplete: (stats: RunStats) => void;
    onExit: () => void;
    onChangeGrade: () => void;
};

/** Zoom để luôn phủ kín khung hình và nhìn đủ gần trên màn hình lớn. */
function computeZoom(vw: number, vh: number, mw: number, mh: number) {
    const cover = Math.max(vw / mw, vh / mh);
    const want = Math.min(1.35, Math.max(1, vw / 1000));
    return Math.max(cover, want);
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// ---- Cây, nhà... vẽ từ bảng sprite; xếp theo chiều sâu bằng z-index = toạ độ y của chân ----
const WorldSprites = memo(function WorldSprites({
    map,
    elsRef,
}: {
    map: LoadedMap;
    elsRef: MutableRefObject<(HTMLDivElement | null)[]>;
}) {
    const { json, urls } = map;
    const k = 1 / json.scale;
    return (
        <>
            {json.objects.map(([si, x, y, flip], i) => {
                const [sx, sy, w, h, ax, ay] = json.sprites[si];
                return (
                    <div
                        key={i}
                        ref={(el) => {
                            elsRef.current[i] = el;
                        }}
                        className="absolute pointer-events-none"
                        style={{
                            transition: "opacity 160ms",
                            left: x - ax * k,
                            top: y - ay * k,
                            width: w * k,
                            height: h * k,
                            zIndex: Math.round(y),
                            backgroundImage: `url(${urls.sheet})`,
                            backgroundSize: `${json.sheet[0] * k}px ${json.sheet[1] * k}px`,
                            backgroundPosition: `${-sx * k}px ${-sy * k}px`,
                            backgroundRepeat: "no-repeat",
                            transform: flip ? "scaleX(-1)" : undefined,
                        }}
                    />
                );
            })}
        </>
    );
});

type NpcState = "pending" | "near" | "done";

function NpcToken({
    x,
    y,
    name,
    state,
    accent,
}: {
    x: number;
    y: number;
    name: string;
    state: NpcState;
    accent: string;
}) {
    const done = state === "done";
    return (
        <div className="absolute pointer-events-none" style={{ left: x, top: y, zIndex: Math.round(y) }}>
            <div className="absolute rounded-full bg-black/35" style={{ left: -22, top: -8, width: 44, height: 15 }} />
            {/* mũi nhọn chỉ xuống chân */}
            <div
                className="absolute"
                style={{
                    left: -9,
                    top: -27,
                    width: 18,
                    height: 18,
                    transform: "rotate(45deg)",
                    background: accent,
                    opacity: done ? 0.55 : 1,
                    borderRadius: 3,
                }}
            />
            <div
                className="absolute overflow-hidden rounded-full bg-[#0e1726]"
                style={{
                    left: -31,
                    top: -88,
                    width: 62,
                    height: 62,
                    border: `3.5px solid ${accent}`,
                    boxShadow: state === "near" ? `0 0 0 4px ${accent}55, 0 6px 14px rgba(0,0,0,.4)` : "0 6px 14px rgba(0,0,0,.35)",
                    opacity: done ? 0.6 : 1,
                    filter: done ? "saturate(.6)" : undefined,
                }}
            >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/minigame/npc-portrait.png" alt="" draggable={false} className="h-full w-full object-cover" />
            </div>

            {/* dấu hiệu nhiệm vụ */}
            <div
                className={`absolute flex items-center justify-center rounded-full font-extrabold ${done ? "" : "mq-bob"}`}
                style={{
                    left: -13,
                    top: -118,
                    width: 26,
                    height: 26,
                    background: done ? "#3ecf8e" : "#f2c14e",
                    color: "#0e1726",
                    fontSize: 17,
                    lineHeight: 1,
                    boxShadow: "0 3px 8px rgba(0,0,0,.35)",
                }}
            >
                {done ? (
                    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
                        <path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="#0e1726" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                ) : (
                    "!"
                )}
            </div>

            {state === "near" && (
                <div
                    className="mq-pop absolute whitespace-nowrap rounded-full bg-[#0e1726]/95 px-3 py-1 text-[13px] font-bold text-white"
                    style={{ left: 0, top: 6, transform: "translateX(-50%)", border: `1.5px solid ${accent}` }}
                >
                    {name}
                </div>
            )}
        </div>
    );
}

export default function GameScene({ grade, onComplete, onExit, onChangeGrade }: Props) {
    const total = grade.questions.length;

    const viewRef = useRef<HTMLDivElement>(null);
    const worldRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<HTMLDivElement>(null);
    const spriteRef = useRef<HTMLImageElement>(null);
    const dotRef = useRef<HTMLDivElement>(null);

    const keysRef = useRef(new Set<string>());
    const viewSizeRef = useRef({ w: 1366, h: 768 });
    const posRef = useRef({ x: 0, y: 0 });

    const completedRef = useRef<number[]>([]);
    const nearRef = useRef<number | null>(null);
    const lockedRef = useRef(true);
    const questionOpenRef = useRef(false);
    const wrongRef = useRef(0);
    const startRef = useRef(Date.now());
    const finishedRef = useRef(false);
    const spriteEls = useRef<(HTMLDivElement | null)[]>([]);   // các cây/nhà trên bản đồ (để làm mờ khi che nhân vật)
    const stickRef = useRef({ x: 0, y: 0 });                 // cần điều khiển cảm ứng (-1..1)
    const camRef = useRef({ x: 0, y: 0, zoom: 1 });          // camera hiện tại (để đổi toạ độ chạm -> toạ độ bản đồ)
    const autoRef = useRef<{ path: Point[]; talkTo: number | null } | null>(null); // đường tự đi
    const nearestRef = useRef<number | null>(null);          // NPC chưa giải gần nhất (bất kể xa)

    const [map, setMap] = useState<LoadedMap | null>(null);
    const [error, setError] = useState(false);
    const [completed, setCompleted] = useState<number[]>([]);
    const [near, setNear] = useState<number | null>(null);
    const [active, setActive] = useState<number | null>(null);
    const [paused, setPaused] = useState(false);
    const [controlMode, setControlMode] = useState<ControlMode>("auto");
    const [autoTouch, setAutoTouch] = useState(false);
    const [nearest, setNearest] = useState<number | null>(null);
    const [tapMark, setTapMark] = useState<{ x: number; y: number; k: number } | null>(null);
    const [showRotate, setShowRotate] = useState(false);

    // Hiện điều khiển cảm ứng khi: người chơi bật tay, hoặc để "Tự động" và thiết bị cảm ứng
    const touchUi = controlMode === "on" || (controlMode === "auto" && autoTouch);

    const finished = completed.length >= total;

    // Các ref để vòng lặp / bàn phím luôn đọc giá trị mới nhất
    useEffect(() => {
        lockedRef.current = !map || active !== null || paused || finished;
        questionOpenRef.current = active !== null;
        completedRef.current = completed;
    });

    // ---- Nạp bản đồ ----
    useEffect(() => {
        let alive = true;
        loadMap(grade.grade)
            .then((m) => {
                if (alive) {
                    startRef.current = Date.now();
                    setMap(m);
                }
            })
            .catch(() => {
                if (alive) setError(true);
            });
        return () => {
            alive = false;
        };
    }, [grade.grade]);

    // ---- Kích thước khung nhìn ----
    useEffect(() => {
        const el = viewRef.current;
        if (!el) return;
        const update = () => {
            viewSizeRef.current = { w: el.clientWidth, h: el.clientHeight };
        };
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, [map, error]);

    // Nhận diện thiết bị cảm ứng. Nhiều trình duyệt báo sai, nên còn có 2 đường dự phòng:
    // (1) chạm màn hình lần đầu là bật luôn, (2) công tắc trong menu tạm dừng.
    useEffect(() => {
        const mq = (q: string) => window.matchMedia?.(q).matches ?? false;
        const smallTouch = navigator.maxTouchPoints > 0 && window.innerWidth <= 1024;
        setAutoTouch(mq("(pointer: coarse)") || mq("(hover: none)") || smallTouch);
        try {
            const saved = localStorage.getItem(CONTROL_KEY);
            if (saved === "auto" || saved === "on" || saved === "off") setControlMode(saved);
        } catch {}
    }, []);

    function changeControlMode(m: ControlMode) {
        setControlMode(m);
        try {
            localStorage.setItem(CONTROL_KEY, m);
        } catch {}
    }

    // Gợi ý xoay ngang (chỉ hiện ngắn khi vừa vào, trên điện thoại dọc)
    useEffect(() => {
        if (!map || !touchUi) return;
        if (window.innerHeight > window.innerWidth && window.innerWidth < 700) {
            setShowRotate(true);
            const t = setTimeout(() => setShowRotate(false), 6000);
            return () => clearTimeout(t);
        }
    }, [map, touchUi]);

    // Mở câu đố / tạm dừng thì dừng việc tự đi
    useEffect(() => {
        if (active !== null || paused) autoRef.current = null;
    }, [active, paused]);

    const talk = useCallback(() => {
        if (lockedRef.current) return;
        const n = nearRef.current;
        if (n !== null) setActive(n);
    }, []);

    /** Tự đi tới NPC thứ i rồi mở câu đố khi tới nơi. */
    const walkToStation = useCallback(
        (i: number) => {
            if (!map || lockedRef.current || completedRef.current.includes(i)) return;
            const [sx, sy] = map.json.stations[i];
            const pos = posRef.current;
            if (Math.hypot(pos.x - sx, pos.y - sy) < TALK_DIST) {
                setActive(i);
                return;
            }
            const path = findPath(map, pos, { x: sx, y: sy + 10 }, HIT_W + 3, HIT_H + 3);
            if (path && path.length > 0) autoRef.current = { path, talkTo: i };
        },
        [map]
    );

    /** Chạm nhanh vào bản đồ: chạm NPC thì đi tới nói chuyện, chạm chỗ khác thì đi tới chỗ đó. */
    const handleTap = useCallback(
        (clientX: number, clientY: number) => {
            const view = viewRef.current;
            if (!map || !view || lockedRef.current) return;
            const rect = view.getBoundingClientRect();
            const { x: cx, y: cy, zoom } = camRef.current;
            const wx = (clientX - rect.left + cx) / zoom;
            const wy = (clientY - rect.top + cy) / zoom;

            let target: number | null = null;
            let bestD = 70;
            map.json.stations.forEach(([sx, sy], i) => {
                if (completedRef.current.includes(i)) return;
                const d = Math.hypot(wx - sx, wy - (sy - 40)); // tâm hình NPC nằm phía trên chân
                if (d < bestD) {
                    bestD = d;
                    target = i;
                }
            });
            if (target !== null) {
                walkToStation(target);
                return;
            }

            const path = findPath(map, posRef.current, { x: wx, y: wy }, HIT_W + 3, HIT_H + 3);
            if (path && path.length > 0) {
                autoRef.current = { path, talkTo: null };
                setTapMark({ x: path[path.length - 1].x, y: path[path.length - 1].y, k: Date.now() });
            }
        },
        [map, walkToStation]
    );

    /** Nút hành động trên điện thoại: gần NPC thì nói chuyện, xa thì tự đi tới NPC gần nhất. */
    const handleAction = useCallback(() => {
        if (lockedRef.current) return;
        const n = nearRef.current;
        if (n !== null) {
            setActive(n);
            return;
        }
        const t = nearestRef.current;
        if (t !== null) walkToStation(t);
    }, [walkToStation]);

    // ---- Bàn phím ----
    useEffect(() => {
        function down(e: KeyboardEvent) {
            const k = e.key.toLowerCase();
            if (k.startsWith("arrow") || k === " ") e.preventDefault();

            if (k === "escape") {
                if (questionOpenRef.current) setActive(null);
                else setPaused((p) => !p);
                return;
            }
            if (k === "e" || k === "enter" || k === " ") {
                if (!questionOpenRef.current) talk();
                return;
            }
            keysRef.current.add(k);
        }
        function up(e: KeyboardEvent) {
            keysRef.current.delete(e.key.toLowerCase());
        }
        function clear() {
            keysRef.current.clear();
        }
        window.addEventListener("keydown", down);
        window.addEventListener("keyup", up);
        window.addEventListener("blur", clear);
        return () => {
            window.removeEventListener("keydown", down);
            window.removeEventListener("keyup", up);
            window.removeEventListener("blur", clear);
        };
    }, [talk]);

    // ---- Vòng lặp game: di chuyển, camera, gần NPC ----
    useEffect(() => {
        if (!map) return;
        const { w: MW, h: MH, stations, spawn } = map.json;
        const pos = posRef.current;
        pos.x = spawn[0];
        pos.y = spawn[1];

        // Hộp bao của từng cây/nhà (thu nhỏ bớt phần rìa trong suốt) để biết khi nào che nhân vật
        const kk = 1 / map.json.scale;
        const boxes = map.json.objects.map(([si, x, y]) => {
            const [, , w, h, ax, ay] = map.json.sprites[si];
            const l = x - ax * kk;
            const t = y - ay * kk;
            return { l: l + w * kk * 0.18, r: l + w * kk * 0.82, t: t + h * kk * 0.1, b: t + h * kk * 0.85, foot: y };
        });
        const faded = new Uint8Array(boxes.length);

        let raf = 0;
        let last = performance.now();
        let walkT = 0;
        let facing = 1;
        let stuckT = 0;
        const cam = { x: 0, y: 0, init: false };

        const tick = (now: number) => {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            const view = viewSizeRef.current;
            const zoom = computeZoom(view.w, view.h, MW, MH);
            let moving = false;

            if (!lockedRef.current) {
                const k = keysRef.current;
                const kx = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0);
                const ky = (k.has("s") || k.has("arrowdown") ? 1 : 0) - (k.has("w") || k.has("arrowup") ? 1 : 0);
                const st = stickRef.current;
                const sm = Math.hypot(st.x, st.y);

                // Hướng di chuyển: bàn phím > cần cảm ứng > tự đi
                let dx = 0;
                let dy = 0;
                let speedMul = 1;
                let isAuto = false;
                if (kx !== 0 || ky !== 0) {
                    const len = Math.hypot(kx, ky);
                    dx = kx / len;
                    dy = ky / len;
                    autoRef.current = null;
                } else if (sm > 0.12) {
                    dx = st.x / sm;
                    dy = st.y / sm;
                    speedMul = Math.min(1, 0.4 + 0.75 * sm);
                    autoRef.current = null;
                } else if (autoRef.current) {
                    const auto = autoRef.current;
                    // tới gần NPC cần nói chuyện thì dừng và mở câu đố
                    if (auto.talkTo !== null) {
                        const s = stations[auto.talkTo];
                        if (s && Math.hypot(pos.x - s[0], pos.y - s[1]) < ARRIVE_TALK) {
                            autoRef.current = null;
                            if (!completedRef.current.includes(auto.talkTo)) setActive(auto.talkTo);
                        }
                    }
                    const wp = autoRef.current?.path[0];
                    if (wp) {
                        const ddx = wp.x - pos.x;
                        const ddy = wp.y - pos.y;
                        const dist = Math.hypot(ddx, ddy);
                        if (dist < 5) {
                            autoRef.current!.path.shift();
                        } else {
                            dx = ddx / dist;
                            dy = ddy / dist;
                            isAuto = true;
                        }
                    }
                    if (autoRef.current && autoRef.current.path.length === 0) {
                        const talkTo = autoRef.current.talkTo;
                        autoRef.current = null;
                        if (talkTo !== null && !completedRef.current.includes(talkTo)) setActive(talkTo);
                    }
                }

                if (dx !== 0 || dy !== 0) {
                    const step = SPEED * speedMul * dt;
                    const vx = dx * step;
                    const vy = dy * step;
                    const ox = pos.x;
                    const oy = pos.y;
                    // Tách từng trục để trượt dọc theo vật cản
                    if (!isBlocked(map, pos.x + vx, pos.y, HIT_W, HIT_H)) pos.x += vx;
                    if (!isBlocked(map, pos.x, pos.y + vy, HIT_W, HIT_H)) pos.y += vy;
                    moving = pos.x !== ox || pos.y !== oy;
                    if (Math.abs(vx) > 0.01) facing = vx > 0 ? 1 : -1;

                    // Tự đi mà kẹt (không nhúc nhích) quá lâu thì bỏ
                    if (isAuto) {
                        stuckT = moving ? 0 : stuckT + dt;
                        if (stuckT > 0.4) {
                            autoRef.current = null;
                            stuckT = 0;
                        }
                    }
                }
            }

            if (moving) walkT += dt;
            const bob = moving ? -Math.abs(Math.sin(walkT * 13)) * 4 : 0;

            const pl = playerRef.current;
            if (pl) {
                pl.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
                pl.style.zIndex = String(Math.round(pos.y));
            }
            const sp = spriteRef.current;
            if (sp) sp.style.transform = `translateY(${bob}px) scaleX(${facing})`;

            // Camera mượt, không vượt ra ngoài bản đồ
            const tx = clamp(pos.x * zoom - view.w / 2, 0, Math.max(0, MW * zoom - view.w));
            const ty = clamp((pos.y - 26) * zoom - view.h / 2, 0, Math.max(0, MH * zoom - view.h));
            if (!cam.init) {
                cam.x = tx;
                cam.y = ty;
                cam.init = true;
            } else {
                const f = 1 - Math.exp(-dt * 9);
                cam.x += (tx - cam.x) * f;
                cam.y += (ty - cam.y) * f;
            }
            camRef.current = { x: cam.x, y: cam.y, zoom };
            const world = worldRef.current;
            if (world) world.style.transform = `translate(${-cam.x}px, ${-cam.y}px) scale(${zoom})`;

            // Cây/nhà đứng trước nhân vật và che nhân vật thì làm mờ
            const els = spriteEls.current;
            for (let i = 0; i < boxes.length; i++) {
                const bx = boxes[i];
                const hide =
                    bx.foot > pos.y + 3 && pos.x + 16 > bx.l && pos.x - 16 < bx.r && pos.y > bx.t && pos.y - 58 < bx.b ? 1 : 0;
                if (hide !== faded[i]) {
                    faded[i] = hide;
                    const el = els[i];
                    if (el) el.style.opacity = hide ? "0.38" : "";
                }
            }

            const dot = dotRef.current;
            if (dot) {
                dot.style.left = `${(pos.x / MW) * 100}%`;
                dot.style.top = `${(pos.y / MH) * 100}%`;
            }

            // NPC chưa giải: gần nhất trong tầm nói chuyện, và gần nhất bất kể xa
            let best = -1;
            let bestD = TALK_DIST;
            let far = -1;
            let farD = Infinity;
            for (let i = 0; i < stations.length; i++) {
                if (completedRef.current.includes(i)) continue;
                const d = Math.hypot(pos.x - stations[i][0], pos.y - stations[i][1]);
                if (d < bestD) {
                    bestD = d;
                    best = i;
                }
                if (d < farD) {
                    farD = d;
                    far = i;
                }
            }
            const nextNear = best < 0 ? null : best;
            if (nextNear !== nearRef.current) {
                nearRef.current = nextNear;
                setNear(nextNear);
            }
            const nextFar = far < 0 ? null : far;
            if (nextFar !== nearestRef.current) {
                nearestRef.current = nextFar;
                setNearest(nextFar);
            }

            raf = requestAnimationFrame(tick);
        };

        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [map]);

    // ---- Hoàn thành (chỉ báo 1 lần) ----
    useEffect(() => {
        if (finished && !finishedRef.current) {
            finishedRef.current = true;
            const seconds = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
            const t = setTimeout(() => onComplete({ wrong: wrongRef.current, seconds }), 450);
            return () => clearTimeout(t);
        }
    }, [finished, onComplete]);

    const npcName = (i: number) => grade.npcs[i] ?? `NPC ${i + 1}`;

    if (error) {
        return (
            <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[#0b1220] p-6 text-center text-white">
                <p className="text-lg font-bold">Không mở được bản đồ Lớp {grade.grade}</p>
                <p className="max-w-sm text-sm text-white/60">Kiểm tra kết nối mạng rồi thử lại, hoặc chọn một lớp khác.</p>
                <div className="flex gap-3">
                    <button onClick={() => location.reload()} className="rounded-xl bg-white/10 px-5 py-2 font-semibold hover:bg-white/20">
                        Tải lại
                    </button>
                    <button onClick={onChangeGrade} className="rounded-xl px-5 py-2 font-semibold text-[#0e1726]" style={{ background: grade.accent }}>
                        Chọn lớp khác
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div
            ref={viewRef}
            className="relative h-full w-full touch-none select-none overflow-hidden bg-[#0b1220] [-webkit-touch-callout:none]"
            onPointerDownCapture={(e) => {
                // Trình duyệt báo sai thiết bị? Chạm màn hình lần đầu là bật điều khiển cảm ứng luôn.
                if (e.pointerType === "touch" && !autoTouch) setAutoTouch(true);
            }}
            onContextMenu={(e) => e.preventDefault()}
        >
            {map ? (
                <>
                    <div
                        ref={worldRef}
                        className="absolute left-0 top-0 isolate"
                        style={{ width: map.json.w, height: map.json.h, transformOrigin: "0 0", willChange: "transform" }}
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={map.urls.base}
                            alt=""
                            draggable={false}
                            className="absolute left-0 top-0 max-w-none"
                            style={{ width: map.json.w, height: map.json.h, zIndex: 0 }}
                        />

                        <WorldSprites map={map} elsRef={spriteEls} />

                        {map.json.stations.map(([x, y], i) => (
                            <NpcToken
                                key={i}
                                x={x}
                                y={y}
                                name={npcName(i)}
                                accent={grade.accent}
                                state={completed.includes(i) ? "done" : near === i ? "near" : "pending"}
                            />
                        ))}

                        {tapMark && (
                            <div
                                key={tapMark.k}
                                className="mq-ping pointer-events-none absolute rounded-full"
                                style={{
                                    left: tapMark.x - 16,
                                    top: tapMark.y - 8,
                                    width: 32,
                                    height: 16,
                                    zIndex: 1,
                                    background: grade.accent,
                                    opacity: 0.8,
                                }}
                            />
                        )}

                        <div ref={playerRef} className="absolute left-0 top-0 pointer-events-none" style={{ willChange: "transform" }}>
                            <div className="absolute rounded-full bg-black/40" style={{ left: -19, top: -8, width: 38, height: 14 }} />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                ref={spriteRef}
                                src="/minigame/player.png"
                                alt=""
                                draggable={false}
                                className="absolute max-w-none"
                                style={{
                                    left: -PLAYER_W / 2,
                                    top: -PLAYER_H + 5,
                                    width: PLAYER_W,
                                    height: PLAYER_H,
                                    transformOrigin: "50% 100%",
                                }}
                            />
                        </div>
                    </div>

                    <Hud
                        grade={grade}
                        done={completed.length}
                        total={total}
                        thumb={map.urls.thumb}
                        stations={map.json.stations}
                        mapW={map.json.w}
                        mapH={map.json.h}
                        completed={completed}
                        dotRef={dotRef}
                        isTouch={touchUi}
                        onPause={() => setPaused(true)}
                    />

                    {!touchUi && near !== null && active === null && !paused && !finished && (
                        <button
                            onClick={talk}
                            className="mq-pop absolute bottom-10 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl border bg-[#0e1726]/90 px-5 py-3 text-white shadow-xl backdrop-blur"
                            style={{ borderColor: grade.accent }}
                        >
                            <span className="text-base font-bold">Nói chuyện với {npcName(near)}</span>
                            <kbd className="rounded-md px-2 py-0.5 text-sm font-extrabold text-[#0e1726]" style={{ background: grade.accent }}>
                                E
                            </kbd>
                        </button>
                    )}

                    {touchUi && !finished && (
                        <TouchControls
                            accent={grade.accent}
                            stickRef={stickRef}
                            disabled={active !== null || paused}
                            onTap={handleTap}
                            nearNpc={near !== null}
                            npcName={near !== null ? npcName(near) : nearest !== null ? npcName(nearest) : null}
                            hasTarget={nearest !== null}
                            onAction={handleAction}
                        />
                    )}

                    {showRotate && active === null && !paused && (
                        <div className="mq-pop pointer-events-none absolute left-1/2 top-24 z-40 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-2xl bg-[#0e1726]/90 px-3 py-2 text-[13px] font-bold text-white shadow-lg">
                            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                                <path d="M16.5 3.5l3 3-3 3M19.5 6.5H9a5 5 0 0 0-5 5M7.5 20.5l-3-3 3-3M4.5 17.5H15a5 5 0 0 0 5-5" fill="none" stroke={grade.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            Xoay ngang để nhìn rộng hơn
                        </div>
                    )}

                    {active !== null && (
                        <QuestionModal
                            key={active}
                            npcName={npcName(active)}
                            accent={grade.accent}
                            index={completed.length + 1}
                            total={total}
                            question={grade.questions[active]}
                            onWrong={() => {
                                wrongRef.current += 1;
                            }}
                            onCorrect={() => setCompleted((prev) => (prev.includes(active) ? prev : [...prev, active]))}
                            onClose={() => setActive(null)}
                        />
                    )}

                    {paused && (
                        <PauseMenu
                            accent={grade.accent}
                            onResume={() => setPaused(false)}
                            onChangeGrade={onChangeGrade}
                            onExit={onExit}
                            controlMode={controlMode}
                            onControlMode={changeControlMode}
                        />
                    )}
                </>
            ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-4 text-white">
                    <div className="mq-spin h-10 w-10 rounded-full border-4 border-white/15" style={{ borderTopColor: grade.accent }} />
                    <p className="text-base font-semibold text-white/80">
                        Đang mở vùng đất Lớp {grade.grade}: {grade.name}
                    </p>
                </div>
            )}
        </div>
    );
}
