// Kiểm tra lỗi "sai hoa/thường tên file" TRƯỚC KHI push lên GitHub/Vercel.
//
// Vì sao cần: Windows/macOS không phân biệt hoa/thường nên import "./Hud" vẫn chạy khi file tên HUD.tsx,
// nhưng Git lưu đúng tên cũ và Vercel (Linux) sẽ báo "Module not found".
// Script này đối chiếu mọi import với danh sách file mà GIT đang theo dõi (đúng như Vercel sẽ thấy).
//
// Chạy:  npm run check:case          (hoặc: node scripts/check-case.mjs)
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const listArg = process.argv[2]; // chỉ dùng để thử nghiệm: đường dẫn file chứa danh sách file
const tracked = (listArg ? fs.readFileSync(listArg, "utf8") : execSync("git ls-files", { encoding: "utf8", maxBuffer: 1 << 26 }))
  .split(/\r?\n/).filter(Boolean).map((p) => p.replace(/\\/g, "/"));
const set = new Set(tracked);
const lower = new Map();
for (const f of tracked) lower.set(f.toLowerCase(), f);

const CODE = /\.(tsx?|jsx?|mjs|cjs)$/;
const EXT = ["", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json"];
const IMPORT_RE = /(?:from\s*|import\s*\(\s*|import\s+|require\s*\(\s*)["'`]((?:\.{1,2}\/|@\/)[^"'`$\n]*)["'`]/g;

function candidates(base) {
  const out = [];
  for (const e of EXT) out.push(base + e);
  for (const e of EXT.slice(1)) out.push(`${base}/index${e}`);
  return out;
}

let problems = 0;
for (const file of tracked.filter((f) => CODE.test(f) && !f.startsWith("node_modules/"))) {
  let src;
  try { src = fs.readFileSync(file, "utf8"); } catch { continue; }
  src = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, ""); // bỏ chú thích
  for (const m of src.matchAll(IMPORT_RE)) {
    const spec = m[1];
    const base = spec.startsWith("@/") ? spec.slice(2) : path.posix.normalize(path.posix.join(path.posix.dirname(file), spec));
    const cands = candidates(base);
    if (cands.some((c) => set.has(c))) continue;               // khớp chính xác: OK
    const wrongCase = cands.map((c) => lower.get(c.toLowerCase())).find(Boolean);
    if (wrongCase) {
      problems++;
      console.log(`✗ SAI HOA/THƯỜNG  ${file}\n    import "${spec}" nhưng Git lưu "${wrongCase}"`);
    } else if (!/\.(css|png|jpe?g|svg|webp|gif|mp3|ico)$/i.test(spec)) {
      problems++;
      console.log(`✗ KHÔNG TÌM THẤY  ${file}\n    import "${spec}" không khớp file nào Git đang theo dõi (đã git add chưa?)`);
    }
  }
}
if (problems) {
  console.log(`\nCó ${problems} vấn đề. Cách sửa tên file chỉ khác hoa/thường trong Git:\n  git mv TênCũ tmp-tên && git mv tmp-tên TênĐúng`);
  process.exit(1);
}
console.log(`OK: ${tracked.length} file được Git theo dõi, mọi import đều khớp chính xác hoa/thường.`);
