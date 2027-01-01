/**
 * Lightweight Web Audio synthesizer for General Tools (`/tools/*`).
 * Zero external audio assets; mute preference persists in localStorage.
 */

const MUTE_KEY = "tools:sfxMuted";

function getAudioContextCtor() {
	if (typeof window === "undefined") return null;
	return window.AudioContext || window.webkitAudioContext || null;
}

function readInitialMute() {
	try {
		return localStorage.getItem(MUTE_KEY) === "1";
	} catch {
		return false;
	}
}

export function createToolSoundFx() {
	let ctx = null;
	let muted = readInitialMute();
	const listeners = new Set();

	const ensureContext = () => {
		if (muted) return null;
		const Ctor = getAudioContextCtor();
		if (!Ctor) return null;
		if (!ctx) ctx = new Ctor();
		if (ctx.state === "suspended") ctx.resume().catch(() => {});
		return ctx;
	};

	const playTone = (audioCtx, { freq, endFreq = null, type = "sine", start = 0, duration = 0.14, gain = 0.1 }) => {
		const now = audioCtx.currentTime + start;
		const osc = audioCtx.createOscillator();
		const g = audioCtx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(Math.max(20, freq), now);
		if (endFreq !== null) {
			osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
		}
		g.gain.setValueAtTime(0.0001, now);
		g.gain.linearRampToValueAtTime(gain, now + 0.012);
		g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
		osc.connect(g);
		g.connect(audioCtx.destination);
		osc.start(now);
		osc.stop(now + duration + 0.02);
	};

	const playNoise = (audioCtx, { start = 0, duration = 0.12, gain = 0.12, filterFreq = 2000, endFreq = 4000, q = 1.4 }) => {
		const length = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
		const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
		const data = buffer.getChannelData(0);
		for (let i = 0; i < length; i++) {
			data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.55));
		}
		const src = audioCtx.createBufferSource();
		src.buffer = buffer;

		const filter = audioCtx.createBiquadFilter();
		filter.type = "bandpass";
		const now = audioCtx.currentTime + start;
		filter.frequency.setValueAtTime(Math.max(80, filterFreq), now);
		filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);
		filter.Q.setValueAtTime(q, now);

		const g = audioCtx.createGain();
		g.gain.setValueAtTime(gain, now);
		g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

		src.connect(filter);
		filter.connect(g);
		g.connect(audioCtx.destination);
		src.start(now);
		src.stop(now + duration + 0.02);
	};

	return {
		isMuted() {
			return muted;
		},
		setMuted(next) {
			muted = Boolean(next);
			try {
				localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
			} catch { /* ignore storage errors */ }
			listeners.forEach((fn) => fn(muted));
		},
		subscribe(fn) {
			listeners.add(fn);
			return () => listeners.delete(fn);
		},
		playCardWhoosh() {
			const c = ensureContext();
			if (!c) return;
			playNoise(c, { duration: 0.2, gain: 0.14, filterFreq: 900, endFreq: 3600, q: 1.1 });
			playTone(c, { freq: 260, endFreq: 520, type: "triangle", start: 0.03, duration: 0.16, gain: 0.07 });
		},
		playCardReveal(isFirst) {
			const c = ensureContext();
			if (!c) return;
			if (isFirst) {
				playTone(c, { freq: 523.25, type: "triangle", start: 0, duration: 0.24, gain: 0.09 });
				playTone(c, { freq: 659.25, type: "sine", start: 0.06, duration: 0.28, gain: 0.09 });
				playTone(c, { freq: 783.99, type: "sine", start: 0.12, duration: 0.36, gain: 0.1 });
			} else {
				playTone(c, { freq: 587.33, type: "sine", start: 0, duration: 0.26, gain: 0.09 });
				playTone(c, { freq: 880, type: "triangle", start: 0.07, duration: 0.38, gain: 0.085 });
			}
		},
		playDiceShake() {
			const c = ensureContext();
			if (!c) return;
			[0, 0.075, 0.145, 0.23, 0.32].forEach((offset, i) => {
				playNoise(c, {
					start: offset,
					duration: 0.055,
					gain: 0.1 - i * 0.01,
					filterFreq: 1100 + (i % 3) * 420,
					endFreq: 2100 + (i % 2) * 500,
					q: 2.2,
				});
			});
		},
		playDiceLand({ isCrit = false, isFumble = false } = {}) {
			const c = ensureContext();
			if (!c) return;
			playNoise(c, { duration: 0.07, gain: 0.12, filterFreq: 850, endFreq: 1450, q: 1.8 });
			playTone(c, { freq: 180, endFreq: 95, type: "triangle", duration: 0.09, gain: 0.1 });
			if (isCrit) {
				[659.25, 880, 1046.5, 1318.5].forEach((f, i) => {
					playTone(c, { freq: f, type: "sine", start: 0.04 + i * 0.045, duration: 0.36, gain: 0.085 });
				});
			} else if (isFumble) {
				playTone(c, { freq: 196, endFreq: 130.8, type: "sawtooth", start: 0.04, duration: 0.26, gain: 0.045 });
			}
		},
		playClockTap(side = 1) {
			const c = ensureContext();
			if (!c) return;
			const base = side === 1 ? 420 : 500;
			playNoise(c, { duration: 0.03, gain: 0.13, filterFreq: 2400, endFreq: 3800, q: 2.4 });
			playTone(c, { freq: base, endFreq: base * 0.6, type: "triangle", duration: 0.055, gain: 0.1 });
		},
		playClockPause() {
			const c = ensureContext();
			if (!c) return;
			playTone(c, { freq: 340, endFreq: 280, type: "sine", start: 0, duration: 0.09, gain: 0.07 });
			playTone(c, { freq: 260, endFreq: 220, type: "sine", start: 0.08, duration: 0.11, gain: 0.06 });
		},
		playPadPop() {
			const c = ensureContext();
			if (!c) return;
			playTone(c, { freq: 520, endFreq: 280, type: "sine", duration: 0.06, gain: 0.05 });
		},
	};
}

export const toolSoundFx = createToolSoundFx();
