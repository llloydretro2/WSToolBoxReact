import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Pause, Play, RotateCcw, FlipVertical2, ArrowLeftRight, Volume2, VolumeX } from "lucide-react";
import { useLocale } from "../contexts/LocaleContext";
import { Button, Modal } from "../components/ui";
import { toolSoundFx } from "../utils/toolSoundFx.js";

const formatTime = (ms) => {
	const totalSec = Math.floor(Math.max(0, ms) / 1000);
	const h = Math.floor(totalSec / 3600);
	const m = Math.floor((totalSec % 3600) / 60);
	const s = totalSec % 60;
	if (h > 0) {
		return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
	}
	return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

export default function ChessClockV2() {
	const { t } = useLocale();
	const [side, setSide] = useState(1);
	const [isRunning, setIsRunning] = useState(false);
	const [p1Ms, setP1Ms] = useState(0);
	const [p2Ms, setP2Ms] = useState(0);
	const [p1Moves, setP1Moves] = useState(0);
	const [p2Moves, setP2Moves] = useState(0);
	const [flippedTop, setFlippedTop] = useState(false);
	const [showReset, setShowReset] = useState(false);
	const [muted, setMuted] = useState(() => toolSoundFx.isMuted());
	const [ripple, setRipple] = useState({ side: null, key: 0 });

	const lastTickRef = useRef(null);
	const sideRef = useRef(side);
	const runningRef = useRef(isRunning);
	sideRef.current = side;
	runningRef.current = isRunning;

	// Restore from localStorage (supports legacy p1Seconds/p2Seconds format)
	useEffect(() => {
		const unsub = toolSoundFx.subscribe(setMuted);
		try {
			const saved = localStorage.getItem("chessclock");
			if (saved) {
				const d = JSON.parse(saved);
				if (typeof d.p1Ms === "number") setP1Ms(d.p1Ms);
				else if (typeof d.p1Seconds === "number") setP1Ms(d.p1Seconds * 1000);
				if (typeof d.p2Ms === "number") setP2Ms(d.p2Ms);
				else if (typeof d.p2Seconds === "number") setP2Ms(d.p2Seconds * 1000);
				if (typeof d.p1Moves === "number") setP1Moves(d.p1Moves);
				if (typeof d.p2Moves === "number") setP2Moves(d.p2Moves);
				if (d.side === 1 || d.side === 2) setSide(d.side);
				if (typeof d.flippedTop === "boolean") setFlippedTop(d.flippedTop);
				// Restore paused on reload to avoid surprising silent runaway clocks
			}
		} catch { /* ignore storage errors */ }
		return unsub;
	}, []);

	// High-precision delta timer
	useEffect(() => {
		if (!isRunning) {
			lastTickRef.current = null;
			return;
		}
		lastTickRef.current = performance.now();
		const id = setInterval(() => {
			const now = performance.now();
			const delta = Math.max(0, now - (lastTickRef.current ?? now));
			lastTickRef.current = now;
			if (sideRef.current === 1) setP1Ms((v) => v + delta);
			else setP2Ms((v) => v + delta);
		}, 100);
		return () => clearInterval(id);
	}, [isRunning]);

	// Persist state
	useEffect(() => {
		try {
			localStorage.setItem(
				"chessclock",
				JSON.stringify({
					p1Ms: Math.round(p1Ms),
					p2Ms: Math.round(p2Ms),
					p1Moves,
					p2Moves,
					side,
					flippedTop,
				})
			);
		} catch { /* ignore storage errors */ }
	}, [p1Ms, p2Ms, p1Moves, p2Moves, side, flippedTop]);

	const triggerRipple = (target) => {
		setRipple((r) => ({ side: target, key: r.key + 1 }));
	};

	// Real chess-clock behavior: tap YOUR panel to end your turn and start opponent's clock.
	const tapPanel = useCallback((pressedSide) => {
		const other = pressedSide === 1 ? 2 : 1;
		if (runningRef.current) {
			// Only the active player's panel switches turns
			if (sideRef.current !== pressedSide) return;
			const now = performance.now();
			const delta = Math.max(0, now - (lastTickRef.current ?? now));
			lastTickRef.current = now;
			if (pressedSide === 1) {
				setP1Ms((v) => v + delta);
				setP1Moves((m) => m + 1);
			} else {
				setP2Ms((v) => v + delta);
				setP2Moves((m) => m + 1);
			}
			setSide(other);
			triggerRipple(pressedSide);
			toolSoundFx.playClockTap(other);
		} else {
			// Idle or paused: tapping your side starts the opponent's clock
			setSide(other);
			setIsRunning(true);
			triggerRipple(pressedSide);
			toolSoundFx.playClockTap(other);
		}
	}, []);

	const switchTurn = useCallback(() => {
		if (!runningRef.current) {
			setIsRunning(true);
			toolSoundFx.playClockTap(sideRef.current);
			return;
		}
		tapPanel(sideRef.current);
	}, [tapPanel]);

	const togglePause = useCallback(() => {
		setIsRunning((prev) => {
			if (prev) toolSoundFx.playClockPause();
			else toolSoundFx.playClockTap(sideRef.current);
			return !prev;
		});
	}, []);

	// Keyboard shortcuts: Space = switch/start, P = pause/resume
	useEffect(() => {
		const onKeyDown = (e) => {
			if (showReset) return;
			const tag = document.activeElement?.tagName;
			if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
			if (e.code === "Space") {
				e.preventDefault();
				switchTurn();
			} else if (e.key === "p" || e.key === "P") {
				e.preventDefault();
				togglePause();
			}
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [showReset, switchTurn, togglePause]);

	const confirmReset = () => {
		setIsRunning(false);
		setSide(1);
		setP1Ms(0);
		setP2Ms(0);
		setP1Moves(0);
		setP2Moves(0);
		setShowReset(false);
		lastTickRef.current = null;
		try {
			localStorage.removeItem("chessclock");
		} catch { /* ignore */ }
	};

	const totalMs = p1Ms + p2Ms;
	const p1Share = totalMs > 0 ? (p1Ms / totalMs) * 100 : 50;
	const hasStarted = totalMs > 0 || p1Moves > 0 || p2Moves > 0;

	const renderPlayerPanel = (id) => {
		const isActive = isRunning && side === id;
		const isWaiting = isRunning && side !== id;
		const ms = id === 1 ? p1Ms : p2Ms;
		const moves = id === 1 ? p1Moves : p2Moves;
		const shouldFlip = id === 1 && flippedTop;
		const isRippleHere = ripple.side === id;

		return (
			<motion.button
				type="button"
				layout
				transition={{ type: "spring", stiffness: 260, damping: 28 }}
				whileTap={isWaiting ? undefined : { scale: 0.982 }}
				onClick={() => tapPanel(id)}
				aria-disabled={isWaiting}
				className={`relative overflow-hidden flex flex-col items-center justify-center gap-3 rounded-2xl border backdrop-blur-md select-none transition-colors duration-200 ${
					isActive
						? "flex-[1.25] border-[var(--accent)] bg-[var(--accent-soft)] shadow-md cursor-pointer"
						: isWaiting
							? "flex-[0.82] border-[var(--border)] bg-[var(--surface)] opacity-75 cursor-default"
							: "flex-1 border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] cursor-pointer"
				}`}
				style={{ minHeight: isActive ? "36vh" : "28vh" }}>
				{/* Expanding tap ripple */}
				<AnimatePresence>
					{isRippleHere && ripple.key > 0 && (
						<motion.span
							key={ripple.key}
							initial={{ scale: 0, opacity: 0.45 }}
							animate={{ scale: 2.6, opacity: 0 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.55, ease: "easeOut" }}
							className="absolute w-40 h-40 rounded-full pointer-events-none"
							style={{ backgroundColor: "var(--accent)" }}
						/>
					)}
				</AnimatePresence>

				{/* Active side accent stripe */}
				{isActive && (
					<motion.div
						layoutId="clock-active-bar"
						className="absolute left-0 top-6 bottom-6 w-1.5 rounded-r-full bg-[var(--accent)]"
					/>
				)}

				<div
					className="relative z-10 flex flex-col items-center gap-2 transition-transform duration-300"
					style={{ transform: shouldFlip ? "rotate(180deg)" : "rotate(0deg)" }}>
					<div className="flex items-center gap-2">
						<span className={`text-xs font-black tracking-widest uppercase ${
							isActive ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
						}`}>
							{t("chessClock.playerLabel", { index: id })}
						</span>
						<span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--surface-tint)] border border-[var(--border)] text-[var(--text-secondary)] tabular-nums">
							{t("chessClock.moves", { count: moves })}
						</span>
					</div>

					<span
						className={`font-black tabular-nums leading-none transition-colors duration-200 ${
							isActive ? "text-[var(--text)]" : "text-[var(--text-secondary)]"
						}`}
						style={{ fontSize: isActive ? "clamp(3.3rem, 11vw, 5.4rem)" : "clamp(2.6rem, 8.5vw, 4rem)" }}>
						{formatTime(ms)}
					</span>

					{isActive ? (
						<span className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent)]">
							<span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
							{t("chessClock.activeChip")}
						</span>
					) : isWaiting ? (
						<span className="text-[11px] font-bold text-[var(--text-muted)]">
							{t("chessClock.waitingHint")}
						</span>
					) : (
						<span className="text-[11px] text-[var(--text-muted)]">
							{t("chessClock.playerHint")}
						</span>
					)}
				</div>
			</motion.button>
		);
	};

	return (
		<div
			className="max-w-lg mx-auto px-4 sm:px-6 py-5 flex flex-col gap-3"
			style={{ minHeight: "calc(100dvh - 72px)" }}>
			{/* Header */}
			<div className="flex items-start justify-between gap-3">
				<div>
					<h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text)] leading-none mb-1">
						{t("chessClock.title")}
					</h1>
					<p className="text-xs text-[var(--text-secondary)]">{t("chessClock.subtitle")}</p>
				</div>
				<div className="flex items-center gap-1.5 shrink-0">
					<button
						type="button"
						onClick={() => setFlippedTop((v) => !v)}
						title={t("chessClock.flipTop")}
						aria-label={t("chessClock.flipTop")}
						className={`p-2 rounded-full border transition-colors ${
							flippedTop
								? "bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]"
								: "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--accent)]"
						}`}>
						<FlipVertical2 size={15} />
					</button>
					<button
						type="button"
						onClick={() => toolSoundFx.setMuted(!muted)}
						title={muted ? t("tools.soundOn") : t("tools.soundOff")}
						aria-label={muted ? t("tools.soundOn") : t("tools.soundOff")}
						className="p-2 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors">
						{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
					</button>
				</div>
			</div>

			{/* Player 1 */}
			{renderPlayerPanel(1)}

			{/* Center Match Total Bar + Controls */}
			<div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] backdrop-blur-md px-3.5 py-2.5 flex flex-col gap-2">
				<div className="flex items-center gap-2 flex-wrap">
					<div className="flex flex-col">
						<span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
							{t("chessClock.matchTotalLabel")}
						</span>
						<span className="text-lg font-black tabular-nums text-[var(--text)] leading-tight">
							{formatTime(totalMs)}
						</span>
					</div>

					<div className="flex-1" />

					<Button variant="secondary" size="sm" onClick={switchTurn} title={t("chessClock.switchButton")}>
						<ArrowLeftRight size={13} />
						<span className="hidden sm:inline">{t("chessClock.switchButton")}</span>
					</Button>
					<Button variant="primary" size="sm" onClick={togglePause} disabled={!hasStarted && !isRunning}>
						{isRunning ? <Pause size={13} /> : <Play size={13} />}
						{isRunning ? t("chessClock.pauseButton") : t("chessClock.resumeButton")}
					</Button>
					<Button variant="secondary" size="sm" onClick={() => setShowReset(true)} aria-label={t("chessClock.resetButton")}>
						<RotateCcw size={13} />
					</Button>
				</div>

				{/* Time share proportion bar */}
				<div className="h-1.5 w-full rounded-full overflow-hidden flex bg-[var(--surface-tint)]">
					<div
						className="h-full bg-[var(--accent)] transition-all duration-200"
						style={{ width: `${p1Share}%` }}
					/>
					<div
						className="h-full bg-[var(--text-muted)]/40 transition-all duration-200"
						style={{ width: `${100 - p1Share}%` }}
					/>
				</div>
			</div>

			{/* Player 2 */}
			{renderPlayerPanel(2)}

			{/* Reset confirmation modal */}
			<Modal
				open={showReset}
				onClose={() => setShowReset(false)}
				size="sm"
				panelClassName="p-6 flex flex-col gap-4">
				<div>
					<p className="text-base font-bold text-[var(--text)] mb-1">
						{t("chessClock.dialogTitle")}
					</p>
					<p className="text-sm text-[var(--text-secondary)]">
						{t("chessClock.dialogBody")}
					</p>
				</div>
				<div className="flex gap-2 justify-end">
					<Button variant="ghost" size="sm" onClick={() => setShowReset(false)}>
						{t("chessClock.dialogCancel")}
					</Button>
					<Button variant="danger" size="sm" onClick={confirmReset}>
						{t("chessClock.dialogConfirm")}
					</Button>
				</div>
			</Modal>
		</div>
	);
}
