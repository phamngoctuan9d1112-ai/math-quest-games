import { Baloo_2 } from "next/font/google";

// Phông chữ tròn, dễ đọc, có đủ dấu tiếng Việt – dùng chung cho toàn bộ mini game
export const gameFont = Baloo_2({
    subsets: ["latin", "vietnamese"],
    weight: ["500", "600", "700", "800"],
    display: "swap",
});
