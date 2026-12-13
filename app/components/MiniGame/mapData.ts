// Nạp và truy vấn dữ liệu bản đồ do scripts/mapgen/generate.py tạo ra.

/** [sx, sy, w, h, ax, ay]: vị trí trong bảng sprite, kích thước và điểm neo (chân vật thể) */
export type SpriteRec = [number, number, number, number, number, number];

export type MapJson = {
    grade: number;
    name: string;
    w: number;
    h: number;
    cell: number;
    /** ảnh gấp bao nhiêu lần toạ độ logic */
    scale: number;
    grid: string[];
    spawn: [number, number];
    stations: [number, number][];
    sheet: [number, number];
    sprites: SpriteRec[];
    /** [chỉ số sprite, x, y(chân), lật ngang] */
    objects: [number, number, number, number][];
};

export type MapUrls = { json: string; base: string; sheet: string; thumb: string };

export type LoadedMap = {
    json: MapJson;
    grid: Uint8Array;
    gw: number;
    gh: number;
    urls: MapUrls;
};

export function mapUrls(grade: number): MapUrls {
    const b = `/minigame/maps/grade-${grade}`;
    return { json: `${b}.json`, base: `${b}.webp`, sheet: `${b}-objects.webp`, thumb: `${b}-thumb.webp` };
}

function preload(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => reject(new Error(`Không tải được ${src}`));
        img.src = src;
    });
}

export async function loadMap(grade: number): Promise<LoadedMap> {
    const urls = mapUrls(grade);
    const resp = await fetch(urls.json);
    if (!resp.ok) throw new Error(`Không tải được ${urls.json}`);
    const json = (await resp.json()) as MapJson;

    await Promise.all([preload(urls.base), preload(urls.sheet)]);

    const gh = json.grid.length;
    const gw = json.grid[0].length;
    const grid = new Uint8Array(gw * gh);
    for (let y = 0; y < gh; y++) {
        const row = json.grid[y];
        for (let x = 0; x < gw; x++) grid[y * gw + x] = row.charCodeAt(x) === 49 ? 1 : 0;
    }
    return { json, grid, gw, gh, urls };
}

/** Hộp va chạm (nửa rộng hw, nửa cao hh) đặt tại chân nhân vật (x, y) có chạm vật cản không? */
export function isBlocked(map: LoadedMap, x: number, y: number, hw: number, hh: number): boolean {
    const { cell } = map.json;
    const x0 = Math.floor((x - hw) / cell);
    const x1 = Math.floor((x + hw) / cell);
    const y0 = Math.floor((y - hh) / cell);
    const y1 = Math.floor((y + hh) / cell);

    for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
            if (gx < 0 || gy < 0 || gx >= map.gw || gy >= map.gh) return true;
            if (map.grid[gy * map.gw + gx] === 1) return true;
        }
    }
    return false;
}

// ---------------------------------------------------------------------------
// Tìm đường (dùng cho "chạm để đi tới" trên điện thoại)
// ---------------------------------------------------------------------------

export type Point = { x: number; y: number };

/** Đoạn thẳng a -> b có đi được không (không chạm vật cản)? */
function lineClear(map: LoadedMap, a: Point, b: Point, hw: number, hh: number): boolean {
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(dist / 4));
    for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        if (isBlocked(map, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, hw, hh)) return false;
    }
    return true;
}

/**
 * Tìm đường đi từ `from` tới gần `to` bằng BFS trên lưới va chạm, rồi làm thẳng đường đi.
 * Trả về danh sách điểm cần đi qua (không gồm điểm xuất phát), hoặc null nếu không có đường.
 */
export function findPath(map: LoadedMap, from: Point, to: Point, hw: number, hh: number): Point[] | null {
    const { cell } = map.json;
    const { gw, gh } = map;
    const known = new Int8Array(gw * gh); // 0 chưa biết, 1 đi được, 2 bị chặn
    const walkable = (gx: number, gy: number) => {
        if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) return false;
        const k = gy * gw + gx;
        if (known[k] === 0) known[k] = isBlocked(map, (gx + 0.5) * cell, (gy + 0.5) * cell, hw, hh) ? 2 : 1;
        return known[k] === 1;
    };

    // Ô đi được gần nhất với một điểm (tìm theo vòng tròn mở rộng)
    const nearestWalkable = (p: Point): [number, number] | null => {
        const cx = Math.floor(p.x / cell);
        const cy = Math.floor(p.y / cell);
        for (let r = 0; r <= 14; r++) {
            let best: [number, number] | null = null;
            let bestD = Infinity;
            for (let dy = -r; dy <= r; dy++) {
                for (let dx = -r; dx <= r; dx++) {
                    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
                    if (!walkable(cx + dx, cy + dy)) continue;
                    const d = dx * dx + dy * dy;
                    if (d < bestD) {
                        bestD = d;
                        best = [cx + dx, cy + dy];
                    }
                }
            }
            if (best) return best;
        }
        return null;
    };

    const s = nearestWalkable(from);
    const g = nearestWalkable(to);
    if (!s || !g) return null;

    const prev = new Int32Array(gw * gh).fill(-2); // -2 chưa thăm, -1 là điểm đầu
    const startK = s[1] * gw + s[0];
    const goalK = g[1] * gw + g[0];
    prev[startK] = -1;
    const queue: number[] = [startK];
    const dirs: [number, number][] = [
        [1, 0], [-1, 0], [0, 1], [0, -1],
        [1, 1], [1, -1], [-1, 1], [-1, -1],
    ];

    let found = startK === goalK;
    for (let qi = 0; qi < queue.length && !found; qi++) {
        const k = queue[qi];
        const x = k % gw;
        const y = Math.floor(k / gw);
        for (const [dx, dy] of dirs) {
            const nx = x + dx;
            const ny = y + dy;
            if (!walkable(nx, ny)) continue;
            // đi chéo thì hai ô bên cạnh cũng phải đi được (không cắt góc vật cản)
            if (dx !== 0 && dy !== 0 && (!walkable(x + dx, y) || !walkable(x, y + dy))) continue;
            const nk = ny * gw + nx;
            if (prev[nk] !== -2) continue;
            prev[nk] = k;
            queue.push(nk);
            if (nk === goalK) {
                found = true;
                break;
            }
        }
    }
    if (!found) return null;

    const raw: Point[] = [];
    for (let k = goalK; k !== -1; k = prev[k]) {
        raw.push({ x: ((k % gw) + 0.5) * cell, y: (Math.floor(k / gw) + 0.5) * cell });
    }
    raw.reverse();

    // Làm thẳng: từ mỗi điểm nhảy tới điểm xa nhất mà vẫn nhìn thẳng thấy được
    const out: Point[] = [];
    let cur: Point = from;
    let i = 0;
    while (i < raw.length) {
        let j = raw.length - 1;
        while (j > i && !lineClear(map, cur, raw[j], hw, hh)) j--;
        out.push(raw[j]);
        cur = raw[j];
        i = j + 1;
    }
    return out;
}
