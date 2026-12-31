import React, { useState } from "react";
import PropTypes from "prop-types";
import { Play } from "lucide-react";
import { killRateColor } from "./stepHelpers.js";

const LEVEL_THRESHOLDS = new Set([7, 14, 21]);

function DistributionSection({ total, t }) {
	const max = total.max;
	const data = Array.from({ length: max + 1 }, (_, k) => ({ k, p: total.distribution[k] ?? 0 }));
	const maxP = Math.max(...data.map((d) => d.p), 0.001);
	const BAR_W = 18;
	const CHART_H = 80;
	const LABEL_H = 14;

	return (
		<div className="border-t border-[var(--border)] pt-4 mt-2">
			<div className="flex items-center gap-3 mb-4">
				<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
					{t("damage.distribution")}
				</span>
				<div className="flex-1 border-t border-[var(--border)]" />
			</div>
			<div className="overflow-x-auto mb-4">
				<svg width={data.length * BAR_W} height={CHART_H + LABEL_H} className="block">
					{data.map(({ k, p }, i) => {
						const barH = Math.max((p / maxP) * CHART_H, p > 0 ? 1 : 0);
						const x = i * BAR_W;
						const isT = LEVEL_THRESHOLDS.has(k);
						return (
							<g key={k}>
								<rect
									x={x + 1}
									y={CHART_H - barH}
									width={BAR_W - 2}
									height={barH}
									rx={2}
									style={{ fill: isT ? "var(--text-secondary)" : "var(--primary)" }}
								/>
								<text
									x={x + BAR_W / 2}
									y={CHART_H + LABEL_H - 1}
									textAnchor="middle"
									fontSize="7"
									style={{ fill: "var(--text-muted)", fontFamily: "inherit" }}>
									{k}
								</text>
							</g>
						);
					})}
				</svg>
			</div>
			<div className="grid grid-cols-3 sm:grid-cols-4 gap-x-1 gap-y-0.5">
				{data.map(({ k, p }) => {
					const isT = LEVEL_THRESHOLDS.has(k);
					return (
						<div
							key={k}
							className={`flex items-center justify-between px-2 py-0.5 rounded text-[11px] ${
								isT ? "bg-[var(--text-muted)] text-white font-bold" : "text-[var(--text)]"
							}`}>
							<span>{t("damage.nCards").replace("{{n}}", String(k))}</span>
							<span>{(p * 100).toFixed(1)}%</span>
						</div>
					);
				})}
			</div>
		</div>
	);
}
DistributionSection.propTypes = {
	total: PropTypes.shape({ max: PropTypes.number, distribution: PropTypes.object }),
	t: PropTypes.func.isRequired,
};

export function SingleResultPanel({ result, killRate, t }) {
	const killColor = killRate >= 50 ? "text-green-600" : killRate >= 20 ? "text-orange-500" : "text-red-500";
	return (
		<div className="border border-[var(--border)] rounded-2xl bg-white/70 backdrop-blur-md p-5">
			<p className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)] mb-4">
				{t("damage.result")}
			</p>
			<div className="grid grid-cols-2 gap-3 mb-4">
				<div className="border border-[var(--border)] rounded-xl p-4 text-center bg-[var(--card-background)]">
					<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-2">{t("damage.killRate")}</p>
					<p className={`text-5xl font-black leading-none ${killColor}`}>{killRate.toFixed(1)}%</p>
					<p className="text-[10px] text-[var(--text-muted)] mt-2 leading-snug">{t("damage.killRateDesc")}</p>
				</div>
				<div className="border border-[var(--border)] rounded-xl p-4 text-center bg-[var(--card-background)]">
					<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-2">{t("damage.expectedDmg")}</p>
					<p className="text-5xl font-black leading-none text-[var(--text)]">{result.total.mean.toFixed(2)}</p>
					<p className="text-[10px] text-[var(--text-muted)] mt-2 leading-snug">{t("damage.expectedDmgUnit")}</p>
				</div>
			</div>
			<div className="grid grid-cols-2 gap-3 mb-4">
				{[
					{ label: t("damage.avgRefresh"), value: result.refresh.mean.toFixed(2) + " " + t("damage.unitTimes") },
					{ label: t("damage.avgLevelUp"), value: result.levelUp.mean.toFixed(2) + " " + t("damage.unitTimes") },
				].map(({ label, value }) => (
					<div key={label} className="border border-[var(--border)] rounded-xl p-3 text-center bg-[var(--card-background)]">
						<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-1">{label}</p>
						<p className="text-base font-bold text-[var(--text)]">{value}</p>
					</div>
				))}
			</div>
			<DistributionSection total={result.total} t={t} />
		</div>
	);
}
SingleResultPanel.propTypes = {
	result: PropTypes.object.isRequired,
	killRate: PropTypes.number.isRequired,
	t: PropTypes.func.isRequired,
};

