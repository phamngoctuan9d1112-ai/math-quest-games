"use client";

import { useEffect, useState, useRef } from "react";
import dynamic from "next/dynamic";
import { REWARD_INFO, rollChestReward } from "./components/rewards";
import { unlockAchievement } from "./lib/achievement";
import { trackEvent } from "./lib/analytics";
import { worldThemes } from "./data/worldThemes";
import { playSound } from "./lib/sound";
import { stories } from "./data/storyIndex";
import LoadingScreen from "./components/LoadingScreen";
import { motion } from "framer-motion";
import WorldSelect from "./components/WorldSelect";
import TopBar from "./components/TopBar";
import AchievementList from "./components/AchievementList";
import { achievements } from "./data/achievements";
import { getWorlds } from "./data/worlds";
import { loadWorld } from "./data/questions/loader";
import StartScreen from "./components/StartScreen";
import Confetti from "react-confetti";
import SubMap from "./components/SubMap"; 
import { createBrowserClient } from '@supabase/ssr';

// Các màn hình/modal nặng chỉ tải khi cần dùng -> giảm JS lúc mở trang
const StoryModal = dynamic(() => import("./components/StoryModal"));
const MiniGame = dynamic(() => import("./components/MiniGame/MiniGame"));
const BattleScreen = dynamic(() => import("./components/battle/BattleScreen"));
const ChestInventory = dynamic(() => import("./components/ChestInventory"));
const Shop = dynamic(() => import("./components/Shop"));
const AISolution = dynamic(() => import("./components/AISolution"));
const PremiumModal = dynamic(() => import("./components/PremiumModal"));
const Inventory = dynamic(() => import("./components/Inventory"));
const ChestRoom = dynamic(() => import("./components/ChestRoom"));
const TermsModal = dynamic(() => import("./components/TermsModal"));
const AccountModal = dynamic(() => import("./components/AccountModal"));

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);



function VictoryModal({
  reward,
  chest,
  onClose,
}: {
  reward: {
    xp: number;
    coins: number;
    shards: number;
  };
  chest: string | null;
  onClose: () => void;
}) {
  return (
    <div
      className="
      fixed
      inset-0
      bg-black/70
      flex
      items-center
      justify-center
      z-[9999]
      "
    >
      <Confetti
  recycle={false}
  numberOfPieces={400}
/>
      <motion.div
      
        initial={{
          scale: 0,
          opacity: 0,
        }}
        animate={{
          scale: 1,
          opacity: 1,
        }}
        transition={{
          duration: 0.4,
        }}
        className="
        bg-white
        rounded-3xl
        p-5
        sm:p-8
        w-[420px]
        max-w-[95%]
        text-center
        shadow-2xl
        "
      >
        <div className="text-7xl">
          🎉
        </div>

        <motion.h2
  initial={{
    y: -100,
    opacity: 0,
  }}
  animate={{
    y: 0,
    opacity: 1,
  }}
  transition={{
    duration: 0.5,
  }}
  className="
  text-4xl
  font-black
  mt-4
  text-orange-500
  "
>
  🎉 WORLD HOÀN THÀNH
</motion.h2>

        <div className="mt-6 space-y-3">

          <motion.div
  initial={{ scale: 0 }}
  animate={{ scale: [1, 1.3, 1] }}
  transition={{
    duration: 0.6,
    delay: 0.3,
  }}
  className="
  text-4xl
  font-black
  text-yellow-500
  "
>
  ⭐ +{reward.xp} XP
</motion.div>

          <motion.div
  initial={{
    x: -100,
    opacity: 0,
  }}
  animate={{
    x: 0,
    opacity: 1,
  }}
  transition={{
    delay: 0.8,
    duration: 0.6,
  }}
  className="
  text-4xl
  font-black
  text-yellow-600
  "
>
  🪙 +{reward.coins} Coin
</motion.div>

          <motion.div
  initial={{
    rotate: -360,
    scale: 0,
  }}
  animate={{
    rotate: 0,
    scale: 1,
  }}
  transition={{
    delay: 1.3,
    duration: 0.8,
  }}
  className="
  text-4xl
  font-black
  text-purple-600
  "
>
  🧩 +{reward.shards}
</motion.div>
        </div>

        {chest && (
  <motion.div
    initial={{ scale: 0 }}
    animate={{ scale: 1 }}
    transition={{ delay: 1.8 }}
    className="
      mt-6
      text-3xl
      font-black
      text-amber-500
    "
  >
    🎁 Nhận được {chest} Chest!
  </motion.div>
)}

        <button
          onClick={onClose}
          className="
          mt-8
          w-full
          bg-orange-500
          hover:bg-orange-600
          text-white
          py-3
          rounded-xl
          font-bold
          "
        >
          Tiếp tục
        </button>
      </motion.div>
    </div>
  );
}


