const {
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
} = require('../src/logic');

// ============================================================
// getXpNeededForLevel
// ============================================================
describe('getXpNeededForLevel', () => {
    test('level 1 returns a finite positive number', () => {
        const xp = getXpNeededForLevel(1);
        expect(xp).toBeGreaterThan(0);
        expect(Number.isFinite(xp)).toBe(true);
    });

    test('XP requirement increases with level', () => {
        for (let lvl = 1; lvl < 50; lvl++) {
            expect(getXpNeededForLevel(lvl + 1)).toBeGreaterThan(getXpNeededForLevel(lvl));
        }
    });

    test('level 100 returns Infinity', () => {
        expect(getXpNeededForLevel(100)).toBe(Infinity);
    });

    test('level 0 returns a number (edge case)', () => {
        expect(typeof getXpNeededForLevel(0)).toBe('number');
    });

    test('specific known values', () => {
        // level 1: 150 + 120 + floor(1^2.4 * 4.5) = 150+120+4 = 274
        expect(getXpNeededForLevel(1)).toBe(274);
        // level 2: 150 + 240 + floor(2^2.4 * 4.5) = 150+240+floor(5.278*4.5) = 150+240+23 = 413
        expect(getXpNeededForLevel(2)).toBe(413);
    });
});

// ============================================================
// getRankDetails
// ============================================================
describe('getRankDetails', () => {
    test('level 1 is lowest rank', () => {
        const rank = getRankDetails(1);
        expect(rank.title).toBe("Tập Sự Kỷ Luật");
        expect(rank.glowClass).toBe("rank-glow-0");
    });

    test('level 10 is Chuyên Cần Chiến Binh', () => {
        expect(getRankDetails(10).title).toBe("Chuyên Cần Chiến Binh");
    });

    test('level 25 is Học Giả Uyên Bác', () => {
        expect(getRankDetails(25).title).toBe("Học Giả Uyên Bác");
    });

    test('level 50 is Cao Thủ Tập Trung', () => {
        expect(getRankDetails(50).title).toBe("Cao Thủ Tập Trung");
    });

    test('level 75 is Hiền Triết Đại Lộ', () => {
        expect(getRankDetails(75).title).toBe("Hiền Triết Đại Lộ");
    });

    test('level 90 is Vĩ Nhân Học Thuật', () => {
        expect(getRankDetails(90).title).toBe("Vĩ Nhân Học Thuật");
    });

    test('level 100 is Thần Thoại Vô Song', () => {
        expect(getRankDetails(100).title).toBe("Thần Thoại Vô Song");
        expect(getRankDetails(100).glowClass).toBe("rank-glow-6");
    });

    test('boundary: level 9 is still lowest rank', () => {
        expect(getRankDetails(9).title).toBe("Tập Sự Kỷ Luật");
    });

    test('boundary: level 24 is still Chuyên Cần Chiến Binh', () => {
        expect(getRankDetails(24).title).toBe("Chuyên Cần Chiến Binh");
    });

    test('returns object with title, glowClass, textColorClass', () => {
        const rank = getRankDetails(50);
        expect(rank).toHaveProperty('title');
        expect(rank).toHaveProperty('glowClass');
        expect(rank).toHaveProperty('textColorClass');
    });
});

// ============================================================
// computeAwardXP
// ============================================================
describe('computeAwardXP', () => {
    test('adds XP to stats', () => {
        const stats = { xp: 0, level: 1 };
        const result = computeAwardXP(stats, 100);
        expect(result.stats.xp).toBe(100);
        expect(result.leveledUp).toBe(false);
    });

    test('triggers level up when XP exceeds threshold', () => {
        const stats = { xp: 0, level: 1 };
        const needed = getXpNeededForLevel(1);
        const result = computeAwardXP(stats, needed + 10);
        expect(result.stats.level).toBe(2);
        expect(result.leveledUp).toBe(true);
        expect(result.previousLevel).toBe(1);
        expect(result.newLevel).toBe(2);
        expect(result.stats.xp).toBe(10);
    });

    test('can level up multiple times in one award', () => {
        const stats = { xp: 0, level: 1 };
        const result = computeAwardXP(stats, 100000);
        expect(result.stats.level).toBeGreaterThan(2);
        expect(result.leveledUp).toBe(true);
    });

    test('does not exceed level 100', () => {
        const stats = { xp: 0, level: 99 };
        const result = computeAwardXP(stats, Infinity);
        expect(result.stats.level).toBeLessThanOrEqual(100);
    });

    test('does not mutate original stats', () => {
        const stats = { xp: 50, level: 1 };
        computeAwardXP(stats, 100);
        expect(stats.xp).toBe(50);
        expect(stats.level).toBe(1);
    });
});

