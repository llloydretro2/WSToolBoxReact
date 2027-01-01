import React, { useState, useEffect } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useLocale } from "../contexts/LocaleContext";
import { Button, Modal } from "../components/ui";

const formatTime = (seconds) => {
	const m = Math.floor(seconds / 60);
	const s = seconds % 60;
	return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

export default function ChessClockV2() {
	const { t } = useLocale();
	const [side, setSide] = useState(1);
	const [isRunning, setIsRunning] = useState(false);
	const [p1Seconds, setP1Seconds] = useState(0);
	const [p2Seconds, setP2Seconds] = useState(0);
	const [showReset, setShowReset] = useState(false);

	// Restore from localStorage
	useEffect(() => {
		try {
			const saved = localStorage.getItem("chessclock");
			if (!saved) return;
			const d = JSON.parse(saved);
			if (typeof d.p1Seconds === "number") setP1Seconds(d.p1Seconds);
			if (typeof d.p2Seconds === "number") setP2Seconds(d.p2Seconds);
			if (d.side === 1 || d.side === 2) setSide(d.side);
			if (typeof d.isRunning === "boolean") setIsRunning(d.isRunning);
		} catch { /* localStorage not available */ }
	}, []);

	// Tick
	useEffect(() => {
		if (!isRunning) return;
		const id = setInterval(() => {
			if (side === 1) setP1Seconds((v) => v + 1);
			else setP2Seconds((v) => v + 1);
		}, 1000);
		return () => clearInterval(id);
	}, [isRunning, side]);

	// Persist
	useEffect(() => {
		localStorage.setItem("chessclock", JSON.stringify({ p1Seconds, p2Seconds, side, isRunning }));
	}, [p1Seconds, p2Seconds, side, isRunning]);

	const tap = (targetSide) => {
		setSide(targetSide);
		setIsRunning(true);
	};

	const togglePause = (e) => {
		e.stopPropagation();
		setIsRunning((v) => !v);
	};

	const confirmReset = () => {
		setIsRunning(false);
		setSide(1);
		setP1Seconds(0);
		setP2Seconds(0);
		setShowReset(false);
		localStorage.removeItem("chessclock");
	};

	const total = formatTime(p1Seconds + p2Seconds);

	// eslint-disable-next-line react/prop-types
	const PlayerPanel = ({ id }) => {
		const isActive = isRunning && side === id;
		const time = formatTime(id === 1 ? p1Seconds : p2Seconds);

		return (
			<button
				type="button"
				onClick={() => tap(id)}
				className={`flex-1 flex flex-col items-center justify-center gap-3 rounded-2xl
				            border backdrop-blur-md transition-all duration-200 select-none cursor-pointer relative
				            ${isActive
				              ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm"
				              : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-elevated)]"
				            }`}
				style={{ minHeight: "36vh" }}
			>
				{/* Active indicator bar */}
				{isActive && (
					<div className="absolute left-0 top-6 bottom-6 w-1 rounded-full bg-[var(--accent)]" />
				)}

				<span className={`text-xs font-black tracking-widest uppercase ${
					isActive ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
				}`}>
					{t("chessClock.playerLabel", { index: id })}
				</span>

				<span className={`font-black tabular-nums leading-none transition-colors duration-200 ${
					isActive ? "text-[var(--text)]" : "text-[var(--text-secondary)]"
				}`} style={{ fontSize: "clamp(3rem, 10vw, 5rem)" }}>
					{time}
				</span>

				{isActive ? (
					<span className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent)]">
						<span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
						计时中
					</span>
				) : (
					<span className="text-[11px] text-[var(--text-muted)]">
						{t("chessClock.playerHint")}
					</span>
				)}
			</button>
		);
	};

	return (
		<div className="max-w-lg mx-auto px-4 sm:px-6 py-6 flex flex-col gap-3" style={{ minHeight: "calc(100dvh - 72px)" }}>

			{/* Title */}
			<div className="mb-2">
				<h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text)] leading-none mb-1">
					{t("chessClock.title")}
				</h1>
				<p className="text-xs text-[var(--text-secondary)]">{t("chessClock.subtitle")}</p>
			</div>

			{/* Player 1 */}
			<PlayerPanel id={1} />

			{/* Controls */}
			<div className="flex items-center gap-2 py-1">
				<span className="text-xs font-bold text-[var(--text-muted)]">
					{t("chessClock.totalTime", { time: total })}
				</span>
				<div className="flex-1" />
				<Button variant="primary" size="sm" onClick={togglePause}>
					{isRunning ? <Pause size={13} /> : <Play size={13} />}
					{isRunning ? t("chessClock.pauseButton") : t("chessClock.resumeButton")}
				</Button>
				<Button variant="secondary" size="sm" onClick={() => setShowReset(true)}>
					<RotateCcw size={13} />
					{t("chessClock.resetButton")}
				</Button>
			</div>

			{/* Player 2 */}
			<PlayerPanel id={2} />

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
