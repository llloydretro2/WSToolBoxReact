import { useState, useCallback } from "react";
import { OpType, ZoneId } from "../../utils/wsDamage/types.js";

// ── Helpers ────────────────────────────────────────────────────────────────────

export function permutations(arr) {
	if (arr.length <= 1) return [arr.slice()];
	return arr.flatMap((_, i) => {
		const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
		return permutations(rest).map((p) => [arr[i], ...p]);
	});
}

export function killRateColor(rate) {
	return rate >= 50 ? "text-[var(--success-strong)]" : rate >= 20 ? "text-amber-500" : "text-[var(--danger-strong)]";
}

export function factorialOf(n) {
	return n <= 1 ? 1 : n * factorialOf(n - 1);
}

export const GROUP_LABELS = ["A", "B", "C", "D", "E"];
export const GROUP_COLORS = ["#16a34a", "#3b82f6", "#e11d48", "#7c3aed", "#ea580c"];

// ── Step type definitions ──────────────────────────────────────────────────────

export const STEP_TYPE_DEFS = [
	{ id: "direct",            badgeColor: "#16a34a", defaults: { n: 2 } },
	{ id: "cancel",            badgeColor: "#3b82f6", defaults: { n: 2, m: 1, times: 1 } },
	{ id: "bottom_flip",       badgeColor: "#e11d48", defaults: { n: 4, perClimax: 1, dmg: 1, times: 1 } },
	{ id: "bottom_flip_any",   badgeColor: "#db2777", defaults: { n: 4, dmg: 2 } },
	{ id: "bottom_flip_count", badgeColor: "#b45309", defaults: { n: 4 } },
	{ id: "top_remove_cx",     badgeColor: "#0d9488", defaults: { n: 4 } },
	{ id: "cancel_return",     badgeColor: "#7c3aed", defaults: { n: 2, y: 3 } },
	{ id: "return_cx",         badgeColor: "#ea580c", defaults: { n: 1 } },
	{ id: "attack",            badgeColor: "#0284c7", defaults: { n: 1, triggerRate: 50, bonusDmg: 1 } },
];

export function stepToOps(step) {
	switch (step.type) {
		case "direct":
			return [{ type: OpType.DAMAGE, n: step.n }];
		case "cancel":
			return [{
				type: OpType.DAMAGE,
				n: step.n,
				onCancel: Array.from({ length: step.times ?? 1 }, () => ({ type: OpType.DAMAGE, n: step.m })),
			}];
		case "bottom_flip": {
			const { n, perClimax, dmg, times } = step;
			const safePerClimax = Math.max(1, perClimax);
			const maxTriggers = Math.floor(n / safePerClimax);
			const triggerOps = Array.from({ length: times }, () => ({ type: OpType.DAMAGE, n: dmg }));
			const damageConditions = Array.from({ length: maxTriggers }, (_, i) => ({
				type: OpType.CONDITIONAL,
				condition: (s) => Math.floor((s._cxCount ?? 0) / safePerClimax) >= i + 1,
				then: [...triggerOps],
			}));
			return [
				{
					type: OpType.MOVE,
					source: { zone: ZoneId.DECK, method: { type: "bottom", n } },
					act: { selections: [], remainder: { destination: ZoneId.REST, order: "any" } },
				},
				{
					type: OpType.CONDITIONAL,
					condition: (state) => {
						state._cxCount = (state.lastResult?.cardsRevealed ?? [])
							.filter((c) => c.type === "climax").length;
						return true;
					},
					then: damageConditions,
				},
			];
		}
		case "top_remove_cx":
			return [{
				type: OpType.MOVE,
				source: { zone: ZoneId.DECK, method: { type: "top", n: step.n } },
				act: {
					selections: [{ filter: { type: "climax" }, count: { type: "all" }, destination: ZoneId.REST }],
					remainder: { destination: "source", order: "original" },
				},
			}];
		case "bottom_flip_count":
			return [
				{
					type: OpType.MOVE,
					source: { zone: ZoneId.DECK, method: { type: "bottom", n: step.n } },
					act: { selections: [], remainder: { destination: ZoneId.REST, order: "any" } },
				},
				{
					type: OpType.VARIABLE_DAMAGE,
					nFn: (state) =>
						(state.lastResult?.cardsRevealed ?? []).filter((c) => c.type === "climax").length,
				},
			];
		case "bottom_flip_any":
			return [{
				type: OpType.MOVE,
				source: { zone: ZoneId.DECK, method: { type: "bottom", n: step.n } },
				act: { selections: [], remainder: { destination: ZoneId.REST, order: "any" } },
				onClimax: [{ type: OpType.DAMAGE, n: step.dmg }],
			}];
		case "cancel_return":
			return [{
				type: OpType.DAMAGE,
				n: step.n,
				onCancel: [{ type: OpType.FX, n: step.y, filter: { type: "non_climax" } }],
			}];
		case "return_cx":
			return [{ type: OpType.FX, n: step.n, filter: { type: "non_climax" } }];
		case "attack": {
			const prob = Math.max(0, Math.min(1, (step.triggerRate ?? 50) / 100));
			const base = step.n ?? 1;
			const bonusDmg = step.bonusDmg ?? 1;
			return [{ type: OpType.VARIABLE_DAMAGE, nFn: () => (Math.random() < prob ? base + bonusDmg : base) }];
		}
		default:
			return [];
	}
}