// ============================================================
// getDifficultyMultiplier
// ============================================================
describe('getDifficultyMultiplier', () => {
    test('easy difficulty base is 1.0', () => {
        const mult = getDifficultyMultiplier('easy', 0, false, false);
        // petBonus = 1 + (0 || 1) * 0.02 = 1.02, so 1.0 * 1.02 = 1.02
        expect(mult).toBeCloseTo(1.02, 5);
    });

    test('medium (default) difficulty base is 1.5', () => {
        const mult = getDifficultyMultiplier('medium', 0, false, false);
        expect(mult).toBeCloseTo(1.53, 5);
    });

    test('hard difficulty base is 2.5', () => {
        const mult = getDifficultyMultiplier('hard', 0, false, false);
        expect(mult).toBeCloseTo(2.55, 5);
    });

    test('pet level increases multiplier', () => {
        const multPet1 = getDifficultyMultiplier('easy', 1, false, false);
        const multPet10 = getDifficultyMultiplier('easy', 10, false, false);
        expect(multPet10).toBeGreaterThan(multPet1);
    });

    test('XP buff multiplies by 1.5', () => {
        const withoutBuff = getDifficultyMultiplier('easy', 1, false, false);
        const withBuff = getDifficultyMultiplier('easy', 1, true, false);
        expect(withBuff).toBeCloseTo(withoutBuff * 1.5, 5);
    });

    test('overload debuff halves the multiplier', () => {
        const normal = getDifficultyMultiplier('easy', 1, false, false);
        const debuffed = getDifficultyMultiplier('easy', 1, false, true);
        expect(debuffed).toBeCloseTo(normal * 0.5, 5);
    });

    test('XP buff and overload debuff can stack', () => {
        const base = getDifficultyMultiplier('medium', 5, false, false);
        const stacked = getDifficultyMultiplier('medium', 5, true, true);
        expect(stacked).toBeCloseTo(base * 1.5 * 0.5, 5);
    });
});

// ============================================================
// parseLocalDate
// ============================================================
describe('parseLocalDate', () => {
    test('parses ISO-like datetime string', () => {
        const d = parseLocalDate('2026-06-14T10:30:00');
        expect(d.getFullYear()).toBe(2026);
        expect(d.getMonth()).toBe(5); // June = 5 (0-indexed)
        expect(d.getDate()).toBe(14);
        expect(d.getHours()).toBe(10);
        expect(d.getMinutes()).toBe(30);
    });

    test('returns current date for empty string', () => {
        const d = parseLocalDate('');
        expect(d instanceof Date).toBe(true);
        expect(isNaN(d.getTime())).toBe(false);
    });

    test('returns current date for null/undefined', () => {
        const d = parseLocalDate(null);
        expect(d instanceof Date).toBe(true);
    });

    test('handles date-only string via fallback', () => {
        const d = parseLocalDate('2026-06-14');
        expect(d instanceof Date).toBe(true);
        expect(isNaN(d.getTime())).toBe(false);
    });
});