export default function Home() {


  const [userName, setUserName] = useState("");
  const [started, setStarted] = useState<boolean>(false);
  const [showInventory, setShowInventory] = useState(false);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [pet, setPet] = useState("🥚");
  const [dailyRewardClaimed, setDailyRewardClaimed] = useState<boolean>(false);
  const [newWorldUnlocked, setNewWorldUnlocked] = useState<number | null>(null);
  const [unlockedWorlds, setUnlockedWorlds] = useState([1, 27, 62]);
  const [unlockedAchievements, setUnlockedAchievements] = useState<number[]>([]);
  const [selectedWorld, setSelectedWorld] = useState<number | null>(null);
  const [showTFAnswer, setShowTFAnswer] = useState(false);
  const [weapon, setWeapon] = useState("🪵");
  const [shieldActive, setShieldActive] = useState(false);
  const [magicStoneActive, setMagicStoneActive] = useState(false);
  const [showChestRoom, setShowChestRoom] =
useState(false);
const [showMiniGame, setShowMiniGame] = useState(false);
const [showAccount, setShowAccount] = useState(false);
const [shield, setShield] = useState(0);
const [showAI, setShowAI] = useState(false);

const [aiLoading, setAiLoading] = useState(false);

const [aiAnswer, setAiAnswer] = useState("");
const [scroll, setScroll] = useState(0);

const [book, setBook] = useState(0);
const [showPremiumModal, setShowPremiumModal] = useState(false);
const [magicStone, setMagicStone] = useState(0);

const [potion, setPotion] = useState(0);
const [remainingExplanations, setRemainingExplanations] = useState(10);
const [showStory, setShowStory] = useState(false);
const [hiddenOptions, setHiddenOptions] = useState<number[]>([]);
const [storyIndex, setStoryIndex] = useState(0);

const [dailyExplanationUsed, setDailyExplanationUsed] = useState(0);
const [storyData, setStoryData] = useState<any[]>([]);
const [itemUsedThisQuestion, setItemUsedThisQuestion] = useState(false);
const [storyMode, setStoryMode] = useState<"intro" | "ending">("intro");
const [chests, setChests] =
useState<any[]>([]);
  const [attacking, setAttacking] = useState(false);
  const initializedRef = useRef(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [streak, setStreak] = useState(1);
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [showCorrectAnswer, setShowCorrectAnswer] = useState(false);
  const [message, setMessage] = useState("");
  const answerLockRef = useRef(false);   // chặn bấm đúp trong lúc chờ máy chủ chấm đáp án
  const economyErrorRef = useRef("");    // lỗi gần nhất từ máy chủ, để báo cho người chơi
  const [shopMessage, setShopMessage] = useState("");
  const [current, setCurrent] = useState(0);
  const [showChestInventory, setShowChestInventory] =
useState(false);

const [chestItems, setChestItems] =
useState<string[]>([]);
  const [worldData, setWorldData] = useState<any>(null);
  const [showAuthModal,
setShowAuthModal] =
useState(false);
  const [showAuth,setShowAuth] =
useState(false);
  const [avatar, setAvatar] =
useState("default");
  const [formulaShards, setFormulaShards] = useState(0);
  const [showVictory, setShowVictory] =
  useState(false);

  const [newChest, setNewChest] = useState<string | null>(null);

  const [mascotState, setMascotState] =
useState<
  "idle"
  | "happy"
  | "sad"
  | "celebrate"
  | "thinking"
>("idle");

const [mascotMessage, setMascotMessage] =
useState("");

const [victoryReward, setVictoryReward] =
  useState({
    xp: 0,
    coins: 0,
    shards: 0,
  });
// Thay vì: const [currentBoss, setCurrentBoss] = useState(null);
// Hãy sửa thành:

  const [xp, setXp] = useState(0);
  const [coins, setCoins] = useState(0);
 
  const [isPremium, setIsPremium] = useState(false);
const [premiumUntil, setPremiumUntil] = useState<string | null>(null);
  const [hearts, setHearts] = useState(3);
  const MAX_HEARTS = 3;
  const [showShop, setShowShop] = useState(false);
  const [currentScreen, setCurrentScreen] = useState<
    "game" |
    "shop" |
    "premium"
>("game");
  const [inventory, setInventory] = useState<string[]>([]);
  async function requestGameEconomy(payload: Record<string, unknown>, options?: { retry?: boolean }) {
    economyErrorRef.current = "";
    // Chỉ thử lại các hành động an toàn khi gửi 2 lần (chấm đáp án, nhận thưởng). Mua hàng thì không.
    const attempts = options?.retry ? 2 : 1;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        economyErrorRef.current = "Bạn cần đăng nhập lại.";
        return null;
      }
      try {
        const response = await fetch("/api/game-economy", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify(payload),
        });
        const result = await response.json().catch(() => null);
        if (response.ok && result?.success) {
          if (typeof result.xp === "number") setXp(result.xp);
          if (typeof result.coins === "number") setCoins(result.coins);
          return result;
        }
        economyErrorRef.current = result?.error || "Máy chủ chưa phản hồi đúng.";
        if (result?.error) console.error("GAME ECONOMY:", result.error);
        // Lỗi do yêu cầu không hợp lệ (4xx) thì thử lại cũng vô ích
        if (response.status >= 400 && response.status < 500) return null;
      } catch (error) {
        console.error("GAME ECONOMY REQUEST FAILED", error);
        economyErrorRef.current = "Không kết nối được máy chủ. Hãy kiểm tra mạng.";
      }
      if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 600));
    }
    return null;
  }
  const buyItem = async (
    item: string,
    _price: number
) => {

    const purchase = await requestGameEconomy({ action: "purchase", itemId: item });
    if (!purchase) {
        showShopMessage(`❌ ${economyErrorRef.current || "Không thể mua vật phẩm. Hãy thử lại."}`);
        return;
    }

    switch (item) {

        case "heart":

            setHearts(prev => prev + 1);

            break;

        case "shield":

            setShield(prev => prev + 1);

            break;

        case "book":

            setBook(prev => prev + 1);

            break;

        case "scroll":

            setScroll(prev => prev + 1);

            break;

        case "magic":

            setMagicStone(prev => prev + 1);

            break;

        case "potion":

            setPotion(prev => prev + 1);

            break;
        case "dog": setPet("🐶"); break;
        case "cat": setPet("🐱"); break;
        case "dragonPet": setPet("🐉"); break;
        case "phoenix": setPet("🦅"); break;
        case "robot": setPet("🤖"); break;
        case "wizard": setAvatar("wizard"); break;
        case "hero": setAvatar("hero"); break;
        case "dragon": setAvatar("dragon"); break;
        case "king": case "vip": setAvatar("king"); break;
        case "sword": setWeapon("⚔️"); break;
        case "axe": setWeapon("🪓"); break;
        case "staff": setWeapon("🪄"); break;

        default:

            setInventory(prev => [...prev, item]);

    }

    showShopMessage("✅ Mua thành công!");

};
  const [gameCompleted, setGameCompleted] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [dailyProgress, setDailyProgress] = useState<number>(0);
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const startBackgroundMusic = async () => {
  if (!bgmRef.current) return;

  try {
    await bgmRef.current.play();

    localStorage.setItem(
      "musicUnlocked",
      "true"
    );
  } catch (err) {
    console.error(err);
  }
};

  // State lưu kết quả chọn Đúng/Sai cho 4 ý của Chặng 2. Ví dụ: { a: "Đúng", b: "Sai" }
const [tfAnswers, setTfAnswers] = useState<Record<string, "Đúng" | "Sai">>({});

// State lưu chữ người dùng nhập vào ô văn bản ở Chặng 3
const [shortAnswer, setShortAnswer] = useState<string>("");

// State kiểm soát việc hiển thị/ẩn bảng giải thích chi tiết ở Chặng 3
const [showExplanation, setShowExplanation] = useState<boolean>(false);


  const [myRank, setMyRank] = useState<number>(0);
  
  // Đã sửa Type cho biến Auth
  const [showTerms, setShowTerms] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [loadingAuth, setLoadingAuth] = useState<boolean>(true);
  
  const [musicOn, setMusicOn] = useState(true);
  const [selectedSubMap, setSelectedSubMap] = useState<number | null>(null);
  const [currentSubNode, setCurrentSubNode] = useState<number | null>(null);
  const [userEmail, setUserEmail] =
  useState("");
  const [subNodeProgress, setSubNodeProgress]
= useState<Record<number, number>>({
  1: 1,
  27: 1,
  62: 1
});
  const [dataLoaded, setDataLoaded] = useState(false);

  // Thêm State này vào cùng với các State khác trong page.tsx
const [leaderboard, setLeaderboard] = useState<any[]>([]);

const [nickname, setNickname] = useState("");
const [nicknameInput, setNicknameInput] = useState("");
const [nicknameMsg, setNicknameMsg] = useState("");
const [savingNickname, setSavingNickname] = useState(false);

const [currentUserId, setCurrentUserId] =
  useState<string | null>(null);
  const theme =
    selectedWorld
        ? worldThemes[selectedWorld]
        : worldThemes[1];
  
  // ==========================================
  // 2. BIẾN TÍNH TOÁN (Derived Variables)
  // ==========================================
  
  const level = Math.floor(xp / 50) + 1;
  
  
  let rank = "🥉 Đồng";
  if (level >= 5) rank = "🥈 Bạc";
  if (level >= 10) rank = "🥇 Vàng";
  if (level >= 20) rank = "💎 Kim Cương";
  if (level >= 30) rank = "👑 Huyền Thoại";

  

  


  async function syncData(userId: string) {

  

  try {

    

    const { data, error } = await supabase
  .from("profiles")
  .select("*")
  .eq("id", userId)
  .maybeSingle();

    

    

    

    if (error) {
      console.error(error);
      return;
    }

    if (!data) return;

    setXp(data.xp || 0);
    setCoins(data.coins || 0);
    setNickname(data.nickname || "");
    setNicknameInput(data.nickname || "");

    setUnlockedWorlds(
      data.unlocked_worlds || [1,27,62]
    );

    setSubNodeProgress(
      data.sub_node_progress || {
        1:1,
        27:1,
        62:1
      }
    );

    setStreak(data.streak || 1);

    setFormulaShards(
      data.formula_shards || 0
    );

    setAvatar(data.avatar || "default");
    setWeapon(data.weapon || "🪵");
    setPet(data.pet || "🥚");
    setHearts(data.hearts || 3);
    setShield(data.shield || 0);

setScroll(data.scroll || 0);

setBook(data.book || 0);

setMagicStone(data.magic_stone || 0);

setPotion(data.potion || 0);
setIsPremium(data.is_premium || false);

setDailyExplanationUsed(
    data.daily_explanation_used || 0
);
const today =
new Date().toISOString().split("T")[0];

if (
    data.last_explanation_date !== today
){

    await supabase
        .from("profiles")
        .update({

            daily_explanation_used: 0,

            last_explanation_date: today

        })
        .eq("id", userId);

    setDailyExplanationUsed(0);

    setRemainingExplanations(10);

}
else{

    const used =
        data.daily_explanation_used || 0;

    setDailyExplanationUsed(used);

    setRemainingExplanations(
        Math.max(0, 10 - used)
    );

}
setPremiumUntil(data.premium_until || null);

    initializedRef.current = true;

  } catch(err) {

    console.error(err);

  } finally {

    setDataLoaded(true);

  }
}

