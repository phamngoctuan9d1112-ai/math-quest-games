// Dữ liệu 12 lớp của mini game: tên vùng đất, chủ đề, NPC và 6 câu đố cho mỗi lớp.
// Công thức viết trong $...$ (hiển thị bằng KaTeX qua MathText).

export type MiniQuestion = {
    q: string;
    options: [string, string, string, string];
    /** vị trí đáp án đúng trong options (0-3) */
    answer: number;
    explain: string;
};

export type Tier = "Tiểu học" | "THCS" | "THPT";

export type GradeInfo = {
    grade: number;
    tier: Tier;
    /** tên vùng đất (khớp với tên trong scripts/mapgen/themes.py) */
    name: string;
    /** chủ đề kiến thức của các câu đố */
    topic: string;
    /** màu nhấn của lớp */
    accent: string;
    /** tên 6 NPC, theo thứ tự trạm trong file bản đồ */
    npcs: string[];
    questions: MiniQuestion[];
};

export const QUESTIONS_PER_GRADE = 6;

export const GRADES: GradeInfo[] = [
    {
        grade: 1, tier: "Tiểu học", name: "Đồng Cỏ Khởi Đầu", topic: "Cộng, trừ trong phạm vi 20", accent: "#ffd24a",
        npcs: ["Bác Nông Dân", "Cô Bướm Vàng", "Chú Thợ Mộc", "Bà Bán Hoa", "Ông Trưởng Làng", "Bé Đếm Sao"],
        questions: [
            { q: "Có 3 chú thỏ đang ăn cỏ, thêm 4 chú thỏ nữa chạy tới. Tất cả có mấy chú thỏ?", options: ["6", "8", "9", "7"], answer: 3, explain: "3 + 4 = 7 chú thỏ." },
            { q: "9 − 5 = ?", options: ["4", "5", "3", "6"], answer: 0, explain: "Bớt 5 từ 9 còn 4." },
            { q: "Trong các số 12, 8, 17, 15, số nào lớn nhất?", options: ["12", "8", "17", "15"], answer: 2, explain: "17 lớn hơn 12, 8 và 15." },
            { q: "Mỗi rổ có 5 quả táo. Hai rổ có tất cả bao nhiêu quả táo?", options: ["7", "10", "12", "15"], answer: 1, explain: "5 + 5 = 10 quả." },
            { q: "Số liền sau của 19 là số nào?", options: ["18", "21", "20", "10"], answer: 2, explain: "Số liền sau của 19 là 19 + 1 = 20." },
            { q: "Điền số thích hợp: 8 + ? = 15", options: ["6", "7", "8", "9"], answer: 1, explain: "15 − 8 = 7 nên cần điền 7." },
        ],
    },
    {
        grade: 2, tier: "Tiểu học", name: "Làng Nông Trại", topic: "Bảng nhân, bảng chia, cộng trừ có nhớ", accent: "#ffc83d",
        npcs: ["Bác Nông Dân", "Cô Chăn Gà", "Chú Thợ Xay", "Bà Bán Trứng", "Ông Chủ Trại", "Bé Chăn Bò"],
        questions: [
            { q: "6 × 4 = ?", options: ["24", "26", "28", "20"], answer: 0, explain: "6 × 4 = 24." },
            { q: "Bác nông dân có 45 quả trứng, bán đi 18 quả. Còn lại bao nhiêu quả?", options: ["37", "27", "33", "23"], answer: 1, explain: "45 − 18 = 27 quả." },
            { q: "20 : 5 = ?", options: ["3", "5", "4", "6"], answer: 2, explain: "5 × 4 = 20 nên 20 : 5 = 4." },
            { q: "1 m bằng bao nhiêu đề-xi-mét (dm)?", options: ["100", "10", "1", "1000"], answer: 1, explain: "1 m = 10 dm." },
            { q: "58 + 27 = ?", options: ["75", "83", "85", "95"], answer: 2, explain: "58 + 27 = 85 (8 + 7 = 15 viết 5 nhớ 1)." },
            { q: "Có 3 chuồng, mỗi chuồng 7 con gà. Có tất cả bao nhiêu con gà?", options: ["21", "10", "24", "28"], answer: 0, explain: "3 × 7 = 21 con gà." },
        ],
    },
    {
        grade: 3, tier: "Tiểu học", name: "Rừng Nấm Thần Kỳ", topic: "Nhân, chia trong phạm vi 1000, chu vi", accent: "#ff7ab8",
        npcs: ["Thầy Nấm Đỏ", "Cô Nấm Tím", "Ông Nấm Xanh", "Bà Tiên Rừng", "Chú Hái Nấm", "Cụ Rêu Già"],
        questions: [
            { q: "125 × 3 = ?", options: ["365", "375", "385", "355"], answer: 1, explain: "125 × 3 = 375." },
            { q: "Chu vi hình vuông có cạnh 9 cm là", options: ["18 cm", "27 cm", "36 cm", "81 cm"], answer: 2, explain: "Chu vi = 9 × 4 = 36 cm." },
            { q: "840 : 4 = ?", options: ["210", "220", "200", "240"], answer: 0, explain: "840 : 4 = 210." },
            { q: "Chu vi hình chữ nhật có chiều dài 12 cm, chiều rộng 5 cm là", options: ["17 cm", "60 cm", "34 cm", "29 cm"], answer: 2, explain: "(12 + 5) × 2 = 34 cm." },
            { q: "Gấp 6 lên 5 lần được số nào?", options: ["11", "30", "1", "35"], answer: 1, explain: "Gấp lên 5 lần là nhân với 5: 6 × 5 = 30." },
            { q: "Một giờ có 60 phút. Hỏi 3 giờ có bao nhiêu phút?", options: ["120", "160", "180", "240"], answer: 2, explain: "60 × 3 = 180 phút." },
        ],
    },
    {
        grade: 4, tier: "Tiểu học", name: "Hồ Sen Xanh", topic: "Phân số, trung bình cộng, diện tích", accent: "#5ce0c8",
        npcs: ["Bác Chèo Thuyền", "Cô Hái Sen", "Ông Câu Cá", "Bà Cụ Hồ", "Chú Gác Cầu", "Thầy Ếch Xanh"],
        questions: [
            { q: "Phân số nào bằng $\\frac{1}{2}$?", options: ["$\\frac{2}{3}$", "$\\frac{3}{6}$", "$\\frac{2}{5}$", "$\\frac{4}{6}$"], answer: 1, explain: "$\\frac{3}{6}$ rút gọn (chia cả tử và mẫu cho 3) được $\\frac{1}{2}$." },
            { q: "Trung bình cộng của 12, 18 và 24 là", options: ["16", "20", "18", "54"], answer: 2, explain: "(12 + 18 + 24) : 3 = 54 : 3 = 18." },
            { q: "$\\frac{3}{4} + \\frac{1}{4} = ?$", options: ["$\\frac{4}{8}$", "$\\frac{3}{16}$", "$1$", "$\\frac{1}{2}$"], answer: 2, explain: "Cùng mẫu số: $\\frac{3+1}{4} = \\frac{4}{4} = 1$." },
            { q: "Diện tích hình chữ nhật dài 15 m, rộng 8 m là", options: ["46 m²", "120 m²", "23 m²", "130 m²"], answer: 1, explain: "15 × 8 = 120 m²." },
            { q: "Làm tròn số 3 478 đến hàng trăm được số", options: ["3 400", "3 500", "3 480", "3 000"], answer: 1, explain: "Chữ số hàng chục là 7 (từ 5 trở lên) nên làm tròn lên: 3 500." },
            { q: "$\\frac{2}{3}$ của 18 là", options: ["6", "9", "12", "27"], answer: 2, explain: "18 : 3 × 2 = 12." },
        ],
    },
    {
        grade: 5, tier: "Tiểu học", name: "Rừng Mùa Thu", topic: "Số thập phân, phần trăm, vận tốc, hình học", accent: "#ff9a3c",
        npcs: ["Bác Tiều Phu", "Cô Hái Quả", "Ông Thợ Mộc", "Bà Nấu Mứt", "Chú Kiểm Lâm", "Cụ Lá Vàng"],
        questions: [
            { q: "3,5 + 2,75 = ?", options: ["5,25", "6,05", "5,75", "6,25"], answer: 3, explain: "3,50 + 2,75 = 6,25." },
            { q: "25% của 80 là", options: ["16", "20", "25", "40"], answer: 1, explain: "80 × 25 : 100 = 20." },
            { q: "Một ô tô đi 150 km trong 3 giờ. Vận tốc của ô tô là", options: ["45 km/giờ", "50 km/giờ", "450 km/giờ", "53 km/giờ"], answer: 1, explain: "Vận tốc = quãng đường : thời gian = 150 : 3 = 50 km/giờ." },
            { q: "Diện tích hình tam giác có đáy 10 cm, chiều cao 6 cm là", options: ["60 cm²", "16 cm²", "30 cm²", "32 cm²"], answer: 2, explain: "10 × 6 : 2 = 30 cm²." },
            { q: "Viết $\\frac{3}{5}$ dưới dạng số thập phân", options: ["0,35", "0,6", "0,53", "3,5"], answer: 1, explain: "$\\frac{3}{5} = \\frac{6}{10} = 0{,}6$." },
            { q: "Thể tích hình hộp chữ nhật dài 5 cm, rộng 4 cm, cao 3 cm là", options: ["12 cm³", "47 cm³", "60 cm³", "94 cm³"], answer: 2, explain: "5 × 4 × 3 = 60 cm³." },
        ],
    },
    {
        grade: 6, tier: "THCS", name: "Đầm Phá Hải Đăng", topic: "Số nguyên, ƯCLN – BCNN, phân số", accent: "#33d6d0",
        npcs: ["Thuyền Trưởng", "Cô Nhặt Sò", "Ông Hải Đăng", "Chú Ngư Dân", "Bà Bán Dừa", "Thầy Cá Heo"],
        questions: [
            { q: "$(-8) + 5 = ?$", options: ["$3$", "$-13$", "$-3$", "$13$"], answer: 2, explain: "Hai số khác dấu: lấy 8 − 5 = 3 rồi mang dấu của số có giá trị tuyệt đối lớn hơn, được $-3$." },
            { q: "Ước chung lớn nhất của 12 và 18 là", options: ["2", "3", "6", "36"], answer: 2, explain: "12 = 2² · 3 và 18 = 2 · 3², ƯCLN = 2 · 3 = 6." },
            { q: "Số nào sau đây là số nguyên tố?", options: ["21", "27", "29", "33"], answer: 2, explain: "21, 27, 33 đều chia hết cho 3; 29 chỉ chia hết cho 1 và 29." },
            { q: "Bội chung nhỏ nhất của 4 và 6 là", options: ["24", "12", "10", "2"], answer: 1, explain: "Bội của 4: 4, 8, 12... Bội của 6: 6, 12... nên BCNN = 12." },
            { q: "$\\frac{2}{3} + \\frac{1}{6} = ?$", options: ["$\\frac{5}{6}$", "$\\frac{3}{9}$", "$\\frac{3}{6}$", "$\\frac{1}{2}$"], answer: 0, explain: "$\\frac{4}{6} + \\frac{1}{6} = \\frac{5}{6}$." },
            { q: "Hai góc kề bù có tổng số đo bằng", options: ["$90^\\circ$", "$180^\\circ$", "$360^\\circ$", "$45^\\circ$"], answer: 1, explain: "Hai góc kề bù tạo thành một góc bẹt nên tổng là $180^\\circ$." },
        ],
    },
    {
        grade: 7, tier: "THCS", name: "Sa Mạc Kim Tự Tháp", topic: "Lũy thừa, tỉ lệ, góc trong tam giác", accent: "#ffb23a",
        npcs: ["Nhà Thám Hiểm", "Cô Dắt Lạc Đà", "Ông Pharaoh", "Bà Thầy Bói", "Chú Lái Buôn", "Cụ Cát Vàng"],
        questions: [
            { q: "$(-2)^3 = ?$", options: ["$-6$", "$8$", "$-8$", "$6$"], answer: 2, explain: "$(-2)^3 = (-2)(-2)(-2) = -8$." },
            { q: "Tổng ba góc trong một tam giác bằng", options: ["$90^\\circ$", "$180^\\circ$", "$360^\\circ$", "$270^\\circ$"], answer: 1, explain: "Tổng ba góc của mọi tam giác là $180^\\circ$." },
            { q: "Nếu $\\frac{x}{3} = \\frac{8}{12}$ thì $x$ bằng", options: ["1", "3", "2", "4"], answer: 2, explain: "$x = \\frac{3 \\cdot 8}{12} = 2$." },
            { q: "$2^3 \\cdot 2^4 = ?$", options: ["$2^{12}$", "$2^7$", "$4^7$", "$2^1$"], answer: 1, explain: "Nhân hai lũy thừa cùng cơ số: cộng số mũ, $2^{3+4} = 2^7$." },
            { q: "Hai đại lượng tỉ lệ thuận: khi $x = 2$ thì $y = 6$. Khi $x = 5$ thì $y$ bằng", options: ["10", "12", "15", "30"], answer: 2, explain: "Hệ số tỉ lệ $k = 6 : 2 = 3$ nên $y = 3 \\cdot 5 = 15$." },
            { q: "Tam giác cân có góc ở đỉnh bằng $40^\\circ$. Mỗi góc ở đáy bằng", options: ["$70^\\circ$", "$140^\\circ$", "$50^\\circ$", "$80^\\circ$"], answer: 0, explain: "$(180^\\circ - 40^\\circ) : 2 = 70^\\circ$." },
        ],
    },
    {
        grade: 8, tier: "THCS", name: "Làng Tuyết Trắng", topic: "Hằng đẳng thức, phương trình, tam giác đồng dạng", accent: "#7ad8ff",
        npcs: ["Ông Già Tuyết", "Cô Trượt Băng", "Bác Thợ Củi", "Bà Dệt Len", "Chú Gác Đêm", "Thầy Gấu Trắng"],
        questions: [
            { q: "$(x+3)^2 = ?$", options: ["$x^2 + 9$", "$x^2 + 3x + 9$", "$x^2 + 6x + 9$", "$x^2 + 6x + 3$"], answer: 2, explain: "$(a+b)^2 = a^2 + 2ab + b^2$ nên $(x+3)^2 = x^2 + 6x + 9$." },
            { q: "Nghiệm của phương trình $2x - 6 = 0$ là", options: ["$x = -3$", "$x = 3$", "$x = 6$", "$x = 12$"], answer: 1, explain: "$2x = 6 \\Rightarrow x = 3$." },
            { q: "Phân tích thành nhân tử: $x^2 - 16$", options: ["$(x-4)^2$", "$(x-8)(x+8)$", "$(x-4)(x+4)$", "$(x+4)^2$"], answer: 2, explain: "Hiệu hai bình phương: $x^2 - 4^2 = (x-4)(x+4)$." },
            { q: "Trong hình chữ nhật, hai đường chéo", options: ["vuông góc với nhau", "bằng nhau", "song song với nhau", "bằng một nửa cạnh"], answer: 1, explain: "Hai đường chéo của hình chữ nhật bằng nhau và cắt nhau tại trung điểm mỗi đường." },
            { q: "Rút gọn $\\frac{x^2-1}{x-1}$ (với $x \\neq 1$)", options: ["$x - 1$", "$x + 1$", "$x$", "$1$"], answer: 1, explain: "$\\frac{(x-1)(x+1)}{x-1} = x + 1$." },
            { q: "Tam giác ABC có M thuộc AB, N thuộc AC, MN // BC, AM = 2, AB = 6, AC = 9. Độ dài AN là", options: ["3", "6", "4", "2"], answer: 0, explain: "Theo định lí Ta-lét: $\\frac{AN}{AC} = \\frac{AM}{AB} = \\frac{1}{3}$ nên AN = 3." },
        ],
    },
    {
        grade: 9, tier: "THCS", name: "Hang Pha Lê", topic: "Căn bậc hai, hệ phương trình, hàm số, đường tròn", accent: "#b48cff",
        npcs: ["Thợ Mỏ Lão Làng", "Cô Pha Lê", "Ông Thạch Anh", "Bà Đá Quý", "Chú Đào Hầm", "Thầy Dơi Đêm"],
        questions: [
            { q: "$\\sqrt{49} + \\sqrt{25} = ?$", options: ["12", "74", "$\\sqrt{74}$", "2"], answer: 0, explain: "$7 + 5 = 12$." },
            { q: "Giải hệ phương trình $x + y = 5$ và $x - y = 1$. Nghiệm $(x; y)$ là", options: ["$(2; 3)$", "$(3; 2)$", "$(4; 1)$", "$(1; 4)$"], answer: 1, explain: "Cộng hai phương trình: $2x = 6$ nên $x = 3$, suy ra $y = 2$." },
            { q: "Hai nghiệm của phương trình $x^2 - 5x + 6 = 0$ là", options: ["1 và 6", "2 và 3", "−2 và −3", "−1 và −6"], answer: 1, explain: "$x^2 - 5x + 6 = (x-2)(x-3)$." },
            { q: "Đồ thị hàm số $y = 2x + 1$ cắt trục tung tại điểm", options: ["$(0; 1)$", "$(1; 0)$", "$(0; 2)$", "$(0; -1)$"], answer: 0, explain: "Cho $x = 0$ được $y = 1$." },
            { q: "Tổng hai nghiệm của phương trình $x^2 - 7x + 10 = 0$ bằng", options: ["10", "−7", "7", "3"], answer: 2, explain: "Theo Vi-ét: $x_1 + x_2 = -\\frac{b}{a} = 7$." },
            { q: "Góc nội tiếp chắn nửa đường tròn có số đo bằng", options: ["$60^\\circ$", "$180^\\circ$", "$45^\\circ$", "$90^\\circ$"], answer: 3, explain: "Góc nội tiếp chắn nửa đường tròn là góc vuông." },
        ],
    },
    {
        grade: 10, tier: "THPT", name: "Thung Lũng Dung Nham", topic: "Tập hợp, hàm số bậc hai, hệ thức lượng, vectơ", accent: "#ff7a2a",
        npcs: ["Thợ Rèn Vulcan", "Cô Lửa Hồng", "Ông Núi Lửa", "Bà Tro Tàn", "Chú Gác Lò", "Thầy Rồng Đỏ"],
        questions: [
            { q: "Cho $A = \\{1; 2; 3; 4\\}$ và $B = \\{3; 4; 5\\}$. Tập $A \\cap B$ là", options: ["$\\{3; 4\\}$", "$\\{1; 2; 3; 4; 5\\}$", "$\\{1; 2\\}$", "$\\{5\\}$"], answer: 0, explain: "Giao của hai tập gồm các phần tử thuộc cả hai tập: 3 và 4." },
            { q: "Đỉnh của parabol $y = x^2 - 4x + 3$ là", options: ["$(-2; 1)$", "$(2; 1)$", "$(2; -1)$", "$(4; 3)$"], answer: 2, explain: "$x = -\\frac{b}{2a} = 2$, $y = 4 - 8 + 3 = -1$." },
            { q: "Phủ định của mệnh đề “$\\forall x \\in \\mathbb{R},\\ x^2 \\ge 0$” là", options: ["$\\exists x \\in \\mathbb{R},\\ x^2 < 0$", "$\\forall x \\in \\mathbb{R},\\ x^2 < 0$", "$\\exists x \\in \\mathbb{R},\\ x^2 \\ge 0$", "$\\forall x \\in \\mathbb{R},\\ x^2 \\le 0$"], answer: 0, explain: "Phủ định của “với mọi” là “tồn tại”, và $\\ge$ đổi thành $<$." },
            { q: "Tập nghiệm của bất phương trình $2x - 4 > 0$ là", options: ["$(-\\infty; 2)$", "$(2; +\\infty)$", "$[2; +\\infty)$", "$(4; +\\infty)$"], answer: 1, explain: "$2x > 4 \\Rightarrow x > 2$." },
            { q: "Tam giác ABC có $b = 4$, $c = 6$, $\\hat{A} = 60^\\circ$. Độ dài cạnh $a$ bằng", options: ["$\\sqrt{52}$", "$2\\sqrt{7}$", "$\\sqrt{76}$", "$10$"], answer: 1, explain: "$a^2 = 16 + 36 - 2 \\cdot 4 \\cdot 6 \\cdot \\cos 60^\\circ = 28$ nên $a = 2\\sqrt{7}$." },
            { q: "Cho $\\vec{a} = (1; 2)$ và $\\vec{b} = (3; -1)$. Tọa độ $\\vec{a} + \\vec{b}$ là", options: ["$(2; 3)$", "$(4; 3)$", "$(-2; 3)$", "$(4; 1)$"], answer: 3, explain: "Cộng từng thành phần: $(1+3; 2+(-1)) = (4; 1)$." },
        ],
    },
    {
        grade: 11, tier: "THPT", name: "Di Tích Cổ Đại", topic: "Lượng giác, cấp số, giới hạn, đạo hàm", accent: "#8fe0b0",
        npcs: ["Giáo Sư Cổ Học", "Cô Khảo Cổ", "Ông Thủ Thư", "Bà Giữ Đền", "Chú Gác Đền", "Cụ Pi-ta-go"],
        questions: [
            { q: "$\\sin^2 x + \\cos^2 x = ?$", options: ["$0$", "$1$", "$2$", "$\\sin 2x$"], answer: 1, explain: "Đây là hệ thức lượng giác cơ bản: $\\sin^2 x + \\cos^2 x = 1$." },
            { q: "Cấp số cộng có $u_1 = 3$ và công sai $d = 2$. Số hạng $u_5$ bằng", options: ["13", "10", "11", "15"], answer: 2, explain: "$u_5 = u_1 + 4d = 3 + 8 = 11$." },
            { q: "$\\lim_{n \\to \\infty} \\dfrac{3n + 1}{n + 2}$ bằng", options: ["$1$", "$3$", "$\\frac{1}{2}$", "$+\\infty$"], answer: 1, explain: "Chia tử và mẫu cho $n$: $\\dfrac{3 + 1/n}{1 + 2/n} \\to 3$." },
            { q: "Đạo hàm của hàm số $y = x^3$ là", options: ["$x^2$", "$3x$", "$3x^2$", "$\\frac{x^4}{4}$"], answer: 2, explain: "$(x^n)' = n x^{n-1}$ nên $(x^3)' = 3x^2$." },
            { q: "Cấp số nhân có $u_1 = 2$ và công bội $q = 3$. Tổng ba số hạng đầu là", options: ["18", "26", "54", "8"], answer: 1, explain: "$2 + 6 + 18 = 26$." },
            { q: "Phương trình $\\sin x = 0$ có nghiệm ($k \\in \\mathbb{Z}$)", options: ["$x = \\frac{\\pi}{2} + k\\pi$", "$x = k2\\pi$", "$x = \\frac{\\pi}{4} + k\\pi$", "$x = k\\pi$"], answer: 3, explain: "$\\sin x = 0$ tại các điểm $0, \\pi, 2\\pi, \\dots$ nên $x = k\\pi$." },
        ],
    },
    {
        grade: 12, tier: "THPT", name: "Thiên Văn Đài", topic: "Cực trị, nguyên hàm, tích phân, xác suất", accent: "#ffe27a",
        npcs: ["Nhà Thiên Văn", "Cô Sao Mai", "Ông Kính Viễn Vọng", "Bà Lịch Sao", "Chú Trực Đêm", "Giáo Sư Gauss"],
        questions: [
            { q: "Hàm số $y = x^3 - 3x$ đạt cực đại tại", options: ["$x = 1$", "$x = -1$", "$x = 0$", "$x = 3$"], answer: 1, explain: "$y' = 3x^2 - 3 = 0 \\Rightarrow x = \\pm 1$. $y'' = 6x$ âm tại $x = -1$ nên đó là điểm cực đại." },
            { q: "$\\int 2x \\, dx = ?$", options: ["$2x^2 + C$", "$x + C$", "$x^2 + C$", "$\\frac{x^2}{2} + C$"], answer: 2, explain: "$(x^2)' = 2x$ nên nguyên hàm là $x^2 + C$." },
            { q: "$\\int_0^1 3x^2 \\, dx = ?$", options: ["$3$", "$1$", "$\\frac{1}{3}$", "$0$"], answer: 1, explain: "$\\left[x^3\\right]_0^1 = 1 - 0 = 1$." },
            { q: "Giá trị lớn nhất của hàm số $y = -x^2 + 4x + 1$ là", options: ["$1$", "$4$", "$5$", "$3$"], answer: 2, explain: "Đỉnh tại $x = 2$, $y = -4 + 8 + 1 = 5$ và $a < 0$ nên đó là giá trị lớn nhất." },
            { q: "Gieo một con xúc xắc cân đối. Xác suất xuất hiện mặt có số chấm chia hết cho 3 là", options: ["$\\frac{1}{6}$", "$\\frac{1}{2}$", "$\\frac{2}{3}$", "$\\frac{1}{3}$"], answer: 3, explain: "Các mặt 3 và 6 thỏa mãn: $\\frac{2}{6} = \\frac{1}{3}$." },
            { q: "Đường tiệm cận đứng của đồ thị $y = \\dfrac{x + 1}{x - 2}$ là", options: ["$x = 2$", "$y = 1$", "$x = -1$", "$y = 2$"], answer: 0, explain: "Mẫu bằng 0 tại $x = 2$ mà tử khác 0, nên $x = 2$ là tiệm cận đứng." },
        ],
    },
];

export const TIERS: { tier: Tier; label: string; range: string }[] = [
    { tier: "Tiểu học", label: "Tiểu học", range: "Lớp 1 – 5" },
    { tier: "THCS", label: "Trung học cơ sở", range: "Lớp 6 – 9" },
    { tier: "THPT", label: "Trung học phổ thông", range: "Lớp 10 – 12" },
];

export function getGrade(grade: number): GradeInfo {
    return GRADES.find((g) => g.grade === grade) ?? GRADES[0];
}