// ============================================================
// getTodayDateString
// ============================================================
describe('getTodayDateString', () => {
    test('returns a string in YYYY-MM-DD format', () => {
        const result = getTodayDateString();
        expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    test('matches today\'s date', () => {
        const today = new Date();
        const expected = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        expect(getTodayDateString()).toBe(expected);
    });
});

// ============================================================
// getPastDates
// ============================================================
describe('getPastDates', () => {
    test('returns correct number of dates', () => {
        expect(getPastDates(7)).toHaveLength(7);
        expect(getPastDates(1)).toHaveLength(1);
        expect(getPastDates(30)).toHaveLength(30);
    });

    test('last date is today', () => {
        const dates = getPastDates(7);
        expect(dates[dates.length - 1]).toBe(getTodayDateString());
    });

    test('dates are in ascending order', () => {
        const dates = getPastDates(10);
        for (let i = 1; i < dates.length; i++) {
            expect(dates[i] > dates[i - 1]).toBe(true);
        }
    });

    test('all dates match YYYY-MM-DD format', () => {
        const dates = getPastDates(5);
        dates.forEach(d => {
            expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        });
    });
});

// ============================================================
// formatDateStringVi
// ============================================================
describe('formatDateStringVi', () => {
    test('formats a valid date string', () => {
        const result = formatDateStringVi('2026-06-14T10:00:00');
        expect(typeof result).toBe('string');
        expect(result.length).toBeGreaterThan(0);
    });

    test('returns original string for invalid date', () => {
        expect(formatDateStringVi('not-a-date')).toBe('not-a-date');
    });
});

// ============================================================
// getHeatmapColor
// ============================================================
describe('getHeatmapColor', () => {
    test('returns dark background for 0 minutes in dark mode', () => {
        expect(getHeatmapColor(0, true)).toBe('rgb(10, 14, 26)');
    });

    test('returns light background for 0 minutes in light mode', () => {
        expect(getHeatmapColor(0, false)).toBe('rgb(241, 245, 249)');
    });

    test('returns dark bg for negative minutes', () => {
        expect(getHeatmapColor(-5, true)).toBe('rgb(10, 14, 26)');
    });

    test('returns HSL color for positive minutes (dark)', () => {
        const color = getHeatmapColor(60, true);
        expect(color).toMatch(/^hsl\(142,/);
    });

    test('returns HSL color for positive minutes (light)', () => {
        const color = getHeatmapColor(60, false);
        expect(color).toMatch(/^hsl\(142,/);
    });

    test('caps at 480 minutes', () => {
        const at480 = getHeatmapColor(480, true);
        const at960 = getHeatmapColor(960, true);
        expect(at480).toBe(at960);
    });

    test('intensity increases with minutes (dark mode)', () => {
        const low = getHeatmapColor(30, true);
        const high = getHeatmapColor(300, true);
        // Extract lightness from hsl
        const getLightness = (hsl) => parseInt(hsl.match(/(\d+)%\)$/)[1]);
        expect(getLightness(high)).toBeGreaterThan(getLightness(low));
    });

    test('intensity increases with minutes (light mode - lower lightness = more saturated)', () => {
        const low = getHeatmapColor(30, false);
        const high = getHeatmapColor(300, false);
        const getLightness = (hsl) => parseInt(hsl.match(/(\d+)%\)$/)[1]);
        expect(getLightness(high)).toBeLessThan(getLightness(low));
    });
});

// ============================================================
// Quest System
// ============================================================
describe('Quest System', () => {
    describe('QUEST_POOL_BASE', () => {
        test('has 12 base quests', () => {
            expect(QUEST_POOL_BASE).toHaveLength(12);
        });

        test('each quest has required fields', () => {
            QUEST_POOL_BASE.forEach(q => {
                expect(q).toHaveProperty('text');
                expect(q).toHaveProperty('target');
                expect(q).toHaveProperty('reward');
                expect(q).toHaveProperty('type');
                expect(q).toHaveProperty('action');
                expect(['gold', 'xp']).toContain(q.type);
            });
        });
    });

    describe('buildFullQuestPool', () => {
        test('generates 52 quests (12 base + 20*2 generated)', () => {
            expect(buildFullQuestPool()).toHaveLength(52);
        });

        test('contains all base quests', () => {
            const pool = buildFullQuestPool();
            QUEST_POOL_BASE.forEach(base => {
                expect(pool.find(q => q.text === base.text)).toBeTruthy();
            });
        });
    });

    describe('generateDailyQuests', () => {
        test('generates the requested number of quests', () => {
            const pool = buildFullQuestPool();
            const result = generateDailyQuests(4, '2026-06-14', pool);
            expect(result.quests).toHaveLength(4);
        });

        test('sets lastUpdate to provided date', () => {
            const pool = buildFullQuestPool();
            const result = generateDailyQuests(4, '2026-06-14', pool);
            expect(result.lastUpdate).toBe('2026-06-14');
        });

        test('each quest has id, current=0, done=false', () => {
            const pool = buildFullQuestPool();
            const result = generateDailyQuests(3, '2026-06-14', pool);
            result.quests.forEach(q => {
                expect(q.id).toMatch(/^q_/);
                expect(q.current).toBe(0);
                expect(q.done).toBe(false);
            });
        });

        test('generates unique quest IDs', () => {
            const pool = buildFullQuestPool();
            const result = generateDailyQuests(10, '2026-06-14', pool);
            const ids = result.quests.map(q => q.id);
            expect(new Set(ids).size).toBe(ids.length);
        });
    });
});

// ============================================================
// getEmptyStats
// ============================================================
describe('getEmptyStats', () => {
    test('returns default stats object', () => {
        const stats = getEmptyStats('2026-06-14');
        expect(stats.completedSessions).toBe(0);
        expect(stats.totalFocusMinutes).toBe(0);
        expect(stats.level).toBe(1);
        expect(stats.xp).toBe(0);
        expect(stats.streak).toBe(0);
        expect(stats.gold).toBe(100);
    });

    test('sets lastResetDate to provided date', () => {
        const stats = getEmptyStats('2026-01-01');
        expect(stats.lastResetDate).toBe('2026-01-01');
    });

    test('initializes pet with default values', () => {
        const stats = getEmptyStats('2026-06-14');
        expect(stats.pet.level).toBe(1);
        expect(stats.pet.hp).toBe(100);
        expect(stats.pet.name).toBe("Trứng Đồng Hành");
    });

    test('has hourlyActivity array of 24 zeros', () => {
        const stats = getEmptyStats('2026-06-14');
        expect(stats.hourlyActivity).toHaveLength(24);
        expect(stats.hourlyActivity.every(v => v === 0)).toBe(true);
    });

    test('has default daily quests', () => {
        const stats = getEmptyStats('2026-06-14');
        expect(stats.dailyQuests.quests).toHaveLength(2);
        expect(stats.dailyQuests.lastUpdate).toBe('2026-06-14');
    });

    test('modeDistribution keys are all zero', () => {
        const stats = getEmptyStats('2026-06-14');
        expect(stats.modeDistribution.pomodoro).toBe(0);
        expect(stats.modeDistribution.english60).toBe(0);
        expect(stats.modeDistribution.math120).toBe(0);
        expect(stats.modeDistribution.continuous).toBe(0);
    });
});

// ============================================================
// Pet System
// ============================================================
describe('getPetDetails', () => {
    test('level 1 is egg', () => {
        const pet = getPetDetails(1);
        expect(pet.emoji).toBe("🥚");
        expect(pet.name).toBe("Trứng Đồng Hành");
    });

    test('level 3 evolves to chick', () => {
        expect(getPetDetails(3).emoji).toBe("🐣");
    });

    test('level 6 evolves to chicken', () => {
        expect(getPetDetails(6).emoji).toBe("🐥");
    });

    test('level 12 evolves to owl', () => {
        expect(getPetDetails(12).emoji).toBe("🦉");
    });

    test('level 25 evolves to eagle', () => {
        expect(getPetDetails(25).emoji).toBe("🦅");
    });

    test('level 50 evolves to dragon', () => {
        expect(getPetDetails(50).emoji).toBe("🐉");
    });

    test('bonus percent is level * 2', () => {
        expect(getPetDetails(10).bonusPercent).toBe(20);
        expect(getPetDetails(1).bonusPercent).toBe(2);
    });

    test('null/undefined defaults to level 1', () => {
        expect(getPetDetails(null).emoji).toBe("🥚");
        expect(getPetDetails(undefined).emoji).toBe("🥚");
    });
});

describe('getPetHealthStatus', () => {
    test('hp > 50 is healthy', () => {
        expect(getPetHealthStatus(100)).toBe('healthy');
        expect(getPetHealthStatus(51)).toBe('healthy');
    });

    test('hp 21-50 is exhausted', () => {
        expect(getPetHealthStatus(50)).toBe('exhausted');
        expect(getPetHealthStatus(21)).toBe('exhausted');
    });

    test('hp <= 20 is critical', () => {
        expect(getPetHealthStatus(20)).toBe('critical');
        expect(getPetHealthStatus(0)).toBe('critical');
    });
});

// ============================================================
// Shop System
// ============================================================
describe('buyShopItem', () => {
    const makeStats = (overrides = {}) => ({
        gold: 500,
        pet: { level: 1, hp: 50, name: "Test", xp: 0 },
        activeBuffs: { xp: false, gold: false },
        ...overrides
    });

    describe('potion', () => {
        test('costs 50 gold and heals 20 HP', () => {
            const result = buyShopItem(makeStats(), 'potion');
            expect(result.success).toBe(true);
            expect(result.stats.gold).toBe(450);
            expect(result.stats.pet.hp).toBe(70);
        });

        test('fails if not enough gold', () => {
            const result = buyShopItem(makeStats({ gold: 30 }), 'potion');
            expect(result.success).toBe(false);
            expect(result.message).toBe('not_enough_gold');
        });

        test('fails if pet HP is already 100', () => {
            const result = buyShopItem(makeStats({ pet: { level: 1, hp: 100, name: "T", xp: 0 } }), 'potion');
            expect(result.success).toBe(false);
            expect(result.message).toBe('pet_full_hp');
        });

        test('HP capped at 100', () => {
            const result = buyShopItem(makeStats({ pet: { level: 1, hp: 95, name: "T", xp: 0 } }), 'potion');
            expect(result.stats.pet.hp).toBe(100);
        });
    });

    describe('xp_boost', () => {
        test('costs 150 gold', () => {
            const result = buyShopItem(makeStats(), 'xp_boost');
            expect(result.success).toBe(true);
            expect(result.stats.gold).toBe(350);
            expect(result.stats.activeBuffs.xp).toBe(true);
        });

        test('fails if already active', () => {
            const result = buyShopItem(makeStats({ activeBuffs: { xp: true, gold: false } }), 'xp_boost');
            expect(result.success).toBe(false);
            expect(result.message).toBe('already_active');
        });

        test('fails if not enough gold', () => {
            const result = buyShopItem(makeStats({ gold: 100 }), 'xp_boost');
            expect(result.success).toBe(false);
        });
    });

    describe('gold_boost', () => {
        test('costs 120 gold', () => {
            const result = buyShopItem(makeStats(), 'gold_boost');
            expect(result.success).toBe(true);
            expect(result.stats.gold).toBe(380);
            expect(result.stats.activeBuffs.gold).toBe(true);
        });

        test('fails if already active', () => {
            const result = buyShopItem(makeStats({ activeBuffs: { xp: false, gold: true } }), 'gold_boost');
            expect(result.success).toBe(false);
        });
    });

    test('does not mutate original stats', () => {
        const original = makeStats();
        buyShopItem(original, 'potion');
        expect(original.gold).toBe(500);
    });
});

// ============================================================
// Timer Logic
// ============================================================
describe('tickState', () => {
    test('decrements seconds', () => {
        const result = tickState({ minutes: 5, seconds: 30 });
        expect(result.minutes).toBe(5);
        expect(result.seconds).toBe(29);
        expect(result.completed).toBe(false);
    });

    test('rolls over minute when seconds reach 0', () => {
        const result = tickState({ minutes: 5, seconds: 0 });
        expect(result.minutes).toBe(4);
        expect(result.seconds).toBe(59);
        expect(result.completed).toBe(false);
    });

    test('completes when both are 0', () => {
        const result = tickState({ minutes: 0, seconds: 0 });
        expect(result.completed).toBe(true);
    });

    test('handles NaN values gracefully', () => {
        const result = tickState({ minutes: NaN, seconds: NaN });
        expect(result.completed).toBe(true);
        expect(isNaN(result.minutes)).toBe(false);
    });

    test('does not mutate input', () => {
        const state = { minutes: 10, seconds: 10 };
        tickState(state);
        expect(state.minutes).toBe(10);
        expect(state.seconds).toBe(10);
    });

    test('last second of last minute', () => {
        const result = tickState({ minutes: 0, seconds: 1 });
        expect(result.minutes).toBe(0);
        expect(result.seconds).toBe(0);
        expect(result.completed).toBe(false);
    });
});

describe('formatTimerDisplay', () => {
    test('pads single digits', () => {
        expect(formatTimerDisplay(5, 3)).toBe('05:03');
    });

    test('handles double digits', () => {
        expect(formatTimerDisplay(25, 45)).toBe('25:45');
    });

    test('handles zero', () => {
        expect(formatTimerDisplay(0, 0)).toBe('00:00');
    });

    test('handles NaN gracefully', () => {
        expect(formatTimerDisplay(NaN, NaN)).toBe('00:00');
    });
});

describe('computeProgressFraction', () => {
    test('returns 0 at start (full time remaining)', () => {
        // 25 minutes, 0 seconds, out of 25*60 total
        expect(computeProgressFraction(25, 0, 1500)).toBe(1);
    });

    test('returns 0 when no time left', () => {
        expect(computeProgressFraction(0, 0, 1500)).toBe(0);
    });

    test('returns 0.5 at midpoint', () => {
        // 12 min 30 sec remaining = 750 sec, out of 1500 total
        expect(computeProgressFraction(12, 30, 1500)).toBe(0.5);
    });

    test('handles NaN totalDuration as 1', () => {
        const result = computeProgressFraction(0, 0, NaN);
        expect(result).toBe(0);
    });
});

// ============================================================
// Streak
// ============================================================
describe('computeStreakStatus', () => {
    test('no previous date means no reset', () => {
        expect(computeStreakStatus('', new Date()).shouldReset).toBe(false);
        expect(computeStreakStatus(null, new Date()).shouldReset).toBe(false);
    });

    test('yesterday does not reset streak', () => {
        const today = new Date('2026-06-14T12:00:00');
        const result = computeStreakStatus('2026-06-13T10:00:00', today);
        expect(result.shouldReset).toBe(false);
        expect(result.diffDays).toBe(1);
    });

    test('two days ago resets streak', () => {
        const today = new Date('2026-06-14T12:00:00');
        const result = computeStreakStatus('2026-06-12T10:00:00', today);
        expect(result.shouldReset).toBe(true);
        expect(result.diffDays).toBe(2);
    });

    test('same day does not reset', () => {
        const today = new Date('2026-06-14T12:00:00');
        const result = computeStreakStatus('2026-06-14T08:00:00', today);
        expect(result.shouldReset).toBe(false);
        expect(result.diffDays).toBe(0);
    });
});

// ============================================================
// Fatigue
// ============================================================
describe('computeFatigueStatus', () => {
    test('0 pomos = relaxed (0%)', () => {
        const result = computeFatigueStatus(0, false);
        expect(result.stressPct).toBe(0);
        expect(result.stressName).toBe("Thư thái");
    });

    test('1 pomo = 30% active', () => {
        const result = computeFatigueStatus(1, false);
        expect(result.stressPct).toBe(30);
        expect(result.stressName).toBe("Đang hoạt động");
    });

    test('2 pomos = 60% light fatigue', () => {
        const result = computeFatigueStatus(2, false);
        expect(result.stressPct).toBe(60);
        expect(result.stressName).toBe("Mệt mỏi nhẹ");
    });

    test('3 pomos = 90% critical', () => {
        const result = computeFatigueStatus(3, false);
        expect(result.stressPct).toBe(90);
        expect(result.stressName).toBe("Nguy kịch");
    });

    test('caps at 100%', () => {
        const result = computeFatigueStatus(10, false);
        expect(result.stressPct).toBe(100);
    });

    test('overload debuff forces 100% with penalty label', () => {
        const result = computeFatigueStatus(0, true);
        expect(result.stressPct).toBe(100);
        expect(result.stressName).toBe("Quá tải (Đã Phạt)");
    });
});

// ============================================================
// checkDailyQuestProgress
// ============================================================
describe('checkDailyQuestProgress', () => {
    const makeQuests = () => [
        { id: 'q1', text: 'Q1', action: 'pomo', target: 4, current: 0, reward: 200, type: 'gold', done: false },
        { id: 'q2', text: 'Q2', action: 'minutes', target: 60, current: 50, reward: 300, type: 'xp', done: false },
        { id: 'q3', text: 'Q3', action: 'pomo', target: 2, current: 2, reward: 100, type: 'gold', done: true },
    ];

    test('increments matching action quests', () => {
        const result = checkDailyQuestProgress(makeQuests(), 'pomo', 1);
        expect(result.quests[0].current).toBe(1);
        expect(result.quests[1].current).toBe(50); // not pomo, unchanged
    });

    test('marks quest as done when target reached', () => {
        const result = checkDailyQuestProgress(makeQuests(), 'minutes', 10);
        expect(result.quests[1].current).toBe(60);
        expect(result.quests[1].done).toBe(true);
        expect(result.completedQuests).toHaveLength(1);
        expect(result.completedQuests[0].quest.id).toBe('q2');
    });

    test('skips already-done quests', () => {
        const result = checkDailyQuestProgress(makeQuests(), 'pomo', 5);
        expect(result.quests[2].current).toBe(2); // unchanged, was already done
    });

    test('does not mutate original quest array', () => {
        const quests = makeQuests();
        checkDailyQuestProgress(quests, 'pomo', 1);
        expect(quests[0].current).toBe(0);
    });

    test('can complete multiple quests at once', () => {
        const quests = [
            { id: 'a', action: 'pomo', target: 1, current: 0, reward: 50, type: 'gold', done: false },
            { id: 'b', action: 'pomo', target: 2, current: 1, reward: 50, type: 'gold', done: false },
        ];
        const result = checkDailyQuestProgress(quests, 'pomo', 1);
        expect(result.completedQuests).toHaveLength(2);
    });
});