async function solveByAI(question: any) {

  setShowAI(true);

  setAiLoading(true);

  setAiAnswer("");

  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    setAiLoading(false);
    setAiAnswer("Bạn cần đăng nhập để sử dụng AI.");
    return;
  }

  const res = await fetch("/api/ai-solve", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${session.access_token}`,
  },
  body: JSON.stringify({
    type: question.type,
    question: question.question,
    options: question.options ?? [],
    subQuestions: question.subQuestions ?? []
})
});

const data = await res.json();



setAiLoading(false);

if (data.success) {
  setAiAnswer(data.answer);
} else {
  setAiAnswer(data.error || "Không thể gọi AI.");
}

}

function handleAskAI() {

    if (!question) return;

    solveByAI(question);

}

async function createProfileIfNeeded(user:any){

  
    

    const { data: profile } = await supabase
  .from("profiles")
  .select("*")
  .eq("id", user.id)
  .maybeSingle();




    if(profile?.terms_accepted){

    setShowTerms(false);

    setIsLoggedIn(true);

}else{

    setShowTerms(true);

}

    if(profile){

        if(!profile.terms_accepted){

            setShowTerms(true);

        }

        return;

    }

    

const {
  data: { session: insertSession },
} = await supabase.auth.getSession();




    const { data, error } = await supabase
  .from("profiles")
  .insert({
    id: user.id,
    display_name: user.user_metadata?.full_name ?? user.email,
    avatar_url: user.user_metadata?.avatar_url ?? "",
    xp: 0,
    coins: 0,
    hearts: 3,
    shield: 0,
scroll: 0,
book: 0,
magic_stone: 0,
potion: 0,
    is_premium: false,
    premium_until: null,
    streak: 1,
    best_streak: 1,
    formula_shards: 0,
    unlocked_worlds: [1,27,62],
    sub_node_progress: {
      1:1,
      27:1,
      62:1
    },
    terms_accepted: false
  })
  .select();



    

    setShowTerms(true);

    

}

  // XP/Coin chỉ được thay đổi bởi API/RPC phía server; không ghi trực tiếp từ client.

// Loại rương nhận được khi hoàn thành world (chỉnh ở đây nếu muốn world cao nhận rương xịn hơn)
function chestTypeForWorld(worldId: number): "bronze" | "silver" | "gold" {
  // Ví dụ: if (worldId >= 7) return "gold"; if (worldId >= 4) return "silver";
  return "bronze";
}

// Trả về true nếu thật sự tạo được rương mới.
// Với rương theo world (có worldId), DB chỉ cho phép 1 rương / người / world.
async function createChest(type: string, worldId?: number): Promise<boolean> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return false;

  const { error } = await supabase.from("chests").insert({
    user_id: user.id,
    type,
    opened: false,
    ...(worldId ? { world_id: worldId } : {}),
  });

  if (error) {
    // 23505 = world này đã tặng rương rồi → không tặng lần 2
    if (error.code !== "23505") console.error("CREATE CHEST ERROR", error);
    return false;
  }
  return true;
}

async function loadChests() {

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;

  if (!user) return;

  const { data } = await supabase
    .from("chests")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", {
      ascending: false,
    });

  setChests(data || []);
}
async function activatePremium() {
  // Client không còn quyền tự ghi is_premium: Premium do admin/server cấp.
  setShowPremiumModal(false);
  alert(
    "Premium hiện được admin kích hoạt thủ công. Vui lòng liên hệ admin để được hỗ trợ."
  );
}

async function consumeExplanation() {

    const today =
        new Date().toISOString().split("T")[0];

    const { data } = await supabase
        .from("profiles")
        .select("last_explanation_date")
        .eq("id", currentUserId)
        .single();

    let usedToday = dailyExplanationUsed;

    if (data?.last_explanation_date !== today) {

        usedToday = 0;

        setDailyExplanationUsed(0);
        setRemainingExplanations(10);

        await supabase
            .from("profiles")
            .update({
                daily_explanation_used: 0,
                last_explanation_date: today
            })
            .eq("id", currentUserId);

    }

    if (isPremium) {
        setShowPremiumModal(false);
        return true;
    }

    if (usedToday >= 10) {
        setShowPremiumModal(true);
        return false;
    }

    const newUsed = usedToday + 1;

    setDailyExplanationUsed(newUsed);
    setRemainingExplanations(10 - newUsed);

    await supabase
        .from("profiles")
        .update({
            daily_explanation_used: newUsed,
            last_explanation_date: today
        })
        .eq("id", currentUserId);

    return true;
}

async function saveProgress() {

  





  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  

  if (!user) return;

  await supabase
  .from("profiles")
  .update({
    avatar,
    weapon,
    pet,
    hearts,
    shield,
scroll,
book,
magic_stone: magicStone,
potion,
    daily_explanation_used:
dailyExplanationUsed,
  })
  
  .eq("id", user.id);
}



async function loadAchievements() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;

  if (!user) return;

  const { data, error } = await supabase
    .from('player_achievements')
    .select('achievement_code')
    .eq('user_id', user.id);

  if (error) {
    console.error('loadAchievements error:', error);
    return;
  }

  setUnlockedAchievements(data?.map((a) => a.achievement_code) || []);
}

const openingChestRef = useRef(false);

async function openChest(chest: any) {
  // Chống bấm nhiều lần / mở lại rương đã mở
  if (!chest || chest.opened || openingChestRef.current) return;
  openingChestRef.current = true;

  try {
    const reward = rollChestReward(chest.type);

    // Đánh dấu đã mở trên server trước; chỉ thành công nếu rương vẫn chưa mở
    const { data: updated, error } = await supabase
      .from("chests")
      .update({ opened: true, reward })
      .eq("id", chest.id)
      .eq("opened", false)
      .select();

    if (error || !updated || updated.length === 0) {
      console.error("OPEN CHEST ERROR", error);
      alert("Không mở được rương này (có thể đã mở rồi). Hãy thử lại sau.");
      await loadChests();
      return;
    }

    if (reward === "shield") setShield(prev => prev + 1);
    if (reward === "scroll") setScroll(prev => prev + 1);
    if (reward === "book") setBook(prev => prev + 1);
    if (reward === "magicStone") setMagicStone(prev => prev + 1);
    if (reward === "potion") setPotion(prev => prev + 1);

    const info = REWARD_INFO[reward];
    alert(`🎉 Bạn nhận được: ${info.emoji} ${info.name}`);

    await loadChests();
  } finally {
    openingChestRef.current = false;
  }
}

// ---- Thưởng mini game: mỗi ngày 1 lần ----
function miniGameRewardKey() {
  return `mq_minigame_${currentUserId ?? "guest"}`;
}

function todayKey() {
  return new Date().toISOString().split("T")[0];
}

function isMiniGameRewardAvailable() {
  try {
    return localStorage.getItem(miniGameRewardKey()) !== todayKey();
  } catch {
    return false;
  }
}

async function claimMiniGameReward(_reward: { xp: number; coins: number }): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) return false;

  try {
    const response = await fetch("/api/minigame-reward", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}`,
      },
    });
    const result = await response.json();

    if (!response.ok || !result.success || !result.claimed) {
      return false;
    }

    setXp(Number(result.xp));
    setCoins(Number(result.coins));
    // Chỉ đồng bộ giao diện; dữ liệu chống nhận thưởng nằm trong database.
    try {
      localStorage.setItem(miniGameRewardKey(), todayKey());
    } catch {}
    return true;
  } catch (error) {
    console.error("MINIGAME REWARD ERROR", error);
    return false;
  }
}

