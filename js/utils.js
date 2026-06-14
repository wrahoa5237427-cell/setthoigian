/**
 * FocusFlow Shared Utilities
 * Extracted from duplicated patterns across the codebase.
 */

// ============================================================
// 1. MODAL UTILITIES
// ============================================================

/**
 * Open a modal by removing the 'hidden' class.
 * @param {string} modalId - The DOM element ID of the modal.
 */
function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('hidden');
}

/**
 * Close a modal by adding the 'hidden' class.
 * @param {string} modalId - The DOM element ID of the modal.
 */
function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add('hidden');
}

// ============================================================
// 2. DATE UTILITIES
// ============================================================

/**
 * Format a Date object to 'YYYY-MM-DD' string.
 * @param {Date} date
 * @returns {string}
 */
function formatDateISO(date) {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

/**
 * Get today's date as 'YYYY-MM-DD'.
 * @returns {string}
 */
function getTodayDateString() {
    return formatDateISO(new Date());
}

/**
 * Get an array of date strings for the past N days (inclusive of today).
 * @param {number} numDays
 * @returns {string[]}
 */
function getPastDates(numDays) {
    const dates = [];
    for (let i = numDays - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        dates.push(formatDateISO(date));
    }
    return dates;
}

/**
 * Parse a local date string (supports 'YYYY-MM-DD' and 'YYYY-MM-DDTHH:mm:ss').
 * @param {string} dateStr
 * @returns {Date}
 */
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

// ============================================================
// 3. TOAST DOT STYLING
// ============================================================

const TOAST_DOT_CLASSES = {
    emerald: "w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]",
    amber: "w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]",
    red: "w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]"
};

/**
 * Get the CSS class string for a toast notification dot.
 * @param {string} type - 'emerald', 'amber', or 'red'.
 * @returns {string}
 */
function getToastDotClass(type) {
    return TOAST_DOT_CLASSES[type] || TOAST_DOT_CLASSES.red;
}

// ============================================================
// 4. AUDIO / SOUND UTILITIES
// ============================================================

/**
 * Play a single tone with the given configuration.
 * Handles volume check, AudioContext creation, and envelope.
 *
 * @param {object} opts
 * @param {function} opts.getVolume - Returns the current volume multiplier (0-1).
 * @param {function} [opts.getAudioCtx] - Returns a shared AudioContext (optional; creates a new one if omitted).
 * @param {function} [opts.ensureUnlocked] - Resumes suspended AudioContext (optional).
 * @param {string} [opts.type='sine'] - Oscillator type.
 * @param {number} opts.frequency - Starting frequency (Hz).
 * @param {number} [opts.frequencyEnd] - If set, ramps frequency to this value.
 * @param {number} [opts.frequencyRampDuration] - Duration of freq ramp (seconds).
 * @param {number} [opts.gain=0.3] - Peak gain (before volume multiplier).
 * @param {number} [opts.attackTime=0.02] - Attack duration (seconds).
 * @param {number} [opts.decayTime=0.5] - Decay/release duration (seconds).
 * @param {number} [opts.duration] - Total sound duration (seconds). Defaults to attackTime + decayTime + 0.05.
 * @param {number} [opts.delay=0] - Delay before playing (ms).
 * @returns {void}
 */
function playTone(opts) {
    const volMultiplier = opts.getVolume();
    if (volMultiplier <= 0) return;

    const delay = opts.delay || 0;

    const execute = () => {
        try {
            let audioCtx;
            if (opts.getAudioCtx) {
                audioCtx = opts.getAudioCtx();
                if (opts.ensureUnlocked) opts.ensureUnlocked();
            } else {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }

            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.type = opts.type || 'sine';
            osc.frequency.setValueAtTime(opts.frequency, audioCtx.currentTime);

            if (opts.frequencyEnd !== undefined) {
                const rampDur = opts.frequencyRampDuration || opts.decayTime || 0.3;
                osc.frequency.exponentialRampToValueAtTime(
                    opts.frequencyEnd,
                    audioCtx.currentTime + rampDur
                );
            }

            const peakGain = (opts.gain !== undefined ? opts.gain : 0.3) * volMultiplier;
            const attackTime = opts.attackTime !== undefined ? opts.attackTime : 0.02;
            const decayTime = opts.decayTime !== undefined ? opts.decayTime : 0.5;

            gain.gain.setValueAtTime(0, audioCtx.currentTime);
            gain.gain.linearRampToValueAtTime(peakGain, audioCtx.currentTime + attackTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + attackTime + decayTime);

            const duration = opts.duration || (attackTime + decayTime + 0.05);
            osc.start();
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) { /* silently fail */ }
    };

    if (delay > 0) {
        setTimeout(execute, delay);
    } else {
        execute();
    }
}

/**
 * Play a sequence of tones (e.g., for chimes or level-up sounds).
 *
 * @param {object} opts - Shared options for all tones (getVolume, getAudioCtx, ensureUnlocked, type).
 * @param {Array<object>} tones - Array of tone configs; each can override opts and must include frequency.
 *   Each tone can also specify `delay` (ms) for sequencing.
 */
function playToneSequence(opts, tones) {
    const volMultiplier = opts.getVolume();
    if (volMultiplier <= 0) return;

    tones.forEach((tone) => {
        playTone({ ...opts, ...tone });
    });
}

// ============================================================
// 4. PERSISTENCE UTILITIES
// ============================================================

/**
 * Creates a persistence helper that combines local save + cloud sync.
 *
 * @param {object} config
 * @param {function} config.saveStatsLocal - Function to save stats to localStorage.
 * @param {function} config.saveTasksLocal - Function to save tasks to localStorage.
 * @param {function} config.syncStatsCloud - Function to sync stats to cloud.
 * @param {function} config.syncTasksCloud - Function to sync tasks to cloud.
 * @returns {object} Persistence helper with persistStats() and persistTasks() methods.
 */
function createPersistenceHelper(config) {
    return {
        persistStats() {
            config.saveStatsLocal();
            config.syncStatsCloud();
        },
        persistTasks() {
            config.saveTasksLocal();
            config.syncTasksCloud();
        },
        persistAll() {
            config.saveStatsLocal();
            config.saveTasksLocal();
            config.syncStatsCloud();
            config.syncTasksCloud();
        }
    };
}

// ============================================================
// EXPORTS (attach to window for use by inline module scripts)
// ============================================================

window.FocusFlowUtils = {
    openModal,
    closeModal,
    formatDateISO,
    getTodayDateString,
    getPastDates,
    parseLocalDate,
    getToastDotClass,
    playTone,
    playToneSequence,
    createPersistenceHelper
};