export function PermutationResultPanel({ results, t }) {
	if (!results || results.length === 0) return null;

	const best = results[0];
	const worst = results[results.length - 1];
	const gap = best.killRate - worst.killRate;

	return (
		<div className="border border-[var(--border)] rounded-2xl bg-white/70 backdrop-blur-md p-5">
			<div className="flex items-center gap-3 mb-5">
				<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
					{t("damage.perm.resultTitle")}
				</span>
				<div className="flex-1 border-t border-[var(--border)]" />
				<span className="text-[10px] text-[var(--text-muted)]">
					{t("damage.perm.permCount").replace("{{n}}", String(results.length))}
				</span>
			</div>

			<div className="mb-5">
				<p className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)] mb-2">
					{t("damage.perm.best")}
				</p>
				<p className="text-xl font-black text-[var(--text)] tracking-widest mb-3">{best.order.join(" → ")}</p>
				<div className="grid grid-cols-2 gap-3">
					<div className="border border-[var(--border)] rounded-xl p-4 text-center bg-[var(--card-background)]">
						<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-2">{t("damage.killRate")}</p>
						<p className={`text-4xl font-black leading-none ${killRateColor(best.killRate)}`}>{best.killRate.toFixed(1)}%</p>
						<p className="text-[10px] text-[var(--text-muted)] mt-2 leading-snug">{t("damage.killRateDesc")}</p>
					</div>
					<div className="border border-[var(--border)] rounded-xl p-4 text-center bg-[var(--card-background)]">
						<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-2">{t("damage.expectedDmg")}</p>
						<p className="text-4xl font-black leading-none text-[var(--text)]">{best.meanClock.toFixed(2)}</p>
						<p className="text-[10px] text-[var(--text-muted)] mt-2 leading-snug">{t("damage.expectedDmgUnit")}</p>
					</div>
				</div>
				{results.length > 1 && gap > 0.05 && (
					<p className="text-[11px] text-[var(--text-muted)] mt-2 text-center">
						+{gap.toFixed(1)}% {t("damage.perm.vsWorst")}
					</p>
				)}
			</div>

			<div className="flex flex-col gap-1.5">
				{results.map((r, i) => {
					const isBest = i === 0;
					const diff = r.killRate - best.killRate;
					return (
						<div
							key={r.order.join("→")}
							className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-colors
								${isBest ? "bg-[var(--text-muted)] border-[var(--text-muted)]" : "border-[var(--border)] bg-transparent hover:bg-[var(--card-background)]"}`}>
							<span className={`text-[10px] font-black w-4 text-center shrink-0 ${isBest ? "text-white/60" : "text-[var(--text-muted)]"}`}>
								{i + 1}
							</span>
							<span className={`text-sm font-bold font-mono tracking-wide flex-1 ${isBest ? "text-white" : "text-[var(--text)]"}`}>
								{r.order.join(" → ")}
							</span>
							<span className={`text-[11px] tabular-nums shrink-0 ${isBest ? "text-white/70" : "text-[var(--text-muted)]"}`}>
								{r.meanClock.toFixed(2)} {t("damage.unitCard")}
							</span>
							{!isBest && (
								<span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">{diff.toFixed(1)}%</span>
							)}
							<span className={`text-base font-black tabular-nums shrink-0 ${isBest ? "text-white" : killRateColor(r.killRate)}`}>
								{r.killRate.toFixed(1)}%
							</span>
						</div>
					);
				})}
			</div>
		</div>
	);
}
PermutationResultPanel.propTypes = {
	results: PropTypes.arrayOf(
		PropTypes.shape({ order: PropTypes.array, killRate: PropTypes.number, meanClock: PropTypes.number })
	),
	t: PropTypes.func.isRequired,
};

export function DPResultPanel({ resultData, t, onStartSession }) {
	const [showAll, setShowAll] = useState(false);
	if (!resultData) return null;

	const { results, taskCount } = resultData;
	const fmtVars = (varValues) =>
		Object.keys(varValues ?? {}).length > 0
			? Object.entries(varValues).map(([k, v]) => `${k}=${v}`).join(" ")
			: null;
	const best = results[0];
	const worst = results[results.length - 1];
	const gap = (best.optProb - worst.optProb) * 100;
	const SHOW_MAX = 20;
	const displayed = showAll ? results : results.slice(0, SHOW_MAX);

	return (
		<div className="border border-[var(--border)] rounded-2xl bg-white/70 backdrop-blur-md p-5">
			<div className="flex items-center gap-3 mb-5">
				<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
					{t("damage.var.dpResultTitle")}
				</span>
				<div className="flex-1 border-t border-[var(--border)]" />
				<span className="text-[10px] text-[var(--text-muted)]">
					{taskCount} {t("damage.var.tasks")} · DP
				</span>
			</div>

			<div className="mb-5">
				<p className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)] mb-2">
					{t("damage.perm.best")}
				</p>
				{fmtVars(best.varValues) && (
					<p className="text-sm font-mono text-blue-600 font-bold mb-1">{fmtVars(best.varValues)}</p>
				)}
				<p className="text-xl font-black text-[var(--text)] tracking-widest mb-1">
					{best.order.join(" → ")}
				</p>
				<p className="text-sm text-[var(--text-secondary)] mb-3">
					{t("damage.var.firstAttack")}
					<span className="font-black text-[var(--text)] mx-1">{best.firstN}</span>
					{t("damage.var.pts")}
				</p>
				<div className="grid grid-cols-2 gap-3">
					<div className="border border-[var(--border)] rounded-xl p-4 text-center bg-[var(--card-background)]">
						<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-2">{t("damage.killRate")}</p>
						<p className={`text-4xl font-black leading-none ${killRateColor(best.optProb * 100)}`}>{(best.optProb * 100).toFixed(2)}%</p>
						<p className="text-[10px] text-[var(--text-muted)] mt-2 leading-snug">{t("damage.var.dpExact")}</p>
					</div>
					<div className="border border-[var(--border)] rounded-xl p-4 text-center bg-[var(--card-background)]">
						<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-2">{t("damage.var.stateCount")}</p>
						<p className="text-4xl font-black leading-none text-[var(--text)]">{best.stateCount.toLocaleString()}</p>
						<p className="text-[10px] text-[var(--text-muted)] mt-2 leading-snug">{t("damage.var.dpStates")}</p>
					</div>
				</div>
				{gap > 0.01 && (
					<p className="text-[11px] text-[var(--text-muted)] mt-2 text-center">
						+{gap.toFixed(2)}% {t("damage.perm.vsWorst")}
					</p>
				)}
			</div>

			<div className="flex flex-col gap-1.5">
				{displayed.map((r, i) => {
					const isBest = i === 0;
					const diff = (r.optProb - best.optProb) * 100;
					return (
						<div
							key={`${fmtVars(r.varValues) ?? ""}-${r.order.join("")}`}
							className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border transition-colors
								${isBest
									? "bg-[var(--text-muted)] border-[var(--text-muted)]"
									: "border-[var(--border)] bg-transparent hover:bg-[var(--card-background)]"
								}`}>
							<span className={`text-[10px] font-black w-4 text-center shrink-0 ${isBest ? "text-white/60" : "text-[var(--text-muted)]"}`}>
								{i + 1}
							</span>
							{fmtVars(r.varValues) && (
								<span className={`text-[10px] font-mono shrink-0 ${isBest ? "text-blue-200" : "text-blue-500"}`}>
									{fmtVars(r.varValues)}
								</span>
							)}
							<span className={`text-xs font-bold font-mono flex-1 ${isBest ? "text-white/80" : "text-[var(--text-secondary)]"}`}>
								{r.order.join("→")}
							</span>
							<span className={`text-[11px] tabular-nums shrink-0 ${isBest ? "text-white/70" : "text-[var(--text-muted)]"}`}>
								{t("damage.var.firstAttack")} {r.firstN}pt
							</span>
							{!isBest && (
								<span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
									{diff.toFixed(2)}%
								</span>
							)}
							<span className={`text-sm font-black tabular-nums shrink-0 ${isBest ? "text-white" : killRateColor(r.optProb * 100)}`}>
								{(r.optProb * 100).toFixed(2)}%
							</span>
						</div>
					);
				})}
			</div>

			{results.length > SHOW_MAX && !showAll && (
				<button
					onClick={() => setShowAll(true)}
					className="w-full mt-3 py-2 text-[11px] font-bold text-[var(--text-muted)]
					           hover:text-[var(--text)] transition-colors text-center">
					{t("damage.var.showAll").replace("{{n}}", String(results.length))}
				</button>
			)}

			{resultData.bestPolicy && (
				<button
					onClick={onStartSession}
					className="w-full mt-4 py-2.5 rounded-xl border-2 border-blue-400 text-blue-600
					           text-sm font-bold hover:bg-blue-50 transition-colors flex items-center
					           justify-center gap-2">
					<Play size={14} />{t("damage.dp.session.start")}
				</button>
			)}
		</div>
	);
}
DPResultPanel.propTypes = {
	resultData: PropTypes.shape({
		results: PropTypes.array,
		taskCount: PropTypes.number,
		bestPolicy: PropTypes.object,
		bestSpecs: PropTypes.array,
		dpInitial: PropTypes.object,
	}),
	t: PropTypes.func.isRequired,
	onStartSession: PropTypes.func,
};
