import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import PropTypes from "prop-types";
import { motion, AnimatePresence } from "framer-motion";
import {
	Play, Pause, SkipBack, SkipForward,
	Repeat, Volume2, VolumeX, Music, Search, X as XIcon, Square,
} from "lucide-react";
import { useLocale } from "../contexts/LocaleContext";
import { apiRequest, BACKEND_URL } from "../utils/api.js";
import { PageShell, SegmentedControl } from "../components/ui";
import { toolSoundFx } from "../utils/toolSoundFx.js";

function friendlyName(filename) {
	return decodeURIComponent(filename).replace(/\.[^.]+$/, "").replace(/[_-]/g, " ").trim();
}
function fileFormat(filename) {
	const ext = filename.split(".").pop();
	return ext ? ext.toUpperCase() : "AUDIO";
}
function formatTime(sec) {
	if (!sec || isNaN(sec) || !isFinite(sec)) return "0:00";
	const m = Math.floor(sec / 60);
	const s = Math.floor(sec % 60);
	return `${m}:${s.toString().padStart(2, "0")}`;
}

function EqBars({ analyserRef, isPlaying }) {
	const barRefs = useRef([]);

	useEffect(() => {
		if (!isPlaying) return;
		const analyser = analyserRef?.current;
		if (!analyser) return;

		let rafId = 0;
		const data = new Uint8Array(analyser.frequencyBinCount);
		const update = () => {
			analyser.getByteFrequencyData(data);
			const sampleSum = data[0] + data[1] + data[2] + data[3];
			if (sampleSum > 0) {
				const indices = [1, 4, 8, 13, 18];
				indices.forEach((binIdx, i) => {
					const el = barRefs.current[i];
					if (!el) return;
					const v = (data[binIdx] || 0) / 255;
					el.style.animation = "none";
					el.style.height = `${Math.max(4, Math.round(v * 18))}px`;
				});
			}
			rafId = requestAnimationFrame(update);
		};
		rafId = requestAnimationFrame(update);
		return () => cancelAnimationFrame(rafId);
	}, [analyserRef, isPlaying]);

	return (
		<div className="flex items-end gap-[2.5px] h-4 shrink-0">
			{["0s", "0.16s", "0.08s", "0.24s", "0.12s"].map((delay, i) => (
				<div
					key={i}
					ref={(el) => { barRefs.current[i] = el; }}
					className="w-[2.5px] rounded-sm bg-[var(--accent)] transition-[height] duration-75"
					style={{
						height: "100%",
						animation: isPlaying ? `eq-bounce 0.55s ${delay} ease-in-out infinite alternate` : "none",
					}}
				/>
			))}
		</div>
	);
}

EqBars.propTypes = {
	analyserRef: PropTypes.object,
	isPlaying: PropTypes.bool.isRequired,
};

// Range input (properly forwards release events so seeking never gets stuck)
function RangeInput({
	value, min = 0, max = 1, step = 0.01,
	onChange, onSeekStart, onSeekEnd, className = "",
}) {
	const pct = max > 0 ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;
	return (
		<input
			type="range"
			value={value}
			min={min}
			max={max}
			step={step}
			onChange={(e) => onChange(parseFloat(e.target.value))}
			onPointerDown={onSeekStart}
			onMouseDown={onSeekStart}
			onTouchStart={onSeekStart}
			onPointerUp={(e) => onSeekEnd?.(parseFloat(e.currentTarget.value))}
			onMouseUp={(e) => onSeekEnd?.(parseFloat(e.currentTarget.value))}
			onTouchEnd={(e) => onSeekEnd?.(parseFloat(e.currentTarget.value))}
			onKeyUp={(e) => onSeekEnd?.(parseFloat(e.currentTarget.value))}
			className={`ws-range ${className}`}
			style={{ "--pct": `${pct}%` }}
		/>
	);
}

RangeInput.propTypes = {
	value: PropTypes.number.isRequired,
	min: PropTypes.number,
	max: PropTypes.number,
	step: PropTypes.number,
	onChange: PropTypes.func.isRequired,
	onSeekStart: PropTypes.func,
	onSeekEnd: PropTypes.func,
	className: PropTypes.string,
};