// ── Group state factory ────────────────────────────────────────────────────────

export function useGroupState(setResult) {
	const [groups, setGroups] = useState([
		{ id: 1, steps: [] },
		{ id: 2, steps: [] },
		{ id: 3, steps: [] },
	]);

	const addStep = useCallback((groupId, typeId) => {
		const cfg = STEP_TYPE_DEFS.find((d) => d.id === typeId);
		if (!cfg) return;
		setGroups((prev) => prev.map((g) =>
			g.id !== groupId ? g :
			{ ...g, steps: [...g.steps, { id: Date.now(), type: typeId, ...cfg.defaults }] }
		));
		setResult(null);
	}, [setResult]);

	const removeStep = useCallback((groupId, stepId) => {
		setGroups((prev) => prev.map((g) =>
			g.id !== groupId ? g : { ...g, steps: g.steps.filter((s) => s.id !== stepId) }
		));
		setResult(null);
	}, [setResult]);

	const updateStep = useCallback((groupId, stepId, field, rawValue) => {
		const value = typeof rawValue === "string"
			? rawValue
			: Math.max(1, Math.min(100, parseInt(rawValue) || 1));
		setGroups((prev) => prev.map((g) =>
			g.id !== groupId ? g :
			{ ...g, steps: g.steps.map((s) => (s.id === stepId ? { ...s, [field]: value } : s)) }
		));
		setResult(null);
	}, [setResult]);

	const moveStep = useCallback((groupId, idx, dir) => {
		setGroups((prev) => prev.map((g) => {
			if (g.id !== groupId) return g;
			const steps = [...g.steps];
			const target = idx + dir;
			if (target < 0 || target >= steps.length) return g;
			[steps[idx], steps[target]] = [steps[target], steps[idx]];
			return { ...g, steps };
		}));
		setResult(null);
	}, [setResult]);

	const duplicateStep = useCallback((groupId, stepId) => {
		setGroups((prev) => prev.map((g) => {
			if (g.id !== groupId) return g;
			const idx = g.steps.findIndex((s) => s.id === stepId);
			if (idx === -1) return g;
			const copy = { ...g.steps[idx], id: Date.now() };
			const steps = [...g.steps];
			steps.splice(idx + 1, 0, copy);
			return { ...g, steps };
		}));
		setResult(null);
	}, [setResult]);

	const clearSteps = useCallback((groupId) => {
		setGroups((prev) => prev.map((g) =>
			g.id !== groupId ? g : { ...g, steps: [] }
		));
		setResult(null);
	}, [setResult]);

	const addGroup = useCallback(() => {
		setGroups((prev) => (prev.length >= 5 ? prev : [...prev, { id: Date.now(), steps: [] }]));
		setResult(null);
	}, [setResult]);

	const removeGroup = useCallback((groupId) => {
		setGroups((prev) => (prev.length <= 1 ? prev : prev.filter((g) => g.id !== groupId)));
		setResult(null);
	}, [setResult]);

	return [groups, { addStep, removeStep, updateStep, moveStep, duplicateStep, clearSteps, addGroup, removeGroup }];
}
