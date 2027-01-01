import React, { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { AnimatePresence, motion } from "framer-motion";
import {
	Check,
	Minus,
	RotateCcw,
	Shuffle,
	Undo2,
	Volume2,
	VolumeX,
} from "lucide-react";
import { useLocale } from "../contexts/LocaleContext";
import wsCardBack from "../assets/ws_cardback.webp";
import { soundFx } from "../utils/wsSimulator/soundFx.js";
import { TIER } from "../utils/wsSimulator/rarityTiers.js";

const TARGET_SUM = 50;
const MUTE_KEY = "shuffle:muted";

function generateRandomPiles() {
	const count = Math.floor(Math.random() * 5) + 6; // 6–10 piles
	const nums = Array.from({ length: count }, () => 1);
	let currentSum = count;
	while (currentSum < TARGET_SUM) {
		nums[Math.floor(Math.random() * count)] += 1;
		currentSum += 1;
	}
	return nums;
}

function PileStack({
	index,
	value,
	initialValue,
	dealRunId,
	peelSeq,
	onTap,
	doneLabel,
	captionLabel,
}) {
	const isEmpty = value === 0;
	const visibleLayers = Math.min(value, 10);
	const fillPct = initialValue > 0 ? Math.min(100, (value / initialValue) * 100) : 0;

	return (
		<motion.div
			key={`${dealRunId}-${index}`}
			initial={{ opacity: 0, y: 26, scale: 0.88, rotate: index % 2 === 0 ? -4 : 4 }}
			animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
			transition={{
				type: "spring",
				stiffness: 240,
				damping: 20,
				delay: Math.min(index * 0.045, 0.4),
			}}
			className="flex flex-col items-center">
			{/* Pile Index Label */}
			<div className="w-full flex items-center justify-between px-1 mb-1.5">
				<span className="text-[10px] font-black tracking-widest text-[var(--text-muted)]">
					#{index + 1}
				</span>
				{!isEmpty && (
					<span className="text-[10px] font-bold text-[var(--text-secondary)] tabular-nums">
						{value}
						{captionLabel}
					</span>
				)}
			</div>

			{/* Interactive Card Stack Area */}
			<button
				type="button"
				disabled={isEmpty}
				onClick={onTap}
				className={`group relative w-full box-border pt-7 pb-1 flex items-end justify-center rounded-xl transition-transform duration-150 ${
					isEmpty
						? "cursor-default"
						: "cursor-pointer active:scale-95 hover:-translate-y-1"
				}`}>
				<div
					className="relative w-full box-border"
					style={{ aspectRatio: "265 / 373" }}>
					{isEmpty ? (
						<motion.div
							initial={{ scale: 0.9, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							transition={{ duration: 0.25 }}
							className="w-full h-full box-border rounded-lg border-2 border-dashed border-[var(--border)] bg-[var(--surface-tint)] flex flex-col items-center justify-center gap-1.5 text-[var(--text-muted)]">
							<span className="w-8 h-8 rounded-full bg-[var(--surface-solid)] border border-[var(--border)] flex items-center justify-center">
								<Check size={16} />
							</span>
							<span className="text-[10px] font-bold uppercase tracking-wider">
								{doneLabel}
							</span>
						</motion.div>
					) : (
						<>
							{/* Layered Card Backs (thickness reflects pile height) */}
							{Array.from({ length: visibleLayers }).map((_, layerIdx) => {
								const isTop = layerIdx === visibleLayers - 1;
								const offsetY = layerIdx * 2.5;
								return (
									<div
										key={layerIdx}
										style={{
											transform: `translateY(${-offsetY}px)`,
											zIndex: layerIdx + 1,
										}}
										className={`absolute inset-0 box-border rounded-lg overflow-hidden transition-transform duration-200 ${
											isTop
												? "shadow-lg border border-white/60 group-hover:shadow-xl"
												: "shadow-sm border border-black/25"
										}`}>
										<img
											src={wsCardBack}
											alt=""
											draggable={false}
											className="w-full h-full object-cover select-none block"
										/>
										{isTop && (
											<div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent flex items-center justify-center">
												<motion.span
													key={value}
													initial={{ scale: 1.35, opacity: 0.6 }}
													animate={{ scale: 1, opacity: 1 }}
													transition={{ duration: 0.18, ease: "easeOut" }}
													className="min-w-[44px] h-11 px-2.5 rounded-full bg-slate-950/80 border border-white/35 backdrop-blur-sm text-white text-2xl font-black leading-none flex items-center justify-center shadow-xl tabular-nums">
													{value}
												</motion.span>
											</div>
										)}
									</div>
								);
							})}

							{/* Peel-off flying card ghost */}
							<AnimatePresence>
								{peelSeq > 0 && (
									<motion.div
										key={peelSeq}
										initial={{
											y: -Math.max(0, visibleLayers - 1) * 2.5,
											x: 0,
											rotate: 0,
											opacity: 0.95,
											scale: 1,
										}}
										animate={{
											y: -72,
											x: index % 2 === 0 ? -24 : 24,
											rotate: index % 2 === 0 ? -16 : 16,
											opacity: 0,
											scale: 0.9,
										}}
										exit={{ opacity: 0 }}
										transition={{ duration: 0.34, ease: "easeOut" }}
										style={{ zIndex: 30 }}
										className="pointer-events-none absolute inset-0 box-border rounded-lg overflow-hidden shadow-2xl border border-white/70">
										<img
											src={wsCardBack}
											alt=""
											draggable={false}
											className="w-full h-full object-cover block"
										/>
									</motion.div>
								)}
							</AnimatePresence>
						</>
					)}
				</div>
			</button>

			{/* Mini remaining bar */}
			<div className="w-full h-1.5 rounded-full bg-[var(--card-background)] overflow-hidden mt-2 border border-[var(--border)] box-border">
				<motion.div
					animate={{ width: `${fillPct}%` }}
					transition={{ duration: 0.28, ease: "easeOut" }}
					className="h-full rounded-full"
					style={{
						background: isEmpty
							? "transparent"
							: "linear-gradient(90deg, var(--accent), var(--idol))",
					}}
				/>
			</div>
		</motion.div>
	);
}

PileStack.propTypes = {
	index: PropTypes.number.isRequired,
	value: PropTypes.number.isRequired,
	initialValue: PropTypes.number.isRequired,
	dealRunId: PropTypes.number.isRequired,
	peelSeq: PropTypes.number.isRequired,
	onTap: PropTypes.func.isRequired,
	doneLabel: PropTypes.string.isRequired,
	captionLabel: PropTypes.string.isRequired,
};

export default function RandomShuffle() {
	const { t } = useLocale();
	const [deck, setDeck] = useState([]);
	const [initialDeck, setInitialDeck] = useState([]);
	const [history, setHistory] = useState([]);
	const [generatedCount, setGeneratedCount] = useState(0);
	const [dealRunId, setDealRunId] = useState(0);
	const [spinCount, setSpinCount] = useState(0);
	const [peelSeqs, setPeelSeqs] = useState([]);
	const peelCounterRef = useRef(0);

	const [muted, setMuted] = useState(() => {
		try {
			return localStorage.getItem(MUTE_KEY) === "1";
		} catch {
			return false;
		}
	});

	useEffect(() => {
		soundFx.setMuted(muted);
		try {
			localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
		} catch {
			// Ignore storage errors
		}
	}, [muted]);

	const handleGenerate = () => {
		const nums = generateRandomPiles();
		setDeck(nums);
		setInitialDeck(nums);
		setHistory([]);
		setPeelSeqs(nums.map(() => 0));
		setGeneratedCount((prev) => prev + 1);
		setDealRunId((prev) => prev + 1);
		setSpinCount((prev) => prev + 1);
		soundFx.playBoxOpen();
	};

	const handleReset = () => {
		setDeck([]);
		setInitialDeck([]);
		setHistory([]);
		setPeelSeqs([]);
		setGeneratedCount(0);
	};

	const handleDecreaseAll = () => {
		if (deck.length === 0 || deck.every((v) => v === 0)) return;
		setHistory((prev) => [...prev.slice(-19), deck]);
		const decrementedIndices = deck.map((v) => v > 0);
		setDeck((prev) => prev.map((v) => Math.max(0, v - 1)));
		peelCounterRef.current += 1;
		const nextSeq = peelCounterRef.current;
		setPeelSeqs((prev) =>
			prev.map((seq, i) => (decrementedIndices[i] ? nextSeq : seq))
		);
		soundFx.playCardFlip(TIER.COMMON);
	};

	const handleDecreaseOne = (idx) => {
		if (!deck[idx] || deck[idx] <= 0) return;
		setHistory((prev) => [...prev.slice(-19), deck]);
		setDeck((prev) => prev.map((v, i) => (i === idx ? Math.max(0, v - 1) : v)));
		peelCounterRef.current += 1;
		const nextSeq = peelCounterRef.current;
		setPeelSeqs((prev) => prev.map((seq, i) => (i === idx ? nextSeq : seq)));
		soundFx.playCardFlip(TIER.COMMON);
	};

	const handleUndo = () => {
		if (history.length === 0) return;
		const previous = history[history.length - 1];
		setDeck(previous);
		setHistory((prev) => prev.slice(0, -1));
	};

	const totalSum = useMemo(() => deck.reduce((s, v) => s + v, 0), [deck]);
	const allDealt = deck.length > 0 && totalSum === 0;
	const progressPct = Math.min(100, (totalSum / TARGET_SUM) * 100);

	return (
		<div className="max-w-4xl mx-auto px-4 sm:px-6 pb-10 sm:py-10">
			{/* Header */}
			<div className="flex items-start justify-between gap-4 mb-6">
				<div>
					<h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text)] leading-none mb-2">
						{t("shuffle.title")}
					</h1>
					<p className="text-sm text-[var(--text-secondary)]">
						{t("shuffle.subtitle")}
					</p>
				</div>
				<button
					type="button"
					onClick={() => setMuted((m) => !m)}
					title={muted ? t("simulator.soundOff") : t("simulator.soundOn")}
					className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] backdrop-blur-md text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
					{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
				</button>
			</div>

			{/* Action Toolbar */}
			<div className="flex flex-wrap items-center gap-2 mb-6">
				<button
					type="button"
					onClick={handleGenerate}
					className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold shadow-sm hover:bg-[var(--accent-hover)] active:scale-95 transition-all">
					<motion.span
						animate={{ rotate: spinCount * 180 }}
						transition={{ type: "spring", stiffness: 200, damping: 16 }}
						className="inline-flex">
						<Shuffle size={15} />
					</motion.span>
					{t("shuffle.generateButton")}
				</button>

				{deck.length > 0 && (
					<>
						<button
							type="button"
							disabled={allDealt}
							onClick={handleDecreaseAll}
							className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] backdrop-blur-md text-[var(--text)] text-sm font-bold hover:bg-[var(--surface-tint)] active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
							<Minus size={14} />
							{t("shuffle.decreaseButton")}
						</button>

						{history.length > 0 && (
							<button
								type="button"
								onClick={handleUndo}
								className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] backdrop-blur-md text-[var(--text-secondary)] text-sm font-bold hover:text-[var(--text)] hover:bg-[var(--surface-tint)] active:scale-95 transition-all">
								<Undo2 size={14} />
								{t("shuffle.undoButton")}
							</button>
						)}
					</>
				)}

				<button
					type="button"
					onClick={handleReset}
					className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] backdrop-blur-md text-[var(--text-secondary)] text-sm font-bold hover:text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors ml-auto">
					<RotateCcw size={14} />
					{t("shuffle.clearButton")}
				</button>
			</div>

			{/* Playmat Area */}
			{deck.length > 0 ? (
				<div className="border border-[var(--border)] rounded-2xl overflow-visible bg-[var(--surface)] backdrop-blur-md shadow-sm">
					{/* Playmat Stats & Progress Bar */}
					<div className="px-5 py-3.5 rounded-t-2xl border-b border-[var(--border)] bg-[var(--surface-tint)]">
						<div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
							<div className="flex items-center gap-2.5">
								<span className="text-[11px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
									{t("shuffle.generationRound", { count: generatedCount })}
								</span>
								{allDealt && (
									<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-[var(--accent)] text-[var(--accent-fg)]">
										<Check size={11} />
										{t("shuffle.allDealt")}
									</span>
								)}
							</div>

							<div className="flex items-center gap-4 text-xs">
								<div className="flex items-baseline gap-1">
									<span className="text-base font-black text-[var(--text)] tabular-nums">
										{deck.length}
									</span>
									<span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">
										{t("shuffle.statGroups")}
									</span>
								</div>
								<div className="flex items-baseline gap-1">
									<span className="text-[10px] font-bold text-[var(--text-muted)] uppercase">
										{t("shuffle.remainingLabel")}
									</span>
									<span className="text-base font-black text-[var(--text)] tabular-nums">
										{totalSum}
									</span>
									<span className="text-[10px] font-bold text-[var(--text-muted)] tabular-nums">
										/ {TARGET_SUM}
									</span>
								</div>
							</div>
						</div>

						<div className="w-full h-2 rounded-full bg-[var(--surface-solid)] overflow-hidden border border-[var(--border)] box-border">
							<motion.div
								animate={{ width: `${progressPct}%` }}
								transition={{ duration: 0.35, ease: "easeOut" }}
								className="h-full rounded-full"
								style={{
									background:
										"linear-gradient(90deg, var(--accent), var(--idol))",
								}}
							/>
						</div>
					</div>

					{/* Piles Grid */}
					<div className="p-5 sm:p-6">
						<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 sm:gap-5">
							{deck.map((val, i) => (
								<PileStack
									key={i}
									index={i}
									value={val}
									initialValue={initialDeck[i] ?? val}
									dealRunId={dealRunId}
									peelSeq={peelSeqs[i] ?? 0}
									onTap={() => handleDecreaseOne(i)}
									doneLabel={t("shuffle.pileDone")}
									captionLabel={t("shuffle.cardCaption")}
								/>
							))}
						</div>

						{!allDealt && (
							<p className="mt-5 text-center text-[11px] font-bold text-[var(--text-muted)]">
								{t("shuffle.pileHint")}
							</p>
						)}
					</div>
				</div>
			) : (
				/* Interactive Fanned Deck Empty State */
				<button
					type="button"
					onClick={handleGenerate}
					className="group w-full border border-[var(--border)] rounded-2xl bg-[var(--surface)] backdrop-blur-md py-14 sm:py-16 px-4 flex flex-col items-center gap-6 hover:border-[var(--border-strong)] hover:shadow-md transition-all cursor-pointer">
					<div className="relative w-40 h-44 flex items-center justify-center">
						<motion.div
							animate={{ y: [0, -4, 0] }}
							transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
							className="relative w-24"
							style={{ aspectRatio: "265 / 373" }}>
							<img
								src={wsCardBack}
								alt=""
								draggable={false}
								className="absolute inset-0 w-full h-full object-cover rounded-lg shadow-md border border-white/50 -rotate-12 -translate-x-5 group-hover:-rotate-[18deg] group-hover:-translate-x-7 transition-transform duration-300 block"
							/>
							<img
								src={wsCardBack}
								alt=""
								draggable={false}
								className="absolute inset-0 w-full h-full object-cover rounded-lg shadow-md border border-white/50 rotate-12 translate-x-5 group-hover:rotate-[18deg] group-hover:translate-x-7 transition-transform duration-300 block"
							/>
							<img
								src={wsCardBack}
								alt=""
								draggable={false}
								className="relative z-10 w-full h-full object-cover rounded-lg shadow-xl border border-white/70 group-hover:-translate-y-2 transition-transform duration-300 block"
							/>
						</motion.div>
					</div>

					<div className="flex flex-col items-center gap-1.5">
						<p className="text-base font-black text-[var(--text)]">
							{t("shuffle.summaryEmpty")}
						</p>
						<p className="text-sm text-[var(--text-secondary)]">
							{t("shuffle.emptyHint")}
						</p>
					</div>
				</button>
			)}
		</div>
	);
}