async function checkAchievements(
  currentXP: number,
  currentWorld: number
) {
  for (const achievement of achievements) {

    // Achievement theo XP
    if (
      achievement.xpRequired &&
      currentXP >= achievement.xpRequired
    ) {
      await unlockAchievement(
        achievement.id
      );
    }

    // Achievement theo World
    if (
      achievement.condition &&
      achievement.condition(currentWorld)
    ) {
      await unlockAchievement(
        achievement.id
      );
    }
  }
}

const questions = (() => {

    if (
        !worldData ||
        currentSubNode === null
    ) {

        return [];

    }

    if (currentSubNode === 1)
        return worldData.stage1 || [];

    if (currentSubNode === 2)
        return worldData.stage2 || [];

    if (currentSubNode === 3)
        return worldData.stage3 || [];

    return [];

})();



  const question = (current < questions.length ? questions[current] : null) as any;

  // Sang câu mới (hoặc vào/thoát World) thì mở khóa chấm đáp án
  useEffect(() => {
    answerLockRef.current = false;
  }, [question?.id, selectedWorld, currentSubNode]);

  





  // ==========================================
  // 3. TẤT CẢ USE EFFECT (Không được đặt dưới if return)
  // ==========================================


  useEffect(() => {

    if (selectedWorld === null) {
        setWorldData(null);
        return;
    }

    const world = selectedWorld;

    async function load() {
        try {

            const data = await loadWorld(world);

            setWorldData(data);

        } catch (err) {
            console.error(err);
        }
    }

    load();

}, [selectedWorld]);





useEffect(() => {
  if (!currentUserId) return;

  const saved = localStorage.getItem(
    `game_state_${currentUserId}`
  );

  if (!saved) return;

  try {
    const state = JSON.parse(saved);

    setSelectedWorld(
      state.selectedWorld
    );

    setSelectedSubMap(
      state.selectedSubMap
    );

    setCurrentSubNode(
      state.currentSubNode
    );

    setCurrent(
      state.current || 0
    );

  } catch (err) {
    console.error(err);
  }

}, [currentUserId]);
const prevLevel = useRef(level);

useEffect(() => {
  if (currentUserId) {
    loadAchievements();
  }
}, [currentUserId]);

useEffect(() => {
  if (level > prevLevel.current) {

    setMascotState("celebrate");

    setMascotMessage(
      `🎉 Level ${level}!`
    );

    setTimeout(() => {
      setMascotState("idle");
      setMascotMessage("");
    }, 3000);
  }

  prevLevel.current = level;

}, [level]);


  

useEffect(() => {
  if (selectedWorld !== null) return;

  const unlocked =
    localStorage.getItem(
      "musicUnlocked"
    );

  if (
    unlocked === "true" &&
    musicOn
  ) {
    bgmRef.current?.play()
      .catch(() => {});
  }
}, [
  selectedWorld,
  musicOn
]);

useEffect(() => {
  if (!bgmRef.current) return;

  if (musicOn) {
    bgmRef.current.play().catch(console.error);
  } else {
    bgmRef.current.pause();
  }
}, [musicOn]);

useEffect(() => {
  if (started && bgmRef.current) {
    bgmRef.current.play().catch(console.error);
  }
}, [started]);




useEffect(() => {
  bgmRef.current = new Audio("/sounds/bgm.mp3");
  bgmRef.current.preload = "none";
  bgmRef.current.loop = true;
  bgmRef.current.volume = 0.2;
}, []);

useEffect(() => {
  if (
    isLoggedIn &&
    selectedWorld === null &&
    bgmRef.current
  ) {
    bgmRef.current.play().catch(console.error);
  }
}, [isLoggedIn, selectedWorld]);


useEffect(() => {
  if (!bgmRef.current) return;

  if (selectedWorld === null) {
    bgmRef.current.currentTime = 0;
    bgmRef.current.play().catch(() => {});
  } else {
    bgmRef.current.pause();
  }
}, [selectedWorld]);

  useEffect(() => {

  if (!currentUserId) return;

  syncData(currentUserId);

}, [currentUserId]);

  useEffect(() => {
  const checkUser = async () => {

    

  const {
  data: { session },
} = await supabase.auth.getSession();






const user = session?.user;



  




  
  

  if (user) {
    await createProfileIfNeeded(user);

    
    const { data: profile } =
await supabase
.from("profiles")
.select("terms_accepted")
.eq("id",user.id)
.single();


    setUserEmail(user.email || "");
    setCurrentUserId(user.id);
      
      setCurrentUserId(user.id);
      
      void updateStreak(user.id);

      setUserName(
        user.user_metadata?.full_name ||
        user.email ||
        "Người chơi"
      );

     



  

  




let finalProfile = profile;



if (!finalProfile) {

    

} else {

    

    if (finalProfile.terms_accepted) {

        setShowTerms(false);
        setIsLoggedIn(true);

    } else {

        setShowTerms(true);

    }
}



     
      setDataLoaded(true);
    }
     


    setLoadingAuth(false);
  };

  checkUser();

  

  const {
  data: { subscription },
} = 
supabase.auth.onAuthStateChange(async (event, session) => {

    

    if (session?.user) {

        

        

        if (event !== "INITIAL_SESSION") createProfileIfNeeded(session.user);

        

        setCurrentUserId(session.user.id);

        setUserEmail(session.user.email ?? "");

        setIsLoggedIn(true);
    }

    if(event==="SIGNED_OUT"){

        setCurrentUserId(null);

        setIsLoggedIn(false);

    }

});
  

  return () => subscription.unsubscribe();
}, []);

async function fetchLeaderboard() {
  // Đọc từ view "leaderboard" (chỉ gồm id, tên hiển thị, xp) để không phụ thuộc RLS của bảng profiles
  const { data, error } = await supabase
    .from("leaderboard")
    .select("id, display_name, avatar_url, xp")
    .order("xp", { ascending: false })
    .limit(10);

  if (error) {
    console.error("LEADERBOARD ERROR", error);
    return;
  }
  setLeaderboard(data || []);

  // Hạng của mình = số người có XP cao hơn + 1
  if (currentUserId) {
    const { count } = await supabase
      .from("leaderboard")
      .select("id", { count: "exact", head: true })
      .gt("xp", xp);
    setMyRank((count ?? 0) + 1);
  }
}

async function saveNickname() {
  if (!currentUserId || savingNickname) return;

  const value = nicknameInput.trim().replace(/\s+/g, " ");
  if (value.length < 2 || value.length > 20) {
    setNicknameMsg("Biệt danh phải từ 2 đến 20 ký tự.");
    return;
  }
  if (value.includes("@")) {
    setNicknameMsg("Biệt danh không được chứa ký tự @.");
    return;
  }

  setSavingNickname(true);
  setNicknameMsg("");

  const { error } = await supabase
    .from("profiles")
    .update({ nickname: value })
    .eq("id", currentUserId);

  setSavingNickname(false);

  if (error) {
    if (error.code === "23505") {
      setNicknameMsg("Biệt danh này đã có người dùng, hãy chọn tên khác.");
    } else {
      console.error("NICKNAME ERROR", error);
      setNicknameMsg("Không lưu được biệt danh, hãy thử lại sau.");
    }
    return;
  }

  setNickname(value);
  setNicknameInput(value);
  setNicknameMsg("Đã lưu biệt danh ✅");
  fetchLeaderboard();
}

