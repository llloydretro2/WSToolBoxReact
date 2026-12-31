import React, { useState, useCallback, useRef } from "react";
import { Plus, Play, Loader2 } from "lucide-react";
import { simulate } from "../utils/wsDamage/simulator.js";
import { buildSimpleDeck, makeCharacter } from "../utils/wsDamage/card.js";
import { useLocale } from "../contexts/LocaleContext.jsx";
import { buildPolicySequence } from "../utils/wsDamage/dp.js";
import { groupsToSpecSequence, groupsToLabelSequence } from "../utils/wsDamage/stepSpecBuilder.js";
import {
	permutations,
	factorialOf,
	GROUP_LABELS,
	STEP_TYPE_DEFS,
	stepToOps,
	useGroupState,
} from "../components/damage/stepHelpers.js";
import { StateField, TrialsSelector, ProgressBar } from "../components/damage/FieldControls.jsx";
import StepCard from "../components/damage/StepCard.jsx";
import GroupPanel from "../components/damage/GroupPanel.jsx";
import VariableDefPanel from "../components/damage/VariableDefPanel.jsx";
import { SingleResultPanel, PermutationResultPanel, DPResultPanel } from "../components/damage/ResultPanels.jsx";
import InteractiveSession from "../components/damage/InteractiveSession.jsx";

