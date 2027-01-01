import { useState, useEffect, useMemo, useRef } from "react";
import PropTypes from "prop-types";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, RotateCcw, Dices, Trash2, Volume2, VolumeX, Sparkles } from "lucide-react";
import { useLocale } from "../contexts/LocaleContext";
import { PageShell, Panel, Button, SectionEyebrow } from "../components/ui";
import { toolSoundFx } from "../utils/toolSoundFx.js";

const PRESET_SIDES = [4, 6, 8, 10, 12, 20, 100];
const QUICK_ROLLS = [
	{ key: "d6", label: "D6", sides: 6, count: 1 },
	{ key: "2d6", label: "2D6", sides: 6, count: 2 },
	{ key: "d20", label: "D20", sides: 20, count: 1 },
	{ key: "d100", label: "D100", sides: 100, count: 1 },
];

const D6_PIPS = {
	1: [[50, 50]],
	2: [[28, 28], [72, 72]],
	3: [[28, 28], [50, 50], [72, 72]],
	4: [[28, 28], [72, 28], [28, 72], [72, 72]],
	5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
	6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

let uidCounter = 1;
const nextId = () => `dg-${Date.now().toString(36)}-${uidCounter++}`;

const ensureGroupIds = (list) =>
	Array.isArray(list) && list.length > 0
		? list.map((g) => ({
			id: g.id || nextId(),
			sides: Math.max(2, Number(g.sides) || 6),
			count: Math.min(20, Math.max(1, Number(g.count) || 1)),
		}))
		: [{ id: nextId(), sides: 6, count: 1 }];

function Stepper({ value, onChange, min, max, label }) {
	return (
		<div className="flex flex-col items-center gap-1">
			<span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wide">
				{label}
			</span>
			<div className="flex items-center border border-[var(--border)] rounded-lg overflow-hidden bg-[var(--surface-solid)]/60">
				<button
					type="button"
					onClick={() => onChange(Math.max(min, value - 1))}
					className="w-8 h-8 flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-tint)] transition-colors text-lg font-bold">
					−
				</button>
				<span className="w-10 text-center text-sm font-black text-[var(--text)] tabular-nums">
					{value}
				</span>
				<button
					type="button"
					onClick={() => onChange(max ? Math.min(max, value + 1) : value + 1)}
					className="w-8 h-8 flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-tint)] transition-colors text-lg font-bold">
					+
				</button>
			</div>
		</div>
	);
}

Stepper.propTypes = {
	value: PropTypes.number.isRequired,
	onChange: PropTypes.func.isRequired,
	min: PropTypes.number,
	max: PropTypes.number,
	label: PropTypes.string,
};

function DieFace({ value, sides, rolling, delayIdx }) {
	const isCrit = !rolling && sides >= 4 && value === sides;
	const isFumble = !rolling && sides >= 4 && value === 1;
	const isD6 = sides === 6 && value >= 1 && value <= 6;

	const borderColor = isCrit
		? "var(--accent)"
		: isFumble
			? "var(--danger)"
			: "var(--border-strong)";

	const renderPolyPath = () => {
		if (sides === 4) return <polygon points="32,6 58,54 6,54" />;
		if (sides === 8) return <polygon points="32,4 58,32 32,60 6,32" />;
		if (sides === 10 || sides === 100) return <polygon points="32,4 56,22 48,56 16,56 8,22" />;
		if (sides === 12 || sides === 20) return <polygon points="32,4 56,18 56,46 32,60 8,46 8,18" />;
		return <circle cx="32" cy="32" r="26" />;
	};

	return (
		<motion.div
			initial={{ scale: 0.72, rotate: -14, y: -12, opacity: 0.8 }}
			animate={
				rolling
					? {
						rotate: [0, 14, -18, 12, -8, 0],
						y: [0, -10, 2, -6, 0],
						scale: [1, 1.08, 0.94, 1.04, 1],
					}
					: isCrit
						? { scale: [1, 1.18, 1], rotate: [0, -6, 6, 0], y: 0, opacity: 1 }
						: isFumble
							? { x: [0, -5, 5, -3, 3, 0], scale: 1, rotate: 0, y: 0, opacity: 1 }
							: { scale: 1, rotate: 0, y: 0, opacity: 1 }
			}
			transition={
				rolling
					? { duration: 0.48, repeat: Infinity, ease: "easeInOut", delay: delayIdx * 0.03 }
					: { type: "spring", stiffness: 380, damping: 20, delay: Math.min(delayIdx * 0.035, 0.24) }
			}
			className="relative w-14 h-14 flex items-center justify-center select-none"
			style={isCrit ? { filter: "drop-shadow(0 0 10px color-mix(in srgb, var(--accent) 55%, transparent))" } : undefined}>
			{isD6 ? (
				<div
					className={`w-13 h-13 rounded-2xl border-2 shadow-sm relative flex items-center justify-center transition-colors ${
						isCrit
							? "bg-[var(--accent-soft)] border-[var(--accent)]"
							: isFumble
								? "bg-[var(--danger-tint)] border-[var(--danger)]"
								: "bg-[var(--surface-solid)] border-[var(--border-strong)]"
					}`}
					style={{ width: 52, height: 52 }}>
					<svg viewBox="0 0 100 100" className="w-full h-full">
						{D6_PIPS[value].map(([cx, cy], idx) => (
							<circle
								key={idx}
								cx={cx}
								cy={cy}
								r={value === 1 ? 14 : 9.5}
								fill={value === 1 ? "var(--danger)" : isCrit ? "var(--accent)" : "var(--text)"}
							/>
						))}
					</svg>
				</div>
			) : (
				<div className="relative w-14 h-14 flex items-center justify-center">
					<svg viewBox="0 0 64 64" className="w-full h-full">
						<g
							fill={
								isCrit
									? "var(--accent-soft)"
									: isFumble
										? "var(--danger-tint)"
										: "var(--surface-solid)"
							}
							stroke={borderColor}
							strokeWidth="2.5"
							strokeLinejoin="round">
							{renderPolyPath()}
						</g>
					</svg>
					<span
						className={`absolute font-black tabular-nums leading-none ${
							value >= 100 ? "text-xs" : "text-base"
						} ${isCrit ? "text-[var(--accent)]" : isFumble ? "text-[var(--danger-strong)]" : "text-[var(--text)]"} ${
							sides === 4 ? "translate-y-1.5" : ""
						}`}>
						{value}
					</span>
				</div>
			)}

			{isCrit && (
				<span className="absolute -top-1.5 -right-1.5 px-1 py-0.5 rounded bg-[var(--accent)] text-[var(--accent-fg)] text-[8px] font-black leading-none flex items-center gap-0.5 shadow-sm">
					<Sparkles size={8} />
					MAX
				</span>
			)}
		</motion.div>
	);
}

DieFace.propTypes = {
	value: PropTypes.number.isRequired,
	sides: PropTypes.number.isRequired,
	rolling: PropTypes.bool.isRequired,
	delayIdx: PropTypes.number.isRequired,
};

function DiceRow({ input, index, onChange, onRollOne, onRemove, canRemove, rolling, t }) {
	return (
		<Panel variant="surface" padding="sm" className="flex flex-col gap-3">
			<div className="flex items-center justify-between gap-2">
				<SectionEyebrow>
					{t("dice.groupLabel", { index: index + 1, sides: input.sides })}
				</SectionEyebrow>
				<div className="flex items-center gap-1.5">
					<button
						type="button"
						disabled={rolling}
						onClick={onRollOne}
						title={t("dice.rollGroup")}
						className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface-tint)] text-[11px] font-bold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-40 transition-colors">
						<Dices size={12} />
						{t("dice.rollGroup")}
					</button>
					{canRemove && (
						<button
							type="button"
							onClick={onRemove}
							className="p-1 text-[var(--text-muted)] hover:text-[var(--danger-strong)] transition-colors">
							<Trash2 size={14} />
						</button>
					)}
				</div>
			</div>

			{/* Preset sides */}
			<div className="flex flex-wrap gap-1.5">
				{PRESET_SIDES.map((s) => (
					<button
						key={s}
						type="button"
						onClick={() => onChange("sides", s)}
						className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
							input.sides === s
								? "bg-[var(--accent)] text-[var(--accent-fg)] border border-transparent"
								: "border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
						}`}>
						D{s}
					</button>
				))}
			</div>

			{/* Steppers */}
			<div className="flex gap-6 justify-center">
				<Stepper
					label={t("dice.labelFaces")}
					value={input.sides}
					onChange={(v) => onChange("sides", v)}
					min={2}
				/>
				<Stepper
					label={t("dice.labelCount")}
					value={input.count}
					onChange={(v) => onChange("count", v)}
					min={1}
					max={20}
				/>
			</div>
		</Panel>
	);
}

DiceRow.propTypes = {
	input: PropTypes.shape({
		id: PropTypes.string.isRequired,
		sides: PropTypes.number.isRequired,
		count: PropTypes.number.isRequired,
	}).isRequired,
	index: PropTypes.number.isRequired,
	onChange: PropTypes.func.isRequired,
	onRollOne: PropTypes.func.isRequired,
	onRemove: PropTypes.func.isRequired,
	canRemove: PropTypes.bool.isRequired,
	rolling: PropTypes.bool.isRequired,
	t: PropTypes.func.isRequired,
};

export default function DiceV2() {
	const { t } = useLocale();
	const [diceInputs, setDiceInputs] = useState([{ id: nextId(), sides: 6, count: 1 }]);
	const [resultGroups, setResultGroups] = useState([]); // [{ id, label?, sides, rolls }]
	const [displayGroups, setDisplayGroups] = useState([]);
	const [rolling, setRolling] = useState(false);
	const [rollSeq, setRollSeq] = useState(0);
	const [history, setHistory] = useState([]); // [{ id, label, total, rolls }]
	const [muted, setMuted] = useState(() => toolSoundFx.isMuted());

	const scrambleTimerRef = useRef(null);
	const settleTimerRef = useRef(null);

	useEffect(() => {
		const unsub = toolSoundFx.subscribe(setMuted);
		try {
			const savedInputs = localStorage.getItem("diceInputs");
			const savedResults = localStorage.getItem("diceResults");
			if (savedInputs) {
				const parsed = ensureGroupIds(JSON.parse(savedInputs));
				setDiceInputs(parsed);
				if (savedResults) {
					const rawRes = JSON.parse(savedResults);
					if (Array.isArray(rawRes) && rawRes.length > 0) {
						if (Array.isArray(rawRes[0])) {
							// Migrate legacy 2D array results
							const migrated = rawRes.map((rolls, i) => ({
								id: parsed[i]?.id || nextId(),
								sides: parsed[i]?.sides || 6,
								rolls,
							}));
							setResultGroups(migrated);
							setDisplayGroups(migrated);
						} else {
							setResultGroups(rawRes);
							setDisplayGroups(rawRes);
						}
					}
				}
			}
		} catch { /* ignore corrupt storage */ }
		return () => {
			unsub();
			if (scrambleTimerRef.current) clearInterval(scrambleTimerRef.current);
			if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
		};
	}, []);

	const save = (inputs, res) => {
		try {
			localStorage.setItem("diceInputs", JSON.stringify(inputs));
			if (res !== undefined) localStorage.setItem("diceResults", JSON.stringify(res));
		} catch { /* ignore storage errors */ }
	};

	const triggerAnimatedRoll = (targets, historyLabel) => {
		if (rolling) return;
		if (scrambleTimerRef.current) clearInterval(scrambleTimerRef.current);
		if (settleTimerRef.current) clearTimeout(settleTimerRef.current);

		const finalGroups = targets.map((g) => {
			const c = Math.max(1, g.count || 1);
			const s = Math.max(2, g.sides || 6);
			return {
				id: g.id,
				label: g.label || null,
				sides: s,
				rolls: Array.from({ length: c }, () => Math.floor(Math.random() * s) + 1),
			};
		});

		setRolling(true);
		setRollSeq((n) => n + 1);
		toolSoundFx.playDiceShake();

		const makeScramble = () =>
			finalGroups.map((g) => ({
				...g,
				rolls: g.rolls.map(() => Math.floor(Math.random() * g.sides) + 1),
			}));

		setDisplayGroups(makeScramble());
		scrambleTimerRef.current = setInterval(() => {
			setDisplayGroups(makeScramble());
		}, 58);

		settleTimerRef.current = setTimeout(() => {
			if (scrambleTimerRef.current) clearInterval(scrambleTimerRef.current);
			setRolling(false);
			setResultGroups(finalGroups);
			setDisplayGroups(finalGroups);

			const isCrit = finalGroups.some((g) => g.sides >= 4 && g.rolls.some((v) => v === g.sides));
			const isFumble = !isCrit && finalGroups.every((g) => g.sides >= 4 && g.rolls.some((v) => v === 1));
			toolSoundFx.playDiceLand({ isCrit, isFumble });

			const flatRolls = finalGroups.flatMap((g) => g.rolls);
			const totalSum = flatRolls.reduce((a, b) => a + b, 0);
			setHistory((prev) => [
				{ id: nextId(), label: historyLabel, total: totalSum, rolls: flatRolls },
				...prev.slice(0, 7),
			]);
			if (!targets.some((g) => g.isQuick)) {
				save(diceInputs, finalGroups);
			}
		}, 520);
	};

	const handleChange = (index, field, value) => {
		setDiceInputs((prev) => {
			const next = prev.map((item, i) => (i === index ? { ...item, [field]: value } : item));
			save(next);
			return next;
		});
	};

	const addDice = () => {
		setDiceInputs((prev) => {
			const next = [...prev, { id: nextId(), sides: 6, count: 1 }];
			save(next);
			return next;
		});
	};

	const removeDice = (index) => {
		const removedId = diceInputs[index]?.id;
		const nextInputs = diceInputs.filter((_, i) => i !== index);
		const nextResults = resultGroups.filter((g) => g.id !== removedId);
		setDiceInputs(nextInputs);
		setResultGroups(nextResults);
		setDisplayGroups(nextResults);
		save(nextInputs, nextResults);
	};

	const rollAll = () => {
		const label = diceInputs.map((g) => `${g.count}D${g.sides}`).join(" + ");
		triggerAnimatedRoll(diceInputs, label);
	};

	const rollSingleGroup = (group, idx) => {
		triggerAnimatedRoll(
			[{ ...group, label: t("dice.groupLabel", { index: idx + 1, sides: group.sides }) }],
			`${group.count}D${group.sides}`
		);
	};

	const rollQuick = (preset) => {
		triggerAnimatedRoll(
			[{ id: `quick-${preset.key}`, label: preset.label, sides: preset.sides, count: preset.count, isQuick: true }],
			preset.label
		);
	};

	const reset = () => {
		if (scrambleTimerRef.current) clearInterval(scrambleTimerRef.current);
		if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
		setRolling(false);
		const fresh = [{ id: nextId(), sides: 6, count: 1 }];
		setDiceInputs(fresh);
		setResultGroups([]);
		setDisplayGroups([]);
		setHistory([]);
		try {
			localStorage.removeItem("diceInputs");
			localStorage.removeItem("diceResults");
		} catch { /* ignore */ }
	};

	const activeGroups = rolling ? displayGroups : resultGroups;
	const flat = useMemo(() => activeGroups.flatMap((g) => g.rolls), [activeGroups]);
	const total = flat.reduce((s, v) => s + v, 0);
	const hasResults = activeGroups.length > 0;

	return (
		<PageShell size="md" className="flex flex-col gap-5">
			{/* Header */}
			<div className="flex items-start justify-between gap-3">
				<div>
					<h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text)] leading-none mb-2">
						{t("dice.title")}
					</h1>
					<p className="text-sm text-[var(--text-secondary)]">{t("dice.subtitle")}</p>
				</div>
				<button
					type="button"
					onClick={() => toolSoundFx.setMuted(!muted)}
					title={muted ? t("tools.soundOn") : t("tools.soundOff")}
					aria-label={muted ? t("tools.soundOn") : t("tools.soundOff")}
					className="shrink-0 p-2 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] transition-colors">
					{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
				</button>
			</div>

			{/* Quick Roll Bar */}
			<div className="flex flex-wrap items-center gap-2">
				<span className="text-[11px] font-bold text-[var(--text-muted)]">{t("dice.quickRoll")}</span>
				{QUICK_ROLLS.map((q) => (
					<button
						key={q.key}
						type="button"
						disabled={rolling}
						onClick={() => rollQuick(q)}
						className="px-3 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-xs font-black text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] disabled:opacity-40 transition-colors">
						{q.label}
					</button>
				))}
			</div>

			{/* Results Arena */}
			<AnimatePresence>
				{hasResults && (
					<motion.div
						initial={{ opacity: 0, y: -8 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -6 }}>
						<Panel variant="elevated" padding="none" accentTop>
							<div className="px-5 py-3 border-b border-[var(--border)] flex items-center gap-3">
								<SectionEyebrow>{t("dice.resultsTitle")}</SectionEyebrow>
								<div className="flex-1 border-t border-[var(--border)]" />
								<motion.span
									key={`${rollSeq}-${total}-${rolling ? "r" : "s"}`}
									initial={rolling ? false : { scale: 1.35 }}
									animate={{ scale: 1 }}
									className="text-2xl font-black text-[var(--accent)] tabular-nums leading-none">
									{total}
								</motion.span>
								<span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wide">
									{t("dice.labelTotal")}
								</span>
							</div>

							<div className="p-5 flex flex-col gap-4">
								{activeGroups.map((group, gi) => {
									const idxInInputs = diceInputs.findIndex((d) => d.id === group.id);
									const heading =
										group.label ||
										t("dice.groupLabel", {
											index: idxInInputs >= 0 ? idxInInputs + 1 : gi + 1,
											sides: group.sides,
										});
									return (
										<div key={`${group.id}-${gi}`}>
											<SectionEyebrow className="block mb-2.5">{heading}</SectionEyebrow>
											<div className="flex flex-wrap gap-3">
												{group.rolls.map((val, ri) => (
													<DieFace
														key={`${rollSeq}-${group.id}-${ri}`}
														value={val}
														sides={group.sides}
														rolling={rolling}
														delayIdx={ri}
													/>
												))}
											</div>
										</div>
									);
								})}
							</div>
						</Panel>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Dice Config Groups */}
			<div className="flex flex-col gap-3">
				{diceInputs.map((input, index) => (
					<DiceRow
						key={input.id}
						input={input}
						index={index}
						onChange={(field, val) => handleChange(index, field, val)}
						onRollOne={() => rollSingleGroup(input, index)}
						onRemove={() => removeDice(index)}
						canRemove={diceInputs.length > 1}
						rolling={rolling}
						t={t}
					/>
				))}
			</div>

			{/* Actions */}
			<div className="flex gap-2 flex-wrap">
				<Button variant="primary" size="md" disabled={rolling} onClick={rollAll}>
					<Dices size={15} />
					{t("dice.rollButton")}
				</Button>
				<Button variant="secondary" size="md" onClick={addDice}>
					<Plus size={14} />
					{t("dice.addButton")}
				</Button>
				<Button variant="secondary" size="md" onClick={reset} className="ml-auto">
					<RotateCcw size={14} />
					{t("dice.resetButton")}
				</Button>
			</div>

			{/* Roll History */}
			<AnimatePresence>
				{history.length > 0 && (
					<motion.div
						initial={{ opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: 6 }}>
						<Panel padding="sm" className="flex flex-col gap-2">
							<div className="flex items-center justify-between">
								<SectionEyebrow>{t("dice.historyTitle")}</SectionEyebrow>
								<button
									type="button"
									onClick={() => setHistory([])}
									className="text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--danger-strong)] transition-colors">
									{t("dice.clearHistory")}
								</button>
							</div>
							<div className="flex flex-col gap-1.5">
								{history.map((h) => (
									<div
										key={h.id}
										className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--surface-tint)] border border-[var(--border)]/60 text-xs">
										<span className="font-bold text-[var(--text-secondary)] shrink-0">{h.label}</span>
										<span className="text-[11px] text-[var(--text-muted)] truncate flex-1 text-center tabular-nums">
											{h.rolls.length > 1 ? `[${h.rolls.join(", ")}]` : ""}
										</span>
										<span className="font-black text-[var(--accent)] tabular-nums shrink-0">{h.total}</span>
									</div>
								))}
							</div>
						</Panel>
					</motion.div>
				)}
			</AnimatePresence>
		</PageShell>
	);
}
