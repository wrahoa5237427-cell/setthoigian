// ============================================================
// FocusFlow — Extracted Pure Logic Module
// These functions are extracted from index.html for testability.
// ============================================================

// --- XP & Leveling ---

function getXpNeededForLevel(level) {
    if (level >= 100) return Infinity;
    return 150 + (level * 120) + Math.floor(Math.pow(level, 2.4) * 4.5);
}

function getRankDetails(level) {
    if (level >= 100) return { title: "Thần Thoại Vô Song", glowClass: "rank-glow-6", textColorClass: "text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 font-extrabold" };
    if (level >= 90) return { title: "Vĩ Nhân Học Thuật", glowClass: "rank-glow-5", textColorClass: "text-red-500 dark:text-red-400 font-extrabold" };
    if (level >= 75) return { title: "Hiền Triết Đại Lộ", glowClass: "rank-glow-4", textColorClass: "text-yellow-500 dark:text-yellow-400 font-extrabold" };
    if (level >= 50) return { title: "Cao Thủ Tập Trung", glowClass: "rank-glow-3", textColorClass: "text-purple-500 dark:text-purple-400 font-extrabold" };
    if (level >= 25) return { title: "Học Giả Uyên Bác", glowClass: "rank-glow-2", textColorClass: "text-blue-500 dark:text-blue-400 font-extrabold" };
    if (level >= 10) return { title: "Chuyên Cần Chiến Binh", glowClass: "rank-glow-1", textColorClass: "text-orange-500 dark:text-orange-400 font-extrabold" };
    return { title: "Tập Sự Kỷ Luật", glowClass: "rank-glow-0", textColorClass: "text-slate-500 dark:text-slate-400 font-bold" };
}

function computeAwardXP(stats, amount) {
    const result = { ...stats, xp: (stats.xp || 0) + amount };
    let xpNeeded = getXpNeededForLevel(result.level);
    let leveledUp = false;
    const previousLevel = result.level;

    while (result.xp >= xpNeeded && result.level < 100) {
        result.xp -= xpNeeded;
        result.level++;
        xpNeeded = getXpNeededForLevel(result.level);
        leveledUp = true;
    }

    return { stats: result, leveledUp, previousLevel, newLevel: result.level };
}

// --- Difficulty ---

function getDifficultyMultiplier(difficulty, petLevel, hasXpBuff, overloadDebuffActive) {
    let mult = 1.5;
    if (difficulty === 'easy') mult = 1.0;
    if (difficulty === 'hard') mult = 2.5;

    const petBonus = 1 + ((petLevel || 1) * 0.02);
    mult *= petBonus;

    if (hasXpBuff) mult *= 1.5;
    if (overloadDebuffActive) mult *= 0.5;

    return mult;
}

// --- Date Utilities ---

function parseLocalDate(dateStr) {
    if (!dateStr) return new Date();
    const parts = dateStr.split(/[-T:]/);
    if (parts.length >= 5) {
        return new Date(
            parseInt(parts[0], 10),
            parseInt(parts[1], 10) - 1,
            parseInt(parts[2], 10),
            parseInt(parts[3], 10),
            parseInt(parts[4], 10),
            parts[5] ? parseInt(parts[5], 10) : 0
        );
    }
    return new Date(dateStr);
}

function getTodayDateString() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function getPastDates(numDays) {
    const dates = [];
    for (let i = numDays - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        dates.push(`${yyyy}-${mm}-${dd}`);
    }
    return dates;
}