async function updateStreak(userId: string) {

  const { data: profile } = await supabase
    .from("profiles")
    .select(
  "streak,last_played,best_streak,formula_shards"
)
    .eq("id", userId)
    .single();

    

  if (!profile) return;

  const today = new Date();
  const todayStr =
    today.toISOString().split("T")[0];

  let newStreak =
    profile.streak || 0;

  if (!profile.last_played) {

  newStreak = 1;

  await supabase
    .from("profiles")
    .update({
      formula_shards:
        (profile.formula_shards || 0) + 1
    })
    .eq("id", userId);

  setFormulaShards(
    (profile.formula_shards || 0) + 1
  );
} else {

    const lastDate =
      new Date(profile.last_played);

    const diffDays = Math.floor(
      (
        today.getTime() -
        lastDate.getTime()
      ) /
      (1000 * 60 * 60 * 24)
    );

    if (diffDays === 1) {

  newStreak++;

  await supabase
    .from("profiles")
    .update({
      formula_shards:
        (profile.formula_shards || 0) + 1
    })
    .eq("id", userId);

  setFormulaShards(
    (profile.formula_shards || 0) + 1
  );

}else if (diffDays > 1) {
      newStreak = 1;
    }
  }

  await supabase
    .from("profiles")
    .update({
      streak: newStreak,
      best_streak: Math.max(
        profile.best_streak || 0,
        newStreak
      ),
      last_played: todayStr,
    })
    .eq("id", userId);

  setStreak(newStreak);
}
  // Các useEffect đồng bộ LocalStorage
  useEffect(() => {
    if (!currentUserId) return;
    if (typeof window !== "undefined") {
      const savedProgress = 
      localStorage.getItem(
  `daily_task_progress_${currentUserId}`
)
      if (savedProgress) setDailyProgress(parseInt(savedProgress, 10));
      const today = new Date().toDateString();

     
     
      // Kiểm tra đã nhận thưởng Daily Quest hôm nay chưa
const rewardDate = 
localStorage.getItem(
  `dailyRewardDate_${currentUserId}`
)

if (rewardDate === today) {
  setDailyRewardClaimed(true);
} else {
  setDailyRewardClaimed(false);
}
      const lastLogin =
  localStorage.getItem(
    `lastLogin_${currentUserId}`
  );

if (!lastLogin) {

  localStorage.setItem(
    `lastLogin_${currentUserId}`,
    today
  );

}
else if (lastLogin !== today) {

  void requestGameEconomy({ action: "daily_login" });

  setDailyProgress(0);

  setDailyRewardClaimed(false);

  localStorage.removeItem(
    `dailyRewardDate_${currentUserId}`
  );

  localStorage.setItem(
    `lastLogin_${currentUserId}`,
    today
  );
}

      
      try {
  const data = localStorage.getItem(
    `inventory_${currentUserId}`
  );

  if (data && data !== "undefined") {
    setInventory(JSON.parse(data));
  }
} catch (err) {
  console.error(err);
}
      
    }
  }, [currentUserId]);

  

  // Lưu state vào LocalStorage khi thay đổi
  useEffect(() => {
  if (!currentUserId) return;

}, [currentUserId]);
  useEffect(() => { if (typeof window !== "undefined") localStorage.setItem("hearts", hearts.toString()); }, [hearts]);
  useEffect(() => {
  if (!currentUserId) return;

  localStorage.setItem(
    `inventory_${currentUserId}`,
    JSON.stringify(inventory)
  );
}, [inventory, currentUserId]);
  
  // Setup Boss khi tới stage 3

const firstLoad = useRef(true);

useEffect(() => {
  if (!currentUserId) return;

  localStorage.setItem(
    `daily_task_progress_${currentUserId}`,
    dailyProgress.toString()
  );
}, [dailyProgress, currentUserId]);

useEffect(() => {

  if (!initializedRef.current) return;
  // Gom nhiều thay đổi liên tiếp thành 1 lần ghi lên Supabase
  const t = setTimeout(() => {
    saveProgress();
  }, 1500);
  return () => clearTimeout(t);
}, [
  xp,
  coins,
  unlockedWorlds,
  avatar,
  weapon,
  pet,
  hearts,
potion,
scroll,
book,
magicStone,
potion,
  isPremium,
  premiumUntil,
  dailyExplanationUsed
]);

  // Setup Boss chung
  
  // ==========================================
  // 4. CÁC HÀM XỬ LÝ SỰ KIỆN (Functions)
  // ==========================================
  // Đăng nhập bằng tài khoản mạng xã hội. Gọi onLogin() không tham số = Google như trước.
  type SocialProvider = "google" | "facebook" | "azure"; // azure = Microsoft
  const onLogin = async (provider?: SocialProvider | unknown) => {
    // Phòng trường hợp component con truyền onLogin thẳng vào onClick (tham số đầu là sự kiện chuột)
    const p: SocialProvider =
      provider === "facebook" || provider === "azure" ? provider : "google";

    const { error } = await supabase.auth.signInWithOAuth({
      provider: p,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        // Microsoft bắt buộc xin quyền "email" thì Supabase mới nhận được địa chỉ email
        ...(p === "azure" ? { scopes: "email" } : {}),
      },
    });

    if (error) {
      console.error("OAUTH ERROR", error);
      alert("Không đăng nhập được, vui lòng thử lại.");
    }
  };

  const onLogout = async () => {
    await supabase.auth.signOut();
    setIsLoggedIn(false);
  };

  function showShopMessage(text: string) {
    setShopMessage(text);
    setTimeout(() => { setShopMessage(""); }, 2000);
  }

function useShield() {
  

    if (shield <= 0) return;

    if (itemUsedThisQuestion) {

    setMessage("⚠ Bạn đã dùng vật phẩm ở câu này!");

    return;

}

    if (shieldActive) return;

    setShield(prev => prev - 1);

    setShieldActive(true);
    setItemUsedThisQuestion(true);

    setMessage("🛡️ Khiên đã được kích hoạt!");

}

function usePotion() {

    if (potion <= 0) return;

    if (itemUsedThisQuestion) {

    setMessage("⚠ Đã dùng vật phẩm ở câu này!");

    return false;

}

    if (hearts >= MAX_HEARTS) {


        setMessage("❤️ Máu đã đầy!");

        return;
    }

    setPotion(prev => prev - 1);

    setHearts(MAX_HEARTS);

    setItemUsedThisQuestion(true);

    setMessage("🧪 Hồi đầy máu!");

}

function useScroll() {

    if (scroll <= 0) return false;

    if (itemUsedThisQuestion) {

    setMessage("⚠ Đã dùng vật phẩm ở câu này!");

    return false;

}

    if (!question?.options) return false;

    setScroll(prev => prev - 1);

    const wrongIndexes = question.options
        .map((_: any, index: number) => index)
        .filter((index: number) => question.options[index] !== question.answer);

    const shuffled = [...wrongIndexes].sort(() => Math.random() - 0.5);

    setHiddenOptions(shuffled.slice(0, 2));
    setItemUsedThisQuestion(true);

    setMessage("📜 Đã loại bỏ 2 đáp án sai!");

    return true;
}

function useBook() {

    if (book <= 0) return false;

    setBook(prev => prev - 1);

    setMessage("📖 Sách gợi ý đã được sử dụng!");

    return true;
}