export default function DamageCalculator() {
	const { t } = useLocale();
	const STEP_TYPES = STEP_TYPE_DEFS.map((d) => ({ ...d, label: t(`damage.steps.${d.id}`) }));
	const sd = (key) => t(`damage.stepDesc.${key}`);

	// Mode
	const [mode, setMode] = useState("permutation");

	// Opponent state (shared)
	const [deckTotal, setDeckTotal] = useState(20);
	const [deckCX, setDeckCX] = useState(3);
	const [restTotal, setRestTotal] = useState(10);
	const [restCX, setRestCX] = useState(4);
	const [clockCount, setClockCount] = useState(0);
	const [opLevel, setOpLevel] = useState(2);

	// Single mode
	const [steps, setSteps] = useState([]);
	const [result, setResult] = useState(null);

	// Permutation mode
	const [permResult, setPermResult] = useState(null);
	const [groups, permCbs] = useGroupState(setPermResult);

	// Variable mode (DP analysis mode)
	const [varResult, setVarResult] = useState(null);
	const [varGroups, varCbs] = useGroupState(setVarResult);
	const [dpSession, setDpSession] = useState(false);
	const [variables, setVariables] = useState([]);

	// DP / variable mode options
	const [skipPermutation, setSkipPermutation] = useState(false);
	const maxN = 15;
	const [trialsPerSim, setTrialsPerSim] = useState(null);
	const [eta, setEta] = useState(null);
	const cancelRef = useRef(false);
	const runStartRef = useRef(null);

	// Shared
	const [running, setRunning] = useState(false);
	const [error, setError] = useState(null);
	const [progress, setProgress] = useState(0);

	const buildInitial = useCallback((varValues = {}) => {
		const res = (v, fallback) =>
			typeof v === "string" ? (varValues[v] ?? fallback) : (typeof v === "number" ? v : fallback);
		const dt = res(deckTotal, 20);
		const dc = res(deckCX, 3);
		const rt = res(restTotal, 10);
		const rc = res(restCX, 4);
		const cc = res(clockCount, 0);
		const ol = res(opLevel, 2);
		const deckN = Math.max(0, dt - dc);
		const restN = Math.max(0, rt - rc);
		return {
			deck: buildSimpleDeck({ characters: deckN, climaxes: Math.min(dc, dt) }),
			rest: buildSimpleDeck({ characters: restN, climaxes: Math.min(rc, rt) }),
			clock: Array.from({ length: Math.min(cc, 6) }, () => makeCharacter()),
			level: Array.from({ length: Math.min(ol, 3) }, () => makeCharacter()),
		};
	}, [deckTotal, deckCX, restTotal, restCX, clockCount, opLevel]);

	const clearAll = useCallback(() => {
		setResult(null); setPermResult(null); setVarResult(null);
	}, []);

	// ── Single mode handlers ───────────────────────────────────────────────────

	const addSingleStep = useCallback((typeId) => {
		const cfg = STEP_TYPE_DEFS.find((d) => d.id === typeId);
		if (!cfg) return;
		setSteps((prev) => [...prev, { id: Date.now(), type: typeId, ...cfg.defaults }]);
		setResult(null);
	}, []);

	const removeSingleStep = useCallback((id) => {
		setSteps((prev) => prev.filter((s) => s.id !== id));
		setResult(null);
	}, []);

	const updateSingleStep = useCallback((id, field, rawValue) => {
		const value = Math.max(1, Math.min(100, parseInt(rawValue) || 1));
		setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
		setResult(null);
	}, []);

	const moveSingleStep = useCallback((idx, dir) => {
		setSteps((prev) => {
			const next = [...prev];
			const target = idx + dir;
			if (target < 0 || target >= next.length) return prev;
			[next[idx], next[target]] = [next[target], next[idx]];
			return next;
		});
		setResult(null);
	}, []);

	const duplicateSingleStep = useCallback((id) => {
		setSteps((prev) => {
			const idx = prev.findIndex((s) => s.id === id);
			if (idx === -1) return prev;
			const copy = { ...prev[idx], id: Date.now() };
			const next = [...prev];
			next.splice(idx + 1, 0, copy);
			return next;
		});
		setResult(null);
	}, []);

	const runSimulation = useCallback(() => {
		if (steps.length === 0 || running) return;
		setRunning(true); setResult(null); setError(null);
		setTimeout(() => {
			try {
				const r = simulate({
					sequence: steps.flatMap(stepToOps),
					initial: buildInitial(),
					config: { trials: trialsPerSim ?? 100_000 },
				});
				setResult(r);
			} catch (e) { setError(e.message); }
			finally { setRunning(false); }
		}, 0);
	}, [steps, running, buildInitial, trialsPerSim]);

	// ── Permutation run ────────────────────────────────────────────────────────

	const runPermutation = useCallback(() => {
		if (running) return;
		const active = groups.map((g, i) => ({ ...g, label: GROUP_LABELS[i] })).filter((g) => g.steps.length > 0);
		if (active.length === 0) { setError(t("damage.perm.emptyHint")); return; }

		const initial = buildInitial();
		const perms = permutations(active.map((_, i) => i));
		const trials = trialsPerSim ?? (active.length >= 4 ? 50_000 : 100_000);
		const results = [];
		let idx = 0;

		setRunning(true); setPermResult(null); setError(null); setProgress(0);

		function step() {
			if (idx >= perms.length) {
				results.sort((a, b) => b.killRate - a.killRate || b.meanClock - a.meanClock);
				setPermResult(results);
				setRunning(false);
				return;
			}
			try {
				const perm = perms[idx];
				const sequence = perm.flatMap((gi) => active[gi].steps.flatMap(stepToOps));
				const r = simulate({ sequence, initial, config: { trials } });
				results.push({ order: perm.map((gi) => active[gi].label), killRate: r.lossRate * 100, meanClock: r.total.mean });
				idx++;
				setProgress(Math.round((idx / perms.length) * 100));
				setTimeout(step, 0);
			} catch (e) {
				setError(e.message);
				setRunning(false);
			}
		}
		setTimeout(step, 0);
	}, [groups, running, buildInitial, t, trialsPerSim]);

	// ── Variable callbacks ─────────────────────────────────────────────────────

	const addVariable = useCallback(() => {
		setVariables((prev) => {
			if (prev.length >= 5) return prev;
			const used = new Set(prev.map((v) => v.name));
			const name = ["X", "Y", "Z", "W", "V"].find((n) => !used.has(n)) ?? `V${prev.length + 1}`;
			return [...prev, { id: Date.now(), name, min: 1, max: 5 }];
		});
		setVarResult(null);
	}, []);

	const removeVariable = useCallback((id) => {
		setVariables((prev) => prev.filter((v) => v.id !== id));
		setVarResult(null);
	}, []);

	const updateVariable = useCallback((id, field, value) => {
		setVariables((prev) => prev.map((v) => (v.id !== id ? v : { ...v, [field]: value })));
		setVarResult(null);
	}, []);

	// ── DP analysis run ────────────────────────────────────────────────────────

	const runDPAnalysis = useCallback(() => {
		if (running) return;
		cancelRef.current = false;
		runStartRef.current = Date.now();

		const active = varGroups.map((g, i) => ({ ...g, label: GROUP_LABELS[i] })).filter((g) => g.steps.length > 0);
		if (active.length === 0) { setError(t("damage.var.emptyHint")); return; }

		const d0 = deckTotal, c0 = deckCX, r0 = restTotal, rc0 = restCX, cl0 = clockCount, lv0 = opLevel;
		const dpInitial = { d: d0, c: c0, r: r0, rc: rc0, cl: cl0, lv: lv0 };

		const perms = skipPermutation
			? [active.map((_, i) => i)]
			: permutations(active.map((_, i) => i));

		const varRanges = variables.map((v) => {
			const vals = [];
			for (let i = v.min; i <= v.max; i++) vals.push({ name: v.name, value: i });
			return vals;
		});
		function cartesian(arrays) {
			if (arrays.length === 0) return [{}];
			const [first, ...rest] = arrays;
			const restProd = cartesian(rest);
			return first.flatMap((item) => restProd.map((obj) => ({ ...obj, [item.name]: item.value })));
		}
		const varCombos = cartesian(varRanges);

		const tasks = varCombos.flatMap((varValues) => perms.map((perm) => ({ varValues, perm })));
		const results = [];
		let idx = 0;
		let bestPolSoFar = null;
		let bestSpecsSoFar = null;
		let bestLabelsSoFar = null;
		let bestProbSoFar = -1;

		setRunning(true); setVarResult(null); setError(null); setProgress(0); setEta(null);

		function step() {
			if (cancelRef.current) { setRunning(false); setEta(null); return; }
			if (idx >= tasks.length) {
				results.sort((a, b) => b.optProb - a.optProb);
				setVarResult({
					results,
					taskCount: tasks.length,
					bestPolicy: bestPolSoFar,
					bestSpecs: bestSpecsSoFar,
					bestLabels: bestLabelsSoFar,
					dpInitial,
				});
				setRunning(false); setEta(null);
				return;
			}
			try {
				const { varValues, perm } = tasks[idx];
				const specs = groupsToSpecSequence(active, perm, varValues);
				const pol = buildPolicySequence(dpInitial, specs, maxN);
				results.push({
					varValues,
					order: perm.map((gi) => active[gi].label),
					optProb: pol.optProb,
					stateCount: pol.stateCount,
					firstN: pol.getOptN(0, d0, c0, r0, rc0, cl0, lv0),
				});
				if (pol.optProb > bestProbSoFar) {
					bestProbSoFar = pol.optProb;
					bestPolSoFar = pol;
					bestSpecsSoFar = specs;
					bestLabelsSoFar = groupsToLabelSequence(active, perm);
				}
				idx++;
				setProgress(Math.round((idx / tasks.length) * 100));
				const elapsed = Date.now() - runStartRef.current;
				if (idx >= 2 && elapsed > 100) {
					setEta(Math.ceil(((elapsed / idx) * (tasks.length - idx)) / 1000));
				}
				setTimeout(step, 0);
			} catch (e) {
				setError(e.message);
				setRunning(false); setEta(null);
			}
		}
		setTimeout(step, 0);
	}, [varGroups, variables, running, t, skipPermutation, deckTotal, deckCX, restTotal, restCX, clockCount, opLevel]);

	// ── Derived ────────────────────────────────────────────────────────────────

	const killRate = result ? result.lossRate * 100 : null;
	const activePermCnt = groups.filter((g) => g.steps.length > 0).length;
	const permCnt = activePermCnt > 1 ? factorialOf(activePermCnt) : activePermCnt;

	const activeVarCnt = varGroups.filter((g) => g.steps.length > 0).length;
	const dpPermCnt = skipPermutation
		? (activeVarCnt > 0 ? 1 : 0)
		: (activeVarCnt > 1 ? factorialOf(activeVarCnt) : activeVarCnt);
	const varComboCnt = variables.reduce((acc, v) => acc * Math.max(1, v.max - v.min + 1), 1);
	const dpTaskCount = varComboCnt * dpPermCnt;
	const varNames = variables.map((v) => v.name);

	// ── Render ─────────────────────────────────────────────────────────────────

	return (
		<div className="max-w-3xl mx-auto px-4 sm:px-6 pb-8 sm:py-10">
			{/* Title */}
			<div className="mb-6">
				<h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text)] leading-none mb-1">
					{t("damage.title")}
				</h1>
				<p className="text-sm text-[var(--text-secondary)]">{t("damage.subtitle")}</p>
			</div>

			{/* Mode tabs */}
			<div className="inline-flex border border-[var(--border)] rounded-lg overflow-hidden mb-4">
				{[
					{ key: "permutation", label: t("damage.modePerm") },
					{ key: "variable", label: t("damage.modeVar") },
					{ key: "single", label: t("damage.modeSingle") },
				].map(({ key, label }) => (
					<button
						key={key}
						onClick={() => { setMode(key); setError(null); }}
						className={`px-4 py-2 text-[11px] font-bold border-r border-[var(--border)] last:border-r-0 transition-colors
							${mode === key
								? "bg-[var(--text)] text-[var(--background)]"
								: "bg-transparent text-[var(--text)] hover:bg-[var(--card-background)]"
							}`}>
						{label}
					</button>
				))}
			</div>

			{/* Opponent State */}
			<div className="border border-[var(--border)] rounded-2xl bg-white/70 backdrop-blur-md mb-4 overflow-hidden">
				<div className="grid grid-cols-1 sm:grid-cols-3">
					<div className="px-4 py-3 flex flex-col gap-2">
						<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-secondary)]">{t("damage.deckState")}</p>
						<div className="flex flex-row gap-2">
							<div className="flex-1 min-w-0">
								<StateField label={t("damage.labelDeckCards")} value={deckTotal} max={50}
									onChange={(v) => { setDeckTotal(v); clearAll(); }} variables={[]} />
							</div>
							<div className="flex-1 min-w-0">
								<StateField label={t("damage.labelDeckCX")} value={deckCX}
									max={typeof deckTotal === "number" ? Math.min(deckTotal, 8) : 8}
									onChange={(v) => { setDeckCX(typeof v === "string" ? v : Math.min(v, typeof deckTotal === "number" ? deckTotal : Infinity, 8)); clearAll(); }}
									variables={[]} />
							</div>
						</div>
					</div>

					<div className="px-4 py-3 flex flex-col gap-2 border-t border-[var(--border)] sm:border-t-0 sm:border-l sm:border-[var(--border)]">
						<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-secondary)]">{t("damage.restState")}</p>
						<div className="flex flex-row gap-2">
							<div className="flex-1 min-w-0">
								<StateField label={t("damage.labelRestCards")} value={restTotal} max={50}
									onChange={(v) => { setRestTotal(v); clearAll(); }} variables={[]} />
							</div>
							<div className="flex-1 min-w-0">
								<StateField label={t("damage.labelRestCX")} value={restCX}
									max={typeof restTotal === "number" ? Math.min(restTotal, 8) : 8}
									onChange={(v) => { setRestCX(typeof v === "string" ? v : Math.min(v, typeof restTotal === "number" ? restTotal : Infinity, 8)); clearAll(); }}
									variables={[]} />
							</div>
						</div>
					</div>

					<div className="px-4 py-3 flex flex-col gap-2 border-t border-[var(--border)] sm:border-t-0 sm:border-l sm:border-[var(--border)]">
						<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-secondary)]">{t("damage.healthState")}</p>
						<div className="flex flex-row gap-2">
							<div className="flex-1 min-w-0">
								<StateField label={t("damage.levelLabel")} value={opLevel} max={3}
									onChange={(v) => { setOpLevel(typeof v === "string" ? v : Math.min(v, 3)); clearAll(); }}
									variables={[]} />
							</div>
							<div className="flex-1 min-w-0">
								<StateField label={t("damage.clockLabel")} value={clockCount} max={6}
									onChange={(v) => { setClockCount(typeof v === "string" ? v : Math.min(v, 6)); clearAll(); }}
									variables={[]} />
							</div>
						</div>
					</div>
				</div>
			</div>

			{/* Single Mode */}
			{mode === "single" && (
				<>
					<div className="border border-[var(--border)] rounded-2xl bg-white/70 backdrop-blur-md p-5 mb-4">
						<div className="flex items-center justify-between mb-3">
							<p className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">{t("damage.sequence")}</p>
							{steps.length > 0 && (
								<button
									onClick={() => { setSteps([]); setResult(null); }}
									className="text-[10px] text-[var(--text-muted)] hover:text-red-500 transition-colors font-medium">
									{t("damage.clearAll")}
								</button>
							)}
						</div>
						<div className="flex flex-wrap gap-2 mb-4">
							{STEP_TYPES.map((cfg) => (
								<button
									key={cfg.id}
									onClick={() => addSingleStep(cfg.id)}
									className="flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-full
									           border border-[var(--border)] text-[var(--text-secondary)]
									           hover:border-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
									<Plus size={10} />{cfg.label}
								</button>
							))}
						</div>
						{steps.length === 0 ? (
							<p className="text-sm text-[var(--text-muted)] text-center py-8">{t("damage.emptyHint")}</p>
						) : (
							<div className="flex flex-col gap-2">
								{steps.map((step, idx) => (
									<StepCard
										key={step.id}
										step={step}
										idx={idx}
										total={steps.length}
										onUpdate={updateSingleStep}
										onRemove={removeSingleStep}
										onMove={moveSingleStep}
										onDuplicate={duplicateSingleStep}
										sd={sd}
										stepTypes={STEP_TYPES}
									/>
								))}
							</div>
						)}
					</div>
					<TrialsSelector value={trialsPerSim} onChange={setTrialsPerSim} t={t} />
					<button
						onClick={runSimulation}
						disabled={steps.length === 0 || running}
						className="w-full py-3 rounded-xl bg-[var(--text-muted)] text-white text-sm font-bold
						           hover:bg-[var(--text-secondary)] active:scale-95 transition-all shadow-sm
						           disabled:opacity-40 disabled:cursor-not-allowed
						           flex items-center justify-center gap-2 mb-4">
						{running ? <><Loader2 size={16} className="animate-spin" />{t("damage.calculating")}</> : <><Play size={16} />{t("damage.calculate")}</>}
					</button>
					{result && <SingleResultPanel result={result} killRate={killRate} t={t} />}
				</>
			)}

			{/* Permutation Mode */}
			{mode === "permutation" && (
				<>
					<div className="flex flex-col gap-4 mb-4">
						{groups.map((group, i) => (
							<GroupPanel
								key={group.id}
								group={group}
								groupIdx={i}
								groupCount={groups.length}
								onAddStep={permCbs.addStep}
								onRemoveGroup={permCbs.removeGroup}
								onRemoveStep={permCbs.removeStep}
								onUpdateStep={permCbs.updateStep}
								onMoveStep={permCbs.moveStep}
								onDuplicateStep={permCbs.duplicateStep}
								onClearSteps={permCbs.clearSteps}
								stepTypes={STEP_TYPES}
								sd={sd}
							/>
						))}
					</div>
					{groups.length < 5 && (
						<button
							onClick={permCbs.addGroup}
							className="w-full py-2 mb-4 rounded-xl border border-dashed border-[var(--border)]
							           text-[11px] font-bold text-[var(--text-muted)]
							           hover:border-[var(--text-muted)] hover:text-[var(--text)] transition-colors
							           flex items-center justify-center gap-1.5">
							<Plus size={12} />{t("damage.perm.addGroup")}
						</button>
					)}
					<TrialsSelector value={trialsPerSim} onChange={setTrialsPerSim} t={t} />
					<button
						onClick={runPermutation}
						disabled={activePermCnt === 0 || running}
						className="w-full py-3 rounded-xl bg-[var(--text-muted)] text-white text-sm font-bold
						           hover:bg-[var(--text-secondary)] active:scale-95 transition-all shadow-sm
						           disabled:opacity-40 disabled:cursor-not-allowed
						           flex items-center justify-center gap-2 mb-4">
						{running ? (
							<><Loader2 size={16} className="animate-spin" />{t("damage.perm.analyzing")}</>
						) : (
							<>
								<Play size={16} />{t("damage.perm.analyze")}
								{permCnt > 1 && (
									<span className="text-white/60 text-[11px] font-medium">
										({t("damage.perm.permCount").replace("{{n}}", String(permCnt))})
									</span>
								)}
							</>
						)}
					</button>
					{running && <ProgressBar progress={progress} />}
					{permResult && <PermutationResultPanel results={permResult} t={t} />}
				</>
			)}

			{/* DP Analysis Mode */}
			{mode === "variable" && (
				<>
					<VariableDefPanel variables={variables} onAdd={addVariable} onRemove={removeVariable} onUpdate={updateVariable} t={t} />

					<div className="flex flex-col gap-4 mb-4">
						{varGroups.map((group, i) => (
							<GroupPanel
								key={group.id}
								group={group}
								groupIdx={i}
								groupCount={varGroups.length}
								onAddStep={varCbs.addStep}
								onRemoveGroup={varCbs.removeGroup}
								onRemoveStep={varCbs.removeStep}
								onUpdateStep={varCbs.updateStep}
								onMoveStep={varCbs.moveStep}
								onDuplicateStep={varCbs.duplicateStep}
								onClearSteps={varCbs.clearSteps}
								stepTypes={STEP_TYPES}
								sd={sd}
								variables={["dp", ...varNames]}
							/>
						))}
					</div>
					{varGroups.length < 5 && (
						<button
							onClick={varCbs.addGroup}
							className="w-full py-2 mb-4 rounded-xl border border-dashed border-[var(--border)]
							           text-[11px] font-bold text-[var(--text-muted)]
							           hover:border-[var(--text-muted)] hover:text-[var(--text)] transition-colors
							           flex items-center justify-center gap-1.5">
							<Plus size={12} />{t("damage.perm.addGroup")}
						</button>
					)}

					<div className="border border-[var(--border)] rounded-2xl bg-white/70 backdrop-blur-md p-4 mb-4 flex flex-col gap-3">
						<p className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
							{t("damage.var.optionsTitle")}
						</p>
						<p className="text-[10px] text-[var(--text-muted)] leading-snug">{t("damage.var.dpAutoHint")}</p>

						<div className="flex items-center justify-between gap-3">
							<span className="text-xs text-[var(--text-secondary)] shrink-0">{t("damage.var.permLabel")}</span>
							<div className="inline-flex border border-[var(--border)] rounded-lg overflow-hidden">
								{[
									{ val: false, label: t("damage.var.enumPerm") },
									{ val: true, label: t("damage.var.skipPerm") },
								].map(({ val, label }) => (
									<button
										key={String(val)}
										onClick={() => setSkipPermutation(val)}
										className={`px-3 py-1.5 text-[11px] font-bold border-r border-[var(--border)] last:border-r-0 transition-colors
											${skipPermutation === val
												? "bg-[var(--text)] text-[var(--background)]"
												: "bg-transparent text-[var(--text)] hover:bg-[var(--card-background)]"
											}`}>
										{label}
									</button>
								))}
							</div>
						</div>
					</div>

					<div className="flex gap-2 mb-4">
						<button
							onClick={runDPAnalysis}
							disabled={activeVarCnt === 0 || running}
							className="flex-1 py-3 rounded-xl bg-[var(--text-muted)] text-white text-sm font-bold
							           hover:bg-[var(--text-secondary)] active:scale-95 transition-all shadow-sm
							           disabled:opacity-40 disabled:cursor-not-allowed
							           flex items-center justify-center gap-2">
							{running ? (
								<><Loader2 size={16} className="animate-spin" />{t("damage.var.analyzing")}</>
							) : (
								<>
									<Play size={16} />{t("damage.var.analyze")}
									{dpTaskCount > 1 && (
										<span className="text-white/60 text-[11px] font-medium">
											({dpTaskCount} {t("damage.var.tasks")})
										</span>
									)}
								</>
							)}
						</button>
						{running && (
							<button
								onClick={() => { cancelRef.current = true; }}
								className="px-4 py-3 rounded-xl border border-[var(--border)] text-sm font-bold
								           text-[var(--text)] hover:bg-red-50 hover:border-red-300 hover:text-red-600
								           transition-colors shrink-0">
								{t("damage.var.cancel")}
							</button>
						)}
					</div>

					{running && <ProgressBar progress={progress} eta={eta} t={t} />}
					{varResult && (
						<DPResultPanel resultData={varResult} t={t} onStartSession={() => setDpSession(true)} />
					)}
					{dpSession && varResult?.bestPolicy && (
						<InteractiveSession
							policy={varResult.bestPolicy}
							specs={varResult.bestSpecs}
							labels={varResult.bestLabels}
							init={varResult.dpInitial}
							t={t}
							onClose={() => setDpSession(false)}
						/>
					)}
				</>
			)}

			{error && (
				<div className="border border-red-200 rounded-xl p-3 bg-red-50 text-sm text-red-600 mb-4">
					{t("damage.calcError")}：{error}
				</div>
			)}
		</div>
	);
}
