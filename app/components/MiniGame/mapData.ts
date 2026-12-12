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