function useMagicStone() {

    if (magicStone <= 0) return false;

    if (itemUsedThisQuestion) {

    setMessage("⚠ Đã dùng vật phẩm ở câu này!");

    return false;

}

    if (magicStoneActive) return false;

    setMagicStone(prev => prev - 1);

    setMagicStoneActive(true);

    setItemUsedThisQuestion(true);

    setMessage("💎 Đá phép đã kích hoạt!");

    return true;
}

  async function checkAnswer(value: number | string) {
  if (answerLockRef.current) return;   // đang chấm câu này rồi
  answerLockRef.current = true;

  const verified = selectedWorld && currentSubNode && question?.id
    ? await requestGameEconomy({ action: "answer", worldId: selectedWorld, stage: currentSubNode, questionId: question.id, answer: value }, { retry: true })
    : null;
  if (!verified) {
    // Lỗi mạng/máy chủ KHÔNG được tính là trả lời sai: không trừ tim, cho chọn lại.
    answerLockRef.current = false;
    setMessage(`⚠️ ${economyErrorRef.current || "Chưa chấm được đáp án. Hãy thử lại."}`);
    setTimeout(() => setMessage(""), 3000);
    return;
  }
  const isCorrect = !!verified.correct;

  if (isCorrect) {
    void trackEvent(
  "question_correct",
  selectedWorld || undefined
);
    
    playSound("/sounds/correct.mp3");

    setMascotState("happy");

setMascotMessage("🔥 Chính xác!");

setTimeout(() => {
  setMascotState("idle");
  setMascotMessage("");
}, 2000);

    setCorrectAnswers(prev => prev + 1);

    setDailyProgress(prev =>
      prev < 5 ? prev + 1 : prev
    );

    void checkAchievements(Number(verified?.xp ?? (xp + 10)), selectedWorld || 0);


    setMessage("✅ Chính xác!");

    setTimeout(() => {
      moveToNextQuestion();
    }, 800);

  } else {
    void trackEvent(
  "question_wrong",
  selectedWorld || undefined
);
    playSound("/sounds/wrong.mp3");

    setMascotState("sad");

    setMascotMessage(
      "💡 Đọc kỹ đề nhé!"
    );

  setTimeout(() => {
  setMascotState("idle");
  setMascotMessage("");
  }, 2000);

 if (shieldActive) {

    setShieldActive(false);

    setMessage("🛡️ Khiên đã bảo vệ bạn!");

}
else if (magicStoneActive) {

    setMagicStoneActive(false);

    setMessage("💎 Đá phép đã bảo vệ bạn!");

}
else {

    setHearts(prev => Math.max(0, prev - 1));

}
    setMessage("❌ Sai rồi!");

    setShowCorrectAnswer(true);

    setTimeout(() => {
      setShowCorrectAnswer(false);
      moveToNextQuestion();
    }, 5000);
  }
}



function getNextUnlockWorld(
  worldId: number
) {
  if (
    worldId >= 1 &&
    worldId < 26
  ) {
    return worldId + 1;
  }

  if (
    worldId >= 27 &&
    worldId < 61
  ) {
    return worldId + 1;
  }

  if (
    worldId >= 62 &&
    worldId < 79
  ) {
    return worldId + 1;
  }

  return null;
}

async function moveToNextQuestion() {

  setMessage("");

  setHiddenOptions([]);

  setItemUsedThisQuestion(false);

setShieldActive(false);

setMagicStoneActive(false);

  const nextIndex = current + 1;

  if (nextIndex >= questions.length) {

    const currentMapId =
  selectedWorld!;

    const currentWorldProgress =
      subNodeProgress[currentMapId] || 1;

    if (
      currentSubNode === currentWorldProgress &&
      currentWorldProgress < 3
    ) {

      const updatedProgress = {
  ...subNodeProgress,
  [currentMapId]:
    currentWorldProgress + 1,
};

setSubNodeProgress(updatedProgress);


      setCurrentSubNode(null);
      setSelectedWorld(null);
      setCurrent(0);

    } else if (currentSubNode === 3) {
      const completion = await requestGameEconomy({ action: "world_complete", worldId: selectedWorld || 0 }, { retry: true });
      if (!completion) {
        setMascotMessage(`⚠️ ${economyErrorRef.current || "Chưa ghi nhận được hoàn thành World."} Hãy chơi lại Chặng 3 khi có mạng.`);
      }
      const rewardXP = completion?.awarded ? 50 : 0;
      const rewardCoins = completion?.awarded ? 20 : 0;
      const rewardShards = completion?.awarded ? 1 : 0;
      setVictoryReward({ xp: rewardXP, coins: rewardCoins, shards: rewardShards });

setMascotState("celebrate");

if (completion) {
  setMascotMessage(
    "🏆 Bạn đã hoàn thành World!"
  );
}

await trackEvent(
  "world_complete",
  selectedWorld || undefined
);

await checkAchievements(
  xp,
  selectedWorld || 0
);

setShowVictory(true);

setStoryMode("ending");

setStoryData(
    stories[`end_${selectedWorld}`] || []
);

setStoryIndex(0);



// Hoàn thành world lần đầu: chắc chắn nhận 1 rương (mỗi world 1 rương)
const chestType = chestTypeForWorld(selectedWorld || 0);
const gotWorldChest = await createChest(chestType, selectedWorld || undefined);

if (gotWorldChest) {
    setNewChest(chestType.charAt(0).toUpperCase() + chestType.slice(1));
} else if (Math.random() < 0.25) {
    // Chơi lại world đã hoàn thành: vẫn còn 25% cơ hội nhận thêm rương đồng như trước
    if (await createChest("bronze")) setNewChest("Bronze");
}


      



     const nextWorld =
  getNextUnlockWorld(
    currentMapId
  );
      if (
  completion && nextWorld &&
  !unlockedWorlds.includes(nextWorld)
) {

        setUnlockedWorlds(prev => [
          ...new Set([
            ...prev,
            nextWorld,
          ]),
        ]);

        const updatedWorlds = [
  ...new Set([
    ...unlockedWorlds,
    nextWorld,
  ]),
];

setUnlockedWorlds(updatedWorlds);



        setNewWorldUnlocked(nextWorld);
        playSound("/sounds/unlock.mp3");
      }

      setSelectedWorld(null);
      setCurrentSubNode(null);
      setCurrent(0);

    } else {

      setCurrentSubNode(null);
      setSelectedWorld(null);
      setCurrent(0);
    }

  } else {

    setCurrent(nextIndex);
  }
}
    



  
  // HÀM XỬ LÝ NỘP BÀI CHẶNG 2: ĐÚNG / SAI
  const checkTrueFalseAnswer = async () => {
  if (!question?.subQuestions) return;
  if (answerLockRef.current) return;
  answerLockRef.current = true;

  let correctCount = 0;

  question.subQuestions.forEach((sub: any) => {
    if (
      tfAnswers[sub.label] ===
      sub.correctAnswer
    ) {
      correctCount++;
    }
  });

  // Server ghi nhận lần làm bài và tự xác minh toàn bộ ý đúng trước khi trao thưởng.
  const verified = selectedWorld && question?.id
    ? await requestGameEconomy({ action: "answer", worldId: selectedWorld, stage: 2, questionId: question.id, answers: tfAnswers }, { retry: true })
    : null;
  if (!verified) {
    answerLockRef.current = false;
    setMessage(`⚠️ ${economyErrorRef.current || "Chưa chấm được đáp án. Hãy thử lại."}`);
    setTimeout(() => setMessage(""), 3000);
    return;
  }
  if (!verified.correct) correctCount = 0;
  if (correctCount === question.subQuestions.length && verified.correct) {
    setCorrectAnswers(prev => prev + 1);

    setMessage("✅ Chính xác!");

    setTimeout(() => {
      setMessage("");
      setTfAnswers({});

      const nextIndex = current + 1;

      if (nextIndex >= questions.length) {
        moveToNextQuestion();
      } else {
        setCurrent(nextIndex);
      }
    }, 1000);

  } else {

   if (shieldActive) {

    setShieldActive(false);

    setMessage("🛡️ Khiên bảo vệ bạn!");

} else {

    setHearts(prev => Math.max(0, prev - 1));

}
    setMessage(
      `❌ Sai (${correctCount}/${question.subQuestions.length})`
    );

    setShowTFAnswer(true);
  }
};

    

  // HÀM XỬ LÝ NỘP BÀI CHẶNG 3: TỰ LUẬN NGẮN
  const checkShortAnswer = async () => {
    if (answerLockRef.current) return;
    answerLockRef.current = true;
    const userAns = shortAnswer.trim().toLowerCase();
    const verified = selectedWorld && question?.id
      ? await requestGameEconomy({ action: "answer", worldId: selectedWorld, stage: 3, questionId: question.id, answer: userAns }, { retry: true })
      : null;
    if (!verified) {
      answerLockRef.current = false;
      setMessage(`⚠️ ${economyErrorRef.current || "Chưa chấm được đáp án. Hãy thử lại."}`);
      setTimeout(() => setMessage(""), 3000);
      return;
    }

    if (verified.correct) {
      setCorrectAnswers((prev) => prev + 1);
      setMessage("✅ Chính xác! +2 điểm.");
    } else {
   if (shieldActive) {

    setShieldActive(false);

    setMessage("🛡️ Khiên đã bảo vệ bạn!");

} else {

    setHearts(prev => Math.max(0, prev - 1));

}
      setMessage("❌ Chưa chính xác!");
    }
    const canShow =
await consumeExplanation();

if(canShow){

    setShowExplanation(true);

}
  };

  const handleNextShortQuestion = async () => {
  setShowExplanation(false);
  setShortAnswer("");
  setMessage("");

  const nextIndex = current + 1;

  if (nextIndex >= questions.length) {
    await moveToNextQuestion();
  } else {
    setCurrent(nextIndex);
  }
};

 // ==========================================
  // 5. GIAO DIỆN (Điều kiện hiển thị render)
  // ==========================================

  

  
  if (
  loadingAuth ||
  (isLoggedIn && !dataLoaded)
) {
  return <LoadingScreen />;
}

  // ==========================
  // ĐIỀU KHOẢN VÀ DỊCH VỤ 
  // ==========================

  

  // ĐÃ CẬP NHẬT ĐIỀU KIỆN: Nếu chưa bấm Start và CHƯA đăng nhập thì mới giữ chân ở StartScreen