function formatDateStringVi(dateString) {
    const date = parseLocalDate(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('vi-VN', { weekday: 'short', month: 'short', day: 'numeric' });
}

// --- Heatmap Colors ---

function getHeatmapColor(minutes, isDark) {
    if (minutes <= 0) {
        return isDark ? 'rgb(10, 14, 26)' : 'rgb(241, 245, 249)';
    }

    const maxMinutesCapping = 480;
    const t = Math.min(minutes / maxMinutesCapping, 1);

    const hue = 142;
    if (isDark) {
        const saturation = 45 + Math.round(t * 55);
        const lightness = 12 + Math.round(t * 43);
        return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
    } else {
        const saturation = 35 + Math.round(t * 60);
        const lightness = 88 - Math.round(t * 58);
        return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
    }
}

// --- Quest System ---

const QUEST_POOL_BASE = [
    { text: "Tiểu đội tập trung", subtext: "Hoàn thành 2 Pomodoro", target: 2, reward: 150, type: 'gold', action: 'pomo' },
    { text: "Kỷ luật sắt", subtext: "Hoàn thành 4 Pomodoro", target: 4, reward: 300, type: 'gold', action: 'pomo' },
    { text: "Chiến binh bền bỉ", subtext: "Hoàn thành 6 Pomodoro", target: 6, reward: 500, type: 'xp', action: 'pomo' },
    { text: "Bậc thầy Focus", subtext: "Hoàn thành 8 Pomodoro", target: 8, reward: 1000, type: 'xp', action: 'pomo' },
    { text: "Học giả khởi đầu", subtext: "Tập trung 30 phút", target: 30, reward: 100, type: 'gold', action: 'minutes' },
    { text: "Sâu trong kiến thức", subtext: "Tập trung 60 phút", target: 60, reward: 250, type: 'gold', action: 'minutes' },
    { text: "Trạng thái Flow", subtext: "Tập trung 120 phút", target: 120, reward: 600, type: 'xp', action: 'minutes' },
    { text: "Nhà thông thái", subtext: "Tập trung 180 phút", target: 180, reward: 900, type: 'xp', action: 'minutes' },
    { text: "Thợ săn Boss", subtext: "Diệt 1 mục tiêu Hard", target: 1, reward: 400, type: 'gold', action: 'boss' },
    { text: "Chinh phục đỉnh cao", subtext: "Diệt 2 mục tiêu Hard", target: 2, reward: 800, type: 'xp', action: 'boss' },
    { text: "Dọn dẹp To-do", subtext: "Hoàn thành 3 nhiệm vụ", target: 3, reward: 150, type: 'gold', action: 'task' },
    { text: "Ngày năng suất", subtext: "Hoàn thành 5 nhiệm vụ", target: 5, reward: 350, type: 'xp', action: 'task' }
];

function buildFullQuestPool() {
    const pool = [...QUEST_POOL_BASE];
    for (let i = 1; i <= 20; i++) {
        pool.push({
            text: `Thử thách tập trung ${i}`,
            subtext: `Tích lũy ${15 * i} phút học tập`,
            target: 15 * i,
            reward: 20 * i,
            type: i % 2 === 0 ? 'gold' : 'xp',
            action: 'minutes'
        });
        pool.push({
            text: `Rèn luyện cấp độ ${i}`,
            subtext: `Hoàn thành ${Math.ceil(i / 3)} phiên Pomo`,
            target: Math.ceil(i / 3),
            reward: 40 * i,
            type: i % 2 === 0 ? 'xp' : 'gold',
            action: 'pomo'
        });
    }
    return pool;
}

function generateDailyQuests(count, todayStr, questPool) {
    const shuffled = [...questPool].sort(() => 0.5 - Math.random());
    return {
        lastUpdate: todayStr,
        quests: shuffled.slice(0, count).map(q => ({
            ...q,
            id: 'q_' + Math.random().toString(36).substr(2, 9),
            current: 0,
            done: false
        }))
    };
}

// --- Stats Factory ---

function getEmptyStats(todayStr) {
    return {
        completedSessions: 0,
        totalFocusMinutes: 0,
        lastResetDate: todayStr,
        xp: 0,
        level: 1,
        streak: 0,
        lastCompletedDateString: '',
        dailyActivity: {},
        modeDistribution: { pomodoro: 0, english60: 0, math120: 0, continuous: 0 },
        activeBuffs: { xp: false, gold: false },
        hourlyActivity: Array(24).fill(0),
        activeTaskId: null,
        events: [],
        pinnedEventId: null,
        gold: 100,
        consecutivePomos: 0,
        pet: {
            level: 1,
            hp: 100,
            name: "Trứng Đồng Hành",
            xp: 0
        },
        dailyQuests: {
            lastUpdate: todayStr,
            quests: [
                { id: 'pomo_4', text: 'Hoàn thành 4 Pomodoro', target: 4, current: 0, reward: 200, type: 'gold', done: false },
                { id: 'focus_120', text: 'Học tập 120 phút', target: 120, current: 0, reward: 500, type: 'xp', done: false }
            ]
        }
    };
}

// --- Pet System ---

function getPetDetails(petLevel) {
    const lvl = petLevel || 1;
    let petEmoji = "🥚";
    let petName = "Trứng Đồng Hành";

    if (lvl >= 50) { petEmoji = "🐉"; petName = "Thượng Cổ Hỏa Long"; }
    else if (lvl >= 25) { petEmoji = "🦅"; petName = "Đại Bàng Sắt"; }
    else if (lvl >= 12) { petEmoji = "🦉"; petName = "Cú Tuyết Trí Tuệ"; }
    else if (lvl >= 6) { petEmoji = "🐥"; petName = "Gà Chiến Chuyên Cần"; }
    else if (lvl >= 3) { petEmoji = "🐣"; petName = "Chim Non Chăm Chỉ"; }

    return { emoji: petEmoji, name: petName, bonusPercent: lvl * 2 };
}

function getPetHealthStatus(hp) {
    if (hp > 50) return 'healthy';
    if (hp > 20) return 'exhausted';
    return 'critical';
}

// --- Shop System ---

function buyShopItem(stats, itemType) {
    const result = { success: false, message: '', stats: { ...stats, pet: { ...stats.pet }, activeBuffs: { ...stats.activeBuffs } } };

    if (itemType === 'potion') {
        if (result.stats.gold < 50) {
            result.message = 'not_enough_gold';
            return result;
        }
        if (result.stats.pet.hp >= 100) {
            result.message = 'pet_full_hp';
            return result;
        }
        result.stats.gold -= 50;
        result.stats.pet.hp = Math.min((result.stats.pet.hp || 0) + 20, 100);
        result.success = true;
        result.message = 'potion_used';
    } else if (itemType === 'xp_boost') {
        if (result.stats.gold < 150) {
            result.message = 'not_enough_gold';
            return result;
        }
        if (result.stats.activeBuffs && result.stats.activeBuffs.xp) {
            result.message = 'already_active';
            return result;
        }
        result.stats.gold -= 150;
        result.stats.activeBuffs.xp = true;
        result.success = true;
        result.message = 'xp_boost_activated';
    } else if (itemType === 'gold_boost') {
        if (result.stats.gold < 120) {
            result.message = 'not_enough_gold';
            return result;
        }
        if (result.stats.activeBuffs && result.stats.activeBuffs.gold) {
            result.message = 'already_active';
            return result;
        }
        result.stats.gold -= 120;
        result.stats.activeBuffs.gold = true;
        result.success = true;
        result.message = 'gold_boost_activated';
    }

    return result;
}

// --- Timer Logic ---

function tickState(timerState) {
    const state = { ...timerState };
    if (isNaN(state.minutes)) state.minutes = 0;
    if (isNaN(state.seconds)) state.seconds = 0;

    if (state.seconds <= 0) {
        if (state.minutes <= 0) {
            return { ...state, completed: true };
        }
        state.minutes--;
        state.seconds = 59;
    } else {
        state.seconds--;
    }

    return { ...state, completed: false };
}

function formatTimerDisplay(minutes, seconds) {
    const displayMin = isNaN(minutes) ? 0 : minutes;
    const displaySec = isNaN(seconds) ? 0 : seconds;
    const m = String(displayMin).padStart(2, '0');
    const s = String(displaySec).padStart(2, '0');
    return `${m}:${s}`;
}

function computeProgressFraction(minutes, seconds, totalDurationSeconds) {
    const displayMin = isNaN(minutes) ? 0 : minutes;
    const displaySec = isNaN(seconds) ? 0 : seconds;
    const totalSec = isNaN(totalDurationSeconds) ? 1 : totalDurationSeconds;
    const currentSec = (displayMin * 60) + displaySec;
    return totalSec > 0 ? currentSec / totalSec : 0;
}

// --- Streak ---

function computeStreakStatus(lastCompletedDateString, currentDate) {
    if (!lastCompletedDateString) return { shouldReset: false };

    const today = new Date(currentDate);
    today.setHours(0, 0, 0, 0);
    const lastDate = parseLocalDate(lastCompletedDateString);
    lastDate.setHours(0, 0, 0, 0);

    const diffDays = Math.round((today - lastDate) / (1000 * 60 * 60 * 24));

    return { shouldReset: diffDays > 1, diffDays };
}

// --- Fatigue / Ultradian Rhythm ---

function computeFatigueStatus(consecutivePomos, overloadDebuffActive) {
    const completedPomos = consecutivePomos || 0;
    let stressPct = Math.min(completedPomos * 30, 100);
    let stressName;

    if (overloadDebuffActive) {
        stressPct = 100;
        stressName = "Quá tải (Đã Phạt)";
    } else if (stressPct >= 90) {
        stressName = "Nguy kịch";
    } else if (stressPct >= 60) {
        stressName = "Mệt mỏi nhẹ";
    } else if (stressPct >= 30) {
        stressName = "Đang hoạt động";
    } else {
        stressName = "Thư thái";
    }

    return { stressPct, stressName };
}

// --- Quest Progress ---

function checkDailyQuestProgress(quests, actionType, value) {
    const results = [];
    const updatedQuests = quests.map(q => {
        if (q.done) return q;
        const updated = { ...q };
        if (updated.action === actionType) {
            updated.current += value;
        }
        if (updated.current >= updated.target && !updated.done) {
            updated.done = true;
            results.push({ quest: updated, completed: true });
        }
        return updated;
    });
    return { quests: updatedQuests, completedQuests: results };
}

module.exports = {
    getXpNeededForLevel,
    getRankDetails,
    computeAwardXP,
    getDifficultyMultiplier,
    parseLocalDate,
    getTodayDateString,
    getPastDates,
    formatDateStringVi,
    getHeatmapColor,
    QUEST_POOL_BASE,
    buildFullQuestPool,
    generateDailyQuests,
    getEmptyStats,
    getPetDetails,
    getPetHealthStatus,
    buyShopItem,
    tickState,
    formatTimerDisplay,
    computeProgressFraction,
    computeStreakStatus,
    computeFatigueStatus,
    checkDailyQuestProgress,
};