export default function AudioBoardV2() {
	const { t } = useLocale();
	const [tracks, setTracks] = useState([]);
	const [loading, setLoading] = useState(true);
	const [trackDurations, setTrackDurations] = useState({});
	const [mode, setMode] = useState("bgm"); // "bgm" | "sfx"
	const [searchQuery, setSearchQuery] = useState("");
	const [playingIdx, setPlayingIdx] = useState(null);
	const [isPlaying, setIsPlaying] = useState(false);
	const [currentTime, setCurrentTime] = useState(0);
	const [duration, setDuration] = useState(0);
	const [volume, setVolume] = useState(0.8);
	const [loop, setLoop] = useState(true);
	const [activeSfxCount, setActiveSfxCount] = useState(0);
	const [pulseMap, setPulseMap] = useState({});

	const audioRef = useRef(null);
	const audioCtxRef = useRef(null);
	const analyserRef = useRef(null);
	const sfxPoolRef = useRef(new Set());
	const isSeekingRef = useRef(false);
	const volumeRef = useRef(0.8);
	const loopRef = useRef(true);

	const stopAllSfx = useCallback(() => {
		sfxPoolRef.current.forEach((a) => {
			try { a.pause(); a.src = ""; } catch { /* ignore */ }
		});
		sfxPoolRef.current.clear();
		setActiveSfxCount(0);
	}, []);

	// Fetch tracks
	useEffect(() => {
		let mounted = true;
		apiRequest("/api/audios")
			.then((r) => r.json())
			.then((list) => { if (mounted && Array.isArray(list)) setTracks(list); })
			.catch(() => {})
			.finally(() => { if (mounted) setLoading(false); });
		return () => {
			mounted = false;
			if (audioRef.current) {
				audioRef.current.pause();
				audioRef.current.src = "";
				audioRef.current = null;
			}
			stopAllSfx();
			if (audioCtxRef.current) {
				audioCtxRef.current.close().catch(() => {});
				audioCtxRef.current = null;
			}
		};
	}, [stopAllSfx]);

	// Prefetch durations
	useEffect(() => {
		if (!tracks.length) return;
		const probes = [];
		tracks.forEach((track) => {
			const a = new Audio();
			a.preload = "metadata";
			a.onloadedmetadata = () => {
				const d = isFinite(a.duration) ? a.duration : null;
				setTrackDurations((prev) => ({ ...prev, [track.name]: d }));
				a.src = "";
			};
			a.onerror = () => { a.src = ""; };
			a.src = `${BACKEND_URL}${track.url}`;
			probes.push(a);
		});
		return () => probes.forEach((a) => { a.src = ""; });
	}, [tracks]);

	const wireAnalyser = (audioEl) => {
		try {
			const Ctor = window.AudioContext || window.webkitAudioContext;
			if (!Ctor) return;
			if (!audioCtxRef.current) audioCtxRef.current = new Ctor();
			const ctx = audioCtxRef.current;
			if (ctx.state === "suspended") ctx.resume().catch(() => {});
			const src = ctx.createMediaElementSource(audioEl);
			const analyser = ctx.createAnalyser();
			analyser.fftSize = 64;
			src.connect(analyser);
			analyser.connect(ctx.destination);
			analyserRef.current = analyser;
		} catch {
			analyserRef.current = null;
		}
	};

	const loadAndPlay = useCallback((idx) => {
		if (!tracks[idx]) return;
		if (audioRef.current) {
			audioRef.current.pause();
			audioRef.current.ontimeupdate = null;
			audioRef.current.onloadedmetadata = null;
			audioRef.current.onplay = null;
			audioRef.current.onpause = null;
			audioRef.current.onended = null;
			audioRef.current.src = "";
		}
		const track = tracks[idx];
		const audio = new Audio();
		audio.crossOrigin = "anonymous";
		audio.src = `${BACKEND_URL}${track.url}`;
		audio.volume = volumeRef.current;
		audio.loop = loopRef.current;
		audio.ontimeupdate = () => {
			if (!isSeekingRef.current) setCurrentTime(audio.currentTime);
		};
		audio.onloadedmetadata = () => setDuration(isFinite(audio.duration) ? audio.duration : 0);
		audio.onplay = () => setIsPlaying(true);
		audio.onpause = () => setIsPlaying(false);
		audio.onended = () => {
			if (!loopRef.current) {
				setIsPlaying(false);
				setCurrentTime(0);
			}
		};
		audioRef.current = audio;
		wireAnalyser(audio);
		setPlayingIdx(idx);
		setCurrentTime(0);
		setDuration(0);
		setIsPlaying(true);
		audio.play().catch(() => {});
	}, [tracks]);

	const triggerSfx = (track) => {
		toolSoundFx.playPadPop();
		setPulseMap((prev) => ({ ...prev, [track.name]: (prev[track.name] || 0) + 1 }));
		const a = new Audio(`${BACKEND_URL}${track.url}`);
		a.volume = volumeRef.current;
		sfxPoolRef.current.add(a);
		setActiveSfxCount(sfxPoolRef.current.size);
		const cleanup = () => {
			sfxPoolRef.current.delete(a);
			setActiveSfxCount(sfxPoolRef.current.size);
		};
		a.onended = cleanup;
		a.onerror = cleanup;
		a.play().catch(cleanup);
	};

	const handleTrackClick = (idx, track) => {
		if (mode === "sfx") {
			triggerSfx(track);
			return;
		}
		if (playingIdx === idx) {
			if (isPlaying) audioRef.current?.pause();
			else audioRef.current?.play().catch(() => {});
			return;
		}
		loadAndPlay(idx);
	};

	const handleModeChange = (nextMode) => {
		setMode(nextMode);
		if (nextMode === "sfx" && audioRef.current) {
			audioRef.current.pause();
		} else if (nextMode === "bgm") {
			stopAllSfx();
		}
	};

	const handlePrev = useCallback(() => {
		if (playingIdx !== null && tracks.length) {
			loadAndPlay((playingIdx - 1 + tracks.length) % tracks.length);
		}
	}, [playingIdx, tracks.length, loadAndPlay]);

	const handleNext = useCallback(() => {
		if (playingIdx !== null && tracks.length) {
			loadAndPlay((playingIdx + 1) % tracks.length);
		}
	}, [playingIdx, tracks.length, loadAndPlay]);

	const handleTogglePlay = useCallback(() => {
		if (!audioRef.current) return;
		if (isPlaying) audioRef.current.pause();
		else audioRef.current.play().catch(() => {});
	}, [isPlaying]);

	const handleSeekStart = () => {
		isSeekingRef.current = true;
	};
	const handleSeekChange = (val) => setCurrentTime(val);
	const handleSeekEnd = (val) => {
		isSeekingRef.current = false;
		if (audioRef.current && isFinite(val)) {
			audioRef.current.currentTime = val;
			setCurrentTime(val);
		}
	};
	const handleVolumeChange = (val) => {
		volumeRef.current = val;
		setVolume(val);
		if (audioRef.current) audioRef.current.volume = val;
		sfxPoolRef.current.forEach((a) => { a.volume = val; });
	};
	const handleMuteToggle = () => handleVolumeChange(volume > 0 ? 0 : 0.8);
	const handleLoopToggle = () => {
		const next = !loopRef.current;
		loopRef.current = next;
		setLoop(next);
		if (audioRef.current) audioRef.current.loop = next;
	};

	// Keyboard shortcuts in BGM mode
	useEffect(() => {
		const onKeyDown = (e) => {
			if (mode !== "bgm" || playingIdx === null) return;
			const tag = document.activeElement?.tagName;
			if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
			if (e.code === "Space") {
				e.preventDefault();
				handleTogglePlay();
			} else if (e.key === "ArrowLeft") {
				e.preventDefault();
				handlePrev();
			} else if (e.key === "ArrowRight") {
				e.preventDefault();
				handleNext();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [mode, playingIdx, handleTogglePlay, handlePrev, handleNext]);

	const filteredTracks = useMemo(() => {
		const q = searchQuery.trim().toLowerCase();
		if (!q) return tracks.map((track, idx) => ({ track, idx }));
		return tracks
			.map((track, idx) => ({ track, idx }))
			.filter(({ track }) => friendlyName(track.name).toLowerCase().includes(q));
	}, [tracks, searchQuery]);

	const hasPlayer = mode === "bgm" && playingIdx !== null;
	const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

	return (
		<>
			<style>{`
				.ws-range {
					-webkit-appearance: none;
					appearance: none;
					height: 4px;
					border-radius: 999px;
					outline: none;
					cursor: pointer;
					background: linear-gradient(
						to right,
						var(--accent) 0%,
						var(--accent) var(--pct),
						var(--border) var(--pct),
						var(--border) 100%
					);
				}
				.ws-range::-webkit-slider-thumb {
					-webkit-appearance: none;
					width: 13px; height: 13px;
					border-radius: 50%;
					background: var(--accent);
					cursor: pointer;
					transition: box-shadow 0.15s, transform 0.15s;
				}
				.ws-range::-webkit-slider-thumb:hover {
					box-shadow: 0 0 0 6px var(--accent-soft);
					transform: scale(1.1);
				}
				.ws-range::-moz-range-thumb {
					width: 13px; height: 13px;
					border: none;
					border-radius: 50%;
					background: var(--accent);
					cursor: pointer;
				}
			`}</style>

			<PageShell size="md" className={hasPlayer ? "pb-36" : ""}>
				{/* Header */}
				<div className="mb-6 flex flex-wrap items-start justify-between gap-3">
					<div>
						<h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text)] leading-none mb-2">
							{t("audio.title")}
						</h1>
						<p className="text-sm text-[var(--text-secondary)]">{t("audio.subtitle")}</p>
					</div>
					<SegmentedControl
						size="md"
						value={mode}
						onChange={handleModeChange}
						options={[
							{ value: "bgm", label: t("audio.modeBgm") },
							{ value: "sfx", label: t("audio.modeSfx") },
						]}
					/>
				</div>

				{/* Search + SFX Stop-All Bar */}
				{!loading && tracks.length > 0 && (
					<div className="mb-5 flex items-center gap-2">
						<div className="relative flex-1">
							<Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
							<input
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
								placeholder={t("audio.searchPlaceholder")}
								className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-xl pl-9 pr-8 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
							/>
							{searchQuery && (
								<button
									type="button"
									onClick={() => setSearchQuery("")}
									className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]">
									<XIcon size={13} />
								</button>
							)}
						</div>
						{mode === "sfx" && activeSfxCount > 0 && (
							<button
								type="button"
								onClick={stopAllSfx}
								className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--danger)] bg-[var(--danger-tint)] text-xs font-bold text-[var(--danger-strong)] hover:opacity-90 transition-opacity">
								<Square size={12} fill="currentColor" />
								{t("audio.stopAll", { count: activeSfxCount })}
							</button>
						)}
					</div>
				)}

				{/* Loading skeletons */}
				{loading && (
					<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
						{Array(6).fill(0).map((_, i) => (
							<div key={i} className="h-16 rounded-2xl bg-[var(--surface-tint)] animate-pulse" />
						))}
					</div>
				)}

				{/* Empty */}
				{!loading && tracks.length === 0 && (
					<p className="text-center text-[var(--text-muted)] py-12">{t("audio.empty")}</p>
				)}

				{/* Track grid */}
				{!loading && tracks.length > 0 && (
					<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
						{filteredTracks.map(({ track, idx }) => {
							const active = mode === "bgm" && playingIdx === idx;
							const playing = active && isPlaying;
							const pulseKey = pulseMap[track.name] || 0;
							return (
								<motion.button
									key={track.name}
									type="button"
									whileHover={{ y: -2 }}
									whileTap={{ scale: 0.96 }}
									onClick={() => handleTrackClick(idx, track)}
									className={`relative overflow-hidden flex items-center gap-3 px-4 py-3.5 rounded-2xl border text-left transition-colors duration-150 select-none ${
										active
											? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm"
											: "border-[var(--border)] bg-[var(--surface)] backdrop-blur-md hover:border-[var(--border-strong)] hover:bg-[var(--surface-tint)]"
									}`}>
									{/* BGM live progress fill behind active card */}
									{active && (
										<div
											className="absolute inset-y-0 left-0 bg-[var(--accent)]/12 pointer-events-none transition-[width] duration-150"
											style={{ width: `${progressPct}%` }}
										/>
									)}

									{/* SFX burst ripple */}
									<AnimatePresence>
										{mode === "sfx" && pulseKey > 0 && (
											<motion.span
												key={pulseKey}
												initial={{ scale: 0.2, opacity: 0.5 }}
												animate={{ scale: 2.8, opacity: 0 }}
												exit={{ opacity: 0 }}
												transition={{ duration: 0.45, ease: "easeOut" }}
												className="absolute inset-0 m-auto w-16 h-16 rounded-full pointer-events-none"
												style={{ backgroundColor: "var(--accent)" }}
											/>
										)}
									</AnimatePresence>

									{/* Left indicator */}
									<div className="relative z-10 w-6 shrink-0 flex items-center justify-center">
										{playing ? (
											<EqBars analyserRef={analyserRef} isPlaying={playing} />
										) : active ? (
											<Pause size={15} className="text-[var(--accent)]" />
										) : (
											<Play size={15} className="text-[var(--text-muted)] opacity-60" />
										)}
									</div>

									{/* Info */}
									<div className="relative z-10 flex-1 min-w-0">
										<p className={`text-sm leading-tight truncate ${active ? "font-bold text-[var(--text)]" : "font-medium text-[var(--text)]"}`}>
											{friendlyName(track.name)}
										</p>
										<div className="flex items-center gap-1.5 mt-0.5">
											<span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--surface-tint)] text-[var(--accent)] border border-[var(--border)]">
												{fileFormat(track.name)}
											</span>
											<span className="text-[11px] text-[var(--text-muted)] tabular-nums">
												{trackDurations[track.name] != null ? formatTime(trackDurations[track.name]) : "—"}
											</span>
										</div>
									</div>
								</motion.button>
							);
						})}
					</div>
				)}
			</PageShell>

			{/* ── Animated Fixed Player Bar ──────────────────────────────── */}
			<AnimatePresence>
				{hasPlayer && (
					<motion.div
						initial={{ y: 96, opacity: 0 }}
						animate={{ y: 0, opacity: 1 }}
						exit={{ y: 96, opacity: 0 }}
						transition={{ type: "spring", stiffness: 320, damping: 28 }}
						className="fixed bottom-0 left-0 right-0 z-[var(--z-nav)] bg-[var(--surface-elevated)] backdrop-blur-xl border-t border-[var(--border)] shadow-[0_-4px_24px_rgba(0,0,0,0.12)]">
						{/* Progress bar */}
						<div className="flex items-center gap-2 px-4 pt-3 pb-1">
							<span className="text-[11px] tabular-nums text-[var(--text-muted)] w-9 text-right shrink-0">
								{formatTime(currentTime)}
							</span>
							<RangeInput
								value={currentTime}
								min={0}
								max={duration || 1}
								step={0.1}
								className="flex-1"
								onSeekStart={handleSeekStart}
								onChange={handleSeekChange}
								onSeekEnd={handleSeekEnd}
							/>
							<span className="text-[11px] tabular-nums text-[var(--text-muted)] w-9 shrink-0">
								{formatTime(duration)}
							</span>
						</div>

						{/* Controls row */}
						<div className="flex items-center px-4 pb-4 gap-2">
							<div className="flex items-center gap-1.5 flex-1 min-w-0">
								<Music size={13} className="text-[var(--text-muted)] shrink-0" />
								<span className="text-sm font-bold text-[var(--text)] truncate">
									{friendlyName(tracks[playingIdx]?.name || "")}
								</span>
							</div>

							<div className="flex items-center gap-1 shrink-0">
								<button
									type="button"
									onClick={handlePrev}
									title={t("audio.prev")}
									className="w-8 h-8 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-tint)] transition-colors">
									<SkipBack size={16} />
								</button>
								<motion.button
									type="button"
									whileTap={{ scale: 0.92 }}
									onClick={handleTogglePlay}
									className="w-10 h-10 flex items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors shadow-sm">
									{isPlaying ? <Pause size={18} /> : <Play size={18} />}
								</motion.button>
								<button
									type="button"
									onClick={handleNext}
									title={t("audio.next")}
									className="w-8 h-8 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-tint)] transition-colors">
									<SkipForward size={16} />
								</button>
							</div>

							<div className="flex items-center gap-1.5 flex-1 justify-end min-w-0">
								<button
									type="button"
									onClick={handleLoopToggle}
									title={t("audio.loop")}
									className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors ${
										loop
											? "text-[var(--accent)] bg-[var(--accent-soft)]"
											: "text-[var(--text-muted)] opacity-50 hover:opacity-80"
									}`}>
									<Repeat size={14} />
								</button>
								<button
									type="button"
									onClick={handleMuteToggle}
									title={t("audio.volume")}
									className="w-7 h-7 flex items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-tint)] transition-colors shrink-0">
									{volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
								</button>
								<RangeInput
									value={volume}
									min={0}
									max={1}
									step={0.02}
									className="w-16 sm:w-24 shrink-0"
									onChange={handleVolumeChange}
								/>
							</div>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
}