if (showTerms) {
  return (
    <TermsModal
      onAccept={async () => {

        if (!currentUserId) return;

        const { error } = await supabase
.from("profiles")
.update({
    terms_accepted: true,
})
.eq("id", currentUserId);



const { data } = await supabase
.from("profiles")
.select("terms_accepted")
.eq("id", currentUserId)
.single();



setShowTerms(false);
setIsLoggedIn(true);
      }}
    />
  );
}



  if (!started && !isLoggedIn) {
  return (
    <>
      <StartScreen
        onStart={() =>
          setShowAuthModal(true)
        }
        onLogin={onLogin}
        currentUserId={currentUserId}
        isLoggedIn={isLoggedIn}
        onLogout={onLogout}
      />

      
    </>
  );
}

if (showChestInventory) {
  return (
    <ChestInventory
      items={chests.filter((c: any) => c.opened && c.reward).map((c: any) => c.reward)}
      onClose={() => setShowChestInventory(false)}
    />
  );
}

if (showChestRoom) {

  return (

    <ChestRoom
      chests={chests}
     onOpen={openChest}
      onClose={() => setShowChestRoom(false)}
    />

  );

}

if (showStory) {

    return (

        <StoryModal

            story={storyData[storyIndex]}

            onNext={() => {

                // còn đoạn truyện tiếp theo
                if (storyIndex < storyData.length - 1) {

                    setStoryIndex(prev => prev + 1);

                    return;

                }

                // đóng Story
                setShowStory(false);

                // Story mở đầu
                if (storyMode === "intro") {
                  setShowStory(false);

                    return;

                }

                // Story kết thúc
                setSelectedWorld(null);

                setSelectedSubMap(null);

                setCurrentSubNode(null);

                setCurrent(0);

            }}

        />

    );

}
  

  if (showInventory) {
  return (
    <Inventory
      inventory={inventory}
      consumables={{ shield, scroll, book, magicStone, potion }}
      weapon={weapon}
      pet={pet}
      avatar={avatar}
      onClose={() => setShowInventory(false)}
    />
  );
}

  if (showAchievements) {
    return (
      <main className="min-h-screen flex items-center justify-center p-2 sm:p-4">
        <div
className="
relative

w-[980px]
max-w-[95vw]

max-h-[92dvh]
overflow-y-auto

rounded-[32px]

bg-[#081223]

border
border-cyan-400/20

shadow-[0_0_60px_rgba(0,180,255,.15)]

p-4
sm:p-8
"
>
          <TopBar hearts={hearts} coins={coins} xp={xp} level={level} />
          <AchievementList achievements={achievements} xp={xp} />
          <button
onClick={() => setShowAchievements(false)}
className="
mt-8
w-full
bg-red-500
hover:bg-red-600
text-white
font-bold
py-4
rounded-2xl
transition
"
>
Đóng
</button>
        </div>
      </main>
    );
  }

  if (showVictory) {
  return (
    <VictoryModal
    chest={newChest}
    reward={victoryReward}
   onClose={() => {

    setShowVictory(false);

    setNewChest(null);

    setShowStory(true);

}}
/>
  );
}

  if (gameCompleted) {
    return (
      <main
  className="relative min-h-screen overflow-hidden"
  style={{
    backgroundImage: `url(${theme.bg})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
  }}
>
  <div className="absolute inset-0 bg-black/45" />
        <h1 className="text-4xl sm:text-7xl font-bold text-center px-4">👑 CHÚC MỪNG</h1>
        <p className="text-2xl sm:text-4xl text-center px-4">Bạn đã hoàn thành</p>
        <p className="text-3xl sm:text-6xl font-bold text-center px-4">MATH QUEST THPT</p>
        <p className="text-2xl">🌟 79 World đã chinh phục</p>
        <p className="text-2xl">🏆 Danh hiệu:</p>
        <p className="text-2xl sm:text-4xl font-bold text-center px-4">Chúa Tể Toán Học 👑</p>
        <p className="text-xl">XP: {xp}</p>
        <p className="text-xl">Coin: {coins}</p>
        <button onClick={() => { setGameCompleted(false); setSelectedWorld(null); setSelectedSubMap(null); setCurrentSubNode(null); }} className="bg-white text-black px-8 py-4 rounded-xl font-bold text-xl">
          🌍 Về Map
        </button>
      </main>
    );
  }

  if (newWorldUnlocked) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-purple-700 via-blue-600 to-cyan-500 text-white">
        <div className="text-7xl sm:text-8xl animate-bounce">🔓</div>
        <h1 className="text-4xl sm:text-6xl font-bold mt-4 text-center px-4">World Mới!</h1>
        <p className="text-xl sm:text-3xl mt-4 text-center px-4">🌍 World {newWorldUnlocked} đã được mở khóa</p>
        <button
  onClick={() => {
    setNewWorldUnlocked(null);
    setSelectedSubMap(null);
   // setSelectedWorld(null);
   // setCurrentSubNode(null);
   // setCurrent(0);
  }}
  className="mt-8 bg-yellow-500 px-8 py-4 rounded-xl text-xl font-bold"
>
  Tiếp tục
</button>
      </main>
    );
  }

  

  if (selectedSubMap !== null && currentSubNode === null) {
    const currentWorldProgress = subNodeProgress[selectedSubMap] || 1;
    return (
      <main className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <SubMap 
          worldId={selectedSubMap}
          currentProgress={currentWorldProgress}
          onSelectNode={(nodeId) => {
            setCurrentSubNode(nodeId);
            setSelectedWorld(selectedSubMap);
            setCurrent(0);
          }}
          onBack={() => {
  setSelectedSubMap(null);
  setSelectedWorld(null);
  setCurrentSubNode(null);
  setCurrent(0);
}}
        />
      </main>
    );
  }

  if (showLeaderboard) {
    const medals = ["🥇", "🥈", "🥉"];
    return (
        <main className="min-h-screen flex items-center justify-center bg-black/60 p-3">
            <div className="
bg-slate-900
text-white
rounded-3xl
p-5
sm:p-8
w-[700px]
max-w-full
max-h-[92dvh]
overflow-y-auto
shadow-2xl
border
border-slate-700
">

                <h1 className="
text-4xl
font-bold
text-center
mb-8
text-yellow-400
">
  🏆 Bảng Xếp Hạng
</h1>

                {leaderboard.map((user, index) => (
  <div
    key={user.id}
    className="
    flex
    justify-between
    items-center
    py-4
    px-4
    rounded-xl
    mb-2
    bg-slate-800
    hover:bg-slate-700
    transition
    "
  >
    <div className="flex items-center gap-3">

      <div className="text-2xl">
        {index < 3
          ? medals[index]
          : `${index + 1}`}
      </div>

      <div>
        <div className="font-semibold">
          {user.display_name}
        </div>

        <div className="text-sm text-gray-400">
          Hạng {index + 1}
        </div>
      </div>

    </div>

    <div className="
      text-blue-400
      font-bold
      text-lg
    ">
      ⭐ {user.xp}
    </div>
  </div>
))}
                <div className="mt-6 bg-slate-800 rounded-xl p-4">
                    <p className="font-semibold mb-2">
                        {nickname ? "Biệt danh của bạn" : "Đặt biệt danh để hiện trên bảng xếp hạng"}
                    </p>

                    <div className="flex gap-2">
                        <input
                            value={nicknameInput}
                            onChange={(e) => setNicknameInput(e.target.value)}
                            maxLength={20}
                            placeholder="VD: ToanThuMinh"
                            className="flex-1 rounded-lg bg-slate-700 px-3 py-2 text-white outline-none focus:ring-2 focus:ring-yellow-400"
                        />

                        <button
                            onClick={saveNickname}
                            disabled={savingNickname}
                            className="px-4 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black font-bold disabled:opacity-50 cursor-pointer"
                        >
                            Lưu
                        </button>
                    </div>

                    {nicknameMsg && (
                        <p className="text-sm mt-2 text-gray-300">{nicknameMsg}</p>
                    )}

                    <p className="text-xs text-gray-400 mt-2">
                        Không dùng tên thật hoặc thông tin cá nhân.
                    </p>
                </div>

                <div className="mt-6 text-center">
                    <p className="font-bold">
                        Hạng của bạn: {myRank}
                    </p>

                    <button
    onClick={() => setShowLeaderboard(false)}
    className="
        w-full
        mt-6
        bg-red-500
        hover:bg-red-600
        hover:scale-105
        hover:shadow-2xl
        hover:shadow-red-500/40
        active:scale-95
        transition-all
        duration-300
        text-white
        py-3
        rounded-xl
        font-bold
        cursor-pointer
    "
>
    ❌ Đóng
</button>
                </div>

            </div>
        </main>
    );
}

  if (selectedWorld === null) {
    return (
    <>
        <PremiumModal
            open={showPremiumModal}
            isPremium={isPremium}
            onClose={() => setShowPremiumModal(false)}
            onActivate={activatePremium}
        />
      <button
  onClick={() => {
    if (!bgmRef.current) return;

    if (musicOn) {
      bgmRef.current.pause();
    } else {
      bgmRef.current.play();
    }

    setMusicOn(!musicOn);
  }}
  className="
    fixed
    top-4
    right-4
    z-50
    bg-black/70
    text-white
    px-4
    py-2
    rounded-xl
  "
>
  {musicOn ? "🔊" : "🔇"}
</button>
        {shopMessage && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-green-500 text-white px-6 py-3 rounded-xl font-bold shadow-xl animate-bounce z-[999]">
            {shopMessage}
          </div>
        )}

        {showShop && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center overflow-y-auto z-50">
            <Shop
              coins={coins}
              inventory={inventory}
             buyItem={buyItem}
              onClose={() => setShowShop(false)}
              onBuyPremium={() => {
    
    setShowPremiumModal(true);
}}
            />
          </div>
        )}

        
        <main className="w-full min-h-screen">
          <WorldSelect
          key={avatar}
          avatar={avatar}
            worlds={getWorlds(unlockedWorlds)}
           onSelect={(worldId) => {

            setStoryMode("intro");

    setSelectedSubMap(worldId);

    setStoryData(
        stories[String(worldId)] || []
    );

    setStoryIndex(0);

    setShowStory(true);

}}
            level={level}
             dailyProgress={dailyProgress}

    dailyRewardClaimed={dailyRewardClaimed}

    currentUserId={currentUserId}

    xp={xp}

    claimDailyReward={async () => {
      const result = await requestGameEconomy({ action: "daily_quest" });
      if (!result && economyErrorRef.current) setMessage(`⚠️ ${economyErrorRef.current}`);
      return result ? { awarded: !!result.awarded } : null;
    }}

    setDailyRewardClaimed={setDailyRewardClaimed}

    setMessage={setMessage}
            formulaShards={formulaShards}
            onChestInventory={() =>
    setShowChestInventory(true)
}
            rank={rank}
            onChest={() => {

    loadChests();

    setShowChestRoom(true);

}}
            streak={streak}
            coins={coins}
            email={userEmail}
            userName={userName}
            onLogout={onLogout}
            onShop={() => setShowShop(true)}
            onInventory={() => setShowInventory(true)}
            onAchievements={() => setShowAchievements(true)}
            onOpenMiniGame={() => setShowMiniGame(true)}
            onLeaderboard={() => {
    fetchLeaderboard();
    setShowLeaderboard(true);
}}
            
              
            
          />
          <button
            onClick={() => setShowAccount(true)}
            className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 bg-slate-800/90 hover:bg-slate-700 text-white text-sm font-semibold px-4 py-2 rounded-full border border-white/20 shadow-lg cursor-pointer"
          >
            ⚙️ Tài khoản
          </button>

          {showAccount && <AccountModal onClose={() => setShowAccount(false)} />}

          {showMiniGame && (
    <MiniGame
        onClose={() => setShowMiniGame(false)}
        rewardAvailable={isMiniGameRewardAvailable()}
        onReward={claimMiniGameReward}
    />
)}
        </main>
      </>
    );
  }

  if (hearts <= 0) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-4xl sm:text-5xl font-bold">💀 Game Over</h1>
        <p>⭐ Điểm : {xp}</p>
        <p>🪙 Coin: {coins}</p>
        <button onClick={() => { setCurrent(0); setHearts(3); setSelectedWorld(null); setSelectedSubMap(null); setCurrentSubNode(null); }} className="bg-red-500 text-white px-6 py-3 rounded-xl">
          Chơi lại
        </button>
      </main>
    );
  }




 return (
<>

 

<BattleScreen
selectedWorld={selectedWorld}

shield={shield}
scroll={scroll}
book={book}
magicStone={magicStone}
potion={potion}
useShield={useShield}
useScroll={useScroll}
useBook={useBook}
useMagicStone={useMagicStone}
usePotion={usePotion}
setShield={setShield}
setScroll={setScroll}
setBook={setBook}
setMagicStone={setMagicStone}
setPotion={setPotion}

currentSubNode={currentSubNode}

setSelectedSubMap={setSelectedSubMap}

setCurrentSubNode={setCurrentSubNode}
hearts={hearts}
setHearts={setHearts}
    coins={coins}
    xp={xp}

    message={message}

    mascotState={mascotState}
mascotMessage={mascotMessage}

showCorrectAnswer={showCorrectAnswer} 

    dailyProgress={dailyProgress}

dailyRewardClaimed={dailyRewardClaimed}

currentUserId={currentUserId}
showExplanation={showExplanation}

setShowExplanation={setShowExplanation}
setDailyRewardClaimed={setDailyRewardClaimed}

setMessage={setMessage}

    musicOn={musicOn}
    setMusicOn={setMusicOn}

    question={question}
    questions={questions}
    current={current}
showAI={showAI}
setShowAI={setShowAI}
aiLoading={aiLoading}
aiAnswer={aiAnswer}
handleAskAI={handleAskAI}
    tfAnswers={tfAnswers}
    setTfAnswers={setTfAnswers}
    pet={pet}

options={question?.options ?? []}

hiddenOptions={hiddenOptions}

onAnswer={checkAnswer}
    checkTrueFalseAnswer={checkTrueFalseAnswer}

    showTFAnswer={showTFAnswer}
    setShowTFAnswer={setShowTFAnswer}

    setCurrent={setCurrent}

    moveToNextQuestion={moveToNextQuestion}

  

shortAnswer={shortAnswer}

setShortAnswer={setShortAnswer}


checkShortAnswer={checkShortAnswer}

handleNextShortQuestion={handleNextShortQuestion}

/>

<AISolution
    open={showAI}
    loading={aiLoading}
    answer={aiAnswer}
    onClose={() => setShowAI(false)}
/>

</>

);
}