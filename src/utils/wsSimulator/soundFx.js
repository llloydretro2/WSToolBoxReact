import { TIER } from "./rarityTiers.js";

function getAudioContextCtor() {
	if (typeof window === "undefined") return null;
	return window.AudioContext || window.webkitAudioContext || null;
}

export function createSoundFx() {
	let ctx = null;
	let muted = false;

	const ensureContext = () => {
		if (muted) return null;
		const Ctor = getAudioContextCtor();
		if (!Ctor) return null;
		if (!ctx) {
			ctx = new Ctor();
		}
		if (ctx.state === "suspended") {
			ctx.resume().catch(() => {});
		}
		return ctx;
	};

	const playTone = (audioCtx, { freq, type = "sine", start = 0, duration = 0.16, gain = 0.12, endFreq = null }) => {
		const now = audioCtx.currentTime + start;
		const osc = audioCtx.createOscillator();
		const g = audioCtx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(freq, now);
		if (endFreq !== null) {
			osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
		}
		g.gain.setValueAtTime(0.0001, now);
		g.gain.linearRampToValueAtTime(gain, now + 0.015);
		g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
		osc.connect(g);
		g.connect(audioCtx.destination);
		osc.start(now);
		osc.stop(now + duration + 0.02);
	};

	const playNoise = (audioCtx, { start = 0, duration = 0.22, gain = 0.16, filterFreq = 2600, q = 1.2, endFreq = 5200 }) => {
		const sampleRate = audioCtx.sampleRate;
		const length = Math.max(1, Math.floor(sampleRate * duration));
		const buffer = audioCtx.createBuffer(1, length, sampleRate);
		const data = buffer.getChannelData(0);
		for (let i = 0; i < length; i++) {
			data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.65));
		}
		const src = audioCtx.createBufferSource();
		src.buffer = buffer;

		const filter = audioCtx.createBiquadFilter();
		filter.type = "bandpass";
		const now = audioCtx.currentTime + start;
		filter.frequency.setValueAtTime(filterFreq, now);
		filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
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
		setMuted(next) {
			muted = Boolean(next);
		},
		isMuted() {
			return muted;
		},
		playBoxOpen() {
			const audioCtx = ensureContext();
			if (!audioCtx) return;
			playNoise(audioCtx, { duration: 0.18, gain: 0.14, filterFreq: 900, endFreq: 2400, q: 0.9 });
			playTone(audioCtx, { freq: 240, endFreq: 520, type: "triangle", start: 0.04, duration: 0.22, gain: 0.1 });
			playTone(audioCtx, { freq: 523.25, type: "sine", start: 0.14, duration: 0.26, gain: 0.09 });
		},
		playFoilTear(tier = TIER.COMMON) {
			const audioCtx = ensureContext();
			if (!audioCtx) return;
			// Crisp metallic foil tear noise
			playNoise(audioCtx, { duration: 0.26, gain: 0.18, filterFreq: 2200, endFreq: 6800, q: 1.5 });
			if (tier >= TIER.DOUBLE_RARE) {
				playTone(audioCtx, { freq: 523.25, endFreq: 783.99, type: "triangle", start: 0.1, duration: 0.26, gain: 0.09 });
			}
			if (tier >= TIER.FOIL) {
				playTone(audioCtx, { freq: 659.25, type: "sine", start: 0.16, duration: 0.35, gain: 0.11 });
				playTone(audioCtx, { freq: 987.77, type: "triangle", start: 0.24, duration: 0.4, gain: 0.08 });
			}
			if (tier >= TIER.SIGNATURE) {
				playTone(audioCtx, { freq: 110, endFreq: 48, type: "sine", start: 0.08, duration: 0.35, gain: 0.18 });
				playTone(audioCtx, { freq: 587.33, type: "triangle", start: 0.18, duration: 0.45, gain: 0.1 });
				playTone(audioCtx, { freq: 880, type: "sine", start: 0.25, duration: 0.5, gain: 0.11 });
				playTone(audioCtx, { freq: 1174.66, type: "sine", start: 0.33, duration: 0.6, gain: 0.09 });
			}
			if (tier >= TIER.CHASE) {
				const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
				notes.forEach((f, idx) => {
					playTone(audioCtx, { freq: f, type: idx % 2 === 0 ? "triangle" : "sine", start: 0.15 + idx * 0.06, duration: 0.65, gain: 0.09 });
				});
			}
		},
		playCardFlip(tier = TIER.COMMON) {
			const audioCtx = ensureContext();
			if (!audioCtx) return;
			// Crisp card flick
			playNoise(audioCtx, { duration: 0.08, gain: 0.09, filterFreq: 1600, endFreq: 3200, q: 1.4 });
			if (tier === TIER.RARE) {
				playTone(audioCtx, { freq: 659.25, type: "sine", start: 0.03, duration: 0.16, gain: 0.07 });
			} else if (tier === TIER.DOUBLE_RARE) {
				playTone(audioCtx, { freq: 523.25, type: "triangle", start: 0.02, duration: 0.22, gain: 0.09 });
				playTone(audioCtx, { freq: 783.99, type: "sine", start: 0.09, duration: 0.28, gain: 0.09 });
			} else if (tier === TIER.FOIL) {
				[587.33, 739.99, 880].forEach((f, i) => {
					playTone(audioCtx, { freq: f, type: "triangle", start: 0.02 + i * 0.055, duration: 0.34, gain: 0.09 });
				});
			} else if (tier === TIER.SIGNATURE) {
				playTone(audioCtx, { freq: 120, endFreq: 45, type: "sine", start: 0, duration: 0.36, gain: 0.18 });
				[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
					playTone(audioCtx, { freq: f, type: "sawtooth", start: 0.03 + i * 0.055, duration: 0.42, gain: 0.045 });
					playTone(audioCtx, { freq: f * 1.5, type: "sine", start: 0.06 + i * 0.055, duration: 0.52, gain: 0.06 });
				});
			} else if (tier >= TIER.CHASE) {
				playTone(audioCtx, { freq: 95, endFreq: 38, type: "sine", start: 0, duration: 0.55, gain: 0.22 });
				[523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
					playTone(audioCtx, { freq: f, type: "triangle", start: 0.02 + i * 0.06, duration: 0.72, gain: 0.08 });
				});
				playTone(audioCtx, { freq: 2093, type: "sine", start: 0.38, duration: 0.75, gain: 0.07 });
			}
		},
		playSummaryFanfare(maxTier = TIER.COMMON) {
			const audioCtx = ensureContext();
			if (!audioCtx) return;
			const baseNotes =
				maxTier >= TIER.CHASE
					? [523.25, 659.25, 783.99, 1046.5, 1318.51]
					: maxTier >= TIER.SIGNATURE
					? [440, 554.37, 659.25, 880]
					: maxTier >= TIER.FOIL
					? [392, 493.88, 587.33]
					: [392, 523.25];
			baseNotes.forEach((f, i) => {
				playTone(audioCtx, { freq: f, type: "triangle", start: i * 0.07, duration: 0.45, gain: 0.08 });
			});
		},
	};
}

export const soundFx = createSoundFx();
