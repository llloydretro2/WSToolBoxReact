import { useState, useMemo } from "react";
import PropTypes from "prop-types";
import { Download, Layers, Flame } from "lucide-react";
import { Panel, SectionEyebrow, SegmentedControl, Spinner, EmptyState, Button } from "../ui";
import { computeMatchupMatrix, sortBreakdown } from "../../utils/recordStats.js";

const SHARE_PALETTE = [
	"var(--accent)",
	"var(--success)",
	"#3b82f6",
	"#f59e0b",
	"#8b5cf6",
	"var(--text-muted)",
];

function TrendChart({ trendData, trendPeriod, formatSeries, t }) {
	const [activeIdx, setActiveIdx] = useState(null);

	if (trendData.length < 2) {
		return (
			<p className="text-xs text-center text-[var(--text-muted)] py-10">
				{t("record.stats.trendNotEnough")}
			</p>
		);
	}

	const selectedIdx =
		activeIdx !== null && activeIdx >= 0 && activeIdx < trendData.length
			? activeIdx
			: trendData.length - 1;
	const activePt = trendData[selectedIdx];

	const cW = 460;
	const cH = 165;
	const pL = 34;
	const pR = 12;
	const pT = 14;
	const pB = 26;
	const iW = cW - pL - pR;
	const iH = cH - pT - pB;
	const maxTotal = Math.max(...trendData.map((d) => d.total), 1);

	const pts = trendData.map((d, i) => ({
		...d,
		x: pL + (trendData.length === 1 ? iW / 2 : (i / (trendData.length - 1)) * iW),
		y: pT + iH - (d.winRate / 100) * iH,
	}));
	const linePoints = pts.map((pt) => `${pt.x},${pt.y}`).join(" ");
	const areaPoints = `${pL},${pT + iH} ${linePoints} ${pts[pts.length - 1].x},${pT + iH}`;
	const labelStep =
		trendData.length <= 8 ? 1 : trendData.length <= 16 ? 2 : Math.ceil(trendData.length / 7);

	const gradId = `ws-trend-grad-${trendPeriod}`;

	return (
		<div className="flex flex-col gap-3">
			<svg viewBox={`0 0 ${cW} ${cH}`} className="w-full overflow-visible" style={{ height: "auto" }}>
				<defs>
					<linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
						<stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
					</linearGradient>
				</defs>

				{[0, 50, 100].map((pct) => {
					const gy = pT + iH - (pct / 100) * iH;
					return (
						<g key={pct}>
							<line
								x1={pL}
								y1={gy}
								x2={cW - pR}
								y2={gy}
								stroke={pct === 50 ? "var(--border-strong)" : "var(--border)"}
								strokeWidth={pct === 50 ? 1 : 0.6}
								strokeDasharray={pct === 50 ? "4 3" : undefined}
							/>
							<text x={pL - 5} y={gy + 3.5} textAnchor="end" fontSize="8.5" fill="var(--text-muted)">
								{pct}%
							</text>
						</g>
					);
				})}

				{/* Match count bars for month/week modes */}
				{trendPeriod !== "rolling" && pts.map((pt, i) => {
					const bW = Math.min((iW / trendData.length) * 0.5, 22);
					const bH = (pt.total / maxTotal) * iH * 0.28;
					return (
						<rect
							key={pt.key || i}
							x={pt.x - bW / 2}
							y={pT + iH - bH}
							width={bW}
							height={bH}
							fill="var(--surface-tint)"
							stroke="var(--border)"
							strokeWidth="0.5"
							rx="2"
						/>
					);
				})}

				<polygon points={areaPoints} fill={`url(#${gradId})`} />

				<polyline
					points={linePoints}
					fill="none"
					stroke="var(--accent)"
					strokeWidth="2.2"
					strokeLinejoin="round"
					strokeLinecap="round"
				/>

				{/* Active vertical guide */}
				<line
					x1={pts[selectedIdx].x}
					y1={pT}
					x2={pts[selectedIdx].x}
					y2={pT + iH}
					stroke="var(--accent)"
					strokeWidth="1"
					strokeDasharray="3 3"
					opacity="0.45"
				/>

				{/* Points + enlarged hit targets */}
				{pts.map((pt, i) => {
					const isSelected = i === selectedIdx;
					const showDot = trendData.length <= 24 || isSelected || i === 0 || i === pts.length - 1;
					return (
						<g
							key={pt.key || i}
							className="cursor-pointer"
							onMouseEnter={() => setActiveIdx(i)}
							onClick={() => setActiveIdx(i)}>
							<circle cx={pt.x} cy={pt.y} r="10" fill="transparent" />
							{showDot && (
								<circle
									cx={pt.x}
									cy={pt.y}
									r={isSelected ? 4.8 : 3}
									fill="var(--accent)"
									stroke="var(--surface-solid)"
									strokeWidth={isSelected ? 2 : 1.4}
								/>
							)}
						</g>
					);
				})}

				{pts.map((pt, i) => {
					if (i % labelStep !== 0 && i !== pts.length - 1) return null;
					return (
						<text
							key={`lbl-${pt.key || i}`}
							x={pt.x}
							y={cH - 5}
							textAnchor="middle"
							fontSize="8.5"
							fill="var(--text-muted)">
							{pt.label}
						</text>
					);
				})}
			</svg>

			{/* Readout bar */}
			<div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-tint)] text-xs">
				<div className="flex items-center gap-2 min-w-0">
					<span className="font-black text-[var(--text)]">{activePt.key}</span>
					{trendPeriod === "rolling" && activePt.opponentSeries && (
						<span className="text-[var(--text-secondary)] truncate">
							{`vs ${formatSeries(activePt.opponentSeries)}${activePt.opponentDeckName ? ` · ${activePt.opponentDeckName}` : ""}`}
						</span>
					)}
					{trendPeriod === "rolling" && activePt.timestamp && (
						<span className="text-[10px] text-[var(--text-muted)] shrink-0">
							{new Date(activePt.timestamp).toLocaleDateString()}
						</span>
					)}
				</div>
				<div className="flex items-center gap-2 shrink-0">
					<span className="font-black text-[var(--accent)]">{`${activePt.winRate.toFixed(1)}%`}</span>
					<span className="text-[var(--text-muted)]">
						{t("record.stats.recordSummary", { wins: activePt.wins, total: activePt.total })}
					</span>
				</div>
			</div>
		</div>
	);
}

TrendChart.propTypes = {
	trendData: PropTypes.array.isRequired,
	trendPeriod: PropTypes.string.isRequired,
	formatSeries: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};

export default function RecordAnalyticsTab({
	loading,
	fetchError,
	recordsCount,
	searchedRecords,
	summary,
	recentForm,
	currentStreak,
	longestWinStreak,
	trendData,
	trendPeriod,
	onChangeTrendPeriod,
	goesFirstStats,
	mySeriesWinRate,
	opponentSeriesWinRate,
	deckData,
	tagData,
	seriesSort,
	onChangeSeriesSort,
	deckFilter,
	onToggleDeckFilter,
	tagFilter,
	onToggleTagFilter,
	formatSeries,
	unknownSeriesLabel,
	unknownDeckLabel,
	onExportMatrix,
	onOpenExport,
	onRefresh,
	onClearSearchFilters,
	t,
}) {
	const [breakdownTab, setBreakdownTab] = useState("deck");
	const [minGames, setMinGames] = useState(0);
	const [selectedFormIdx, setSelectedFormIdx] = useState(null);
	const [matrixRowMode, setMatrixRowMode] = useState("series");
	const [matrixOppLimit, setMatrixOppLimit] = useState("top8");

	const activeMatrix = useMemo(
		() =>
			computeMatchupMatrix(searchedRecords, unknownSeriesLabel, {
				rowMode: matrixRowMode,
				unknownDeck: unknownDeckLabel,
				sortByCount: true,
				maxOppCols: matrixOppLimit === "top8" ? 8 : 0,
			}),
		[searchedRecords, unknownSeriesLabel, matrixRowMode, unknownDeckLabel, matrixOppLimit]
	);

	const formatMatrixRow = useMemo(() => {
		if (matrixRowMode === "deck") {
			return (row) => {
				const sep = row.indexOf(" / ");
				if (sep === -1) return formatSeries(row);
				return `${formatSeries(row.slice(0, sep))} / ${row.slice(sep + 3)}`;
			};
		}
		return formatSeries;
	}, [matrixRowMode, formatSeries]);

	if (loading) {
		return <Spinner className="py-14" />;
	}
	if (fetchError) {
		return (
			<EmptyState
				title={t("record.display.loadError")}
				action={
					<Button variant="secondary" size="sm" onClick={onRefresh}>
						{t("record.display.retry")}
					</Button>
				}
			/>
		);
	}
	if (recordsCount === 0) {
		return (
			<EmptyState
				title={t("record.display.noRecords")}
				description={t("record.display.startFirst")}
			/>
		);
	}
	if (searchedRecords.length === 0) {
		return (
			<EmptyState
				title={t("record.display.noFilterResults")}
				action={
					<Button variant="secondary" size="sm" onClick={onClearSearchFilters}>
						{t("record.display.clearFilter")}
					</Button>
				}
			/>
		);
	}

	const selectedFormRec =
		recentForm.length === 0
			? null
			: recentForm[
				selectedFormIdx !== null && selectedFormIdx >= 0 && selectedFormIdx < recentForm.length
					? selectedFormIdx
					: recentForm.length - 1
			];
	const activeFormIndex =
		selectedFormIdx !== null && selectedFormIdx >= 0 && selectedFormIdx < recentForm.length
			? selectedFormIdx
			: recentForm.length - 1;

	const winPct = summary.total > 0 ? (summary.wins / summary.total) * 100 : 0;
	const drawPct = summary.total > 0 ? (summary.draws / summary.total) * 100 : 0;
	const lossPct = summary.total > 0 ? (summary.losses / summary.total) * 100 : 0;

	const breakdownBase =
		breakdownTab === "deck"
			? deckData
			: breakdownTab === "mySeries"
				? mySeriesWinRate
				: breakdownTab === "oppSeries"
					? opponentSeriesWinRate
					: tagData;

	const breakdownSorted = sortBreakdown(breakdownBase, seriesSort, minGames);

	// Top 5 opponent metagame share + "Other"
	const shareSegments = (() => {
		if (breakdownTab !== "oppSeries" || opponentSeriesWinRate.length === 0) return [];
		const top = opponentSeriesWinRate.slice(0, 5);
		const restCount = opponentSeriesWinRate.slice(5).reduce((acc, s) => acc + s.total, 0);
		const total = summary.total || 1;
		const list = top.map((item, i) => ({
			label: formatSeries(item.name),
			count: item.total,
			pct: (item.total / total) * 100,
			color: SHARE_PALETTE[i % SHARE_PALETTE.length],
		}));
		if (restCount > 0) {
			list.push({
				label: t("record.stats.shareOther"),
				count: restCount,
				pct: (restCount / total) * 100,
				color: SHARE_PALETTE[5],
			});
		}
		return list;
	})();

	const cellStyle = (w, tot) => {
		if (!tot) return {};
		const hue = Math.round((w / tot) * 120);
		return { backgroundColor: `hsla(${hue}, 55%, 46%, 0.84)` };
	};

	return (
		<div className="flex flex-col gap-5">
			{/* ── Row 1: KPI Overview ───────────────────────────── */}
			<div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
				<Panel padding="sm" accentTop className="flex flex-col justify-between gap-2">
					<div>
						<SectionEyebrow className="mb-1">{t("record.stats.totalLabel")}</SectionEyebrow>
						<p className="text-3xl font-black text-[var(--text)] leading-none">{summary.total}</p>
					</div>
					<div className="flex flex-col gap-1.5">
						<p className="text-[11px] font-bold text-[var(--text-secondary)]">
							{`${summary.wins}${t("record.stats.winsLabel")} · ${summary.losses}${t("record.stats.lossesLabel")}`}
							{summary.draws > 0 ? ` · ${summary.draws}${t("record.stats.drawsLabel")}` : ""}
						</p>
						<div className="h-1.5 w-full rounded-full overflow-hidden flex bg-[var(--surface-tint)]">
							{winPct > 0 && <div className="h-full bg-[var(--success)]" style={{ width: `${winPct}%` }} />}
							{drawPct > 0 && <div className="h-full bg-[var(--draw)]" style={{ width: `${drawPct}%` }} />}
							{lossPct > 0 && <div className="h-full bg-[var(--error)]" style={{ width: `${lossPct}%` }} />}
						</div>
					</div>
				</Panel>

				<Panel padding="sm" accentTop className="flex flex-col justify-between gap-2">
					<div>
						<SectionEyebrow className="mb-1">{t("record.stats.winRateLabel")}</SectionEyebrow>
						<p className="text-3xl font-black text-[var(--accent)] leading-none">{`${summary.winRate}%`}</p>
					</div>
					<button
						type="button"
						onClick={onOpenExport}
						className="inline-flex items-center gap-1.5 self-start text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors">
						<Layers size={12} />
						<span>{t("record.export.button")}</span>
					</button>
				</Panel>

				<Panel padding="sm" accentTop className="flex flex-col justify-between gap-2">
					<div>
						<SectionEyebrow className="mb-1 flex items-center gap-1">
							<Flame size={11} className="text-[var(--accent)]" />
							{t("record.stats.streakLabel")}
						</SectionEyebrow>
						{currentStreak ? (
							<span
								className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black ${
									currentStreak.result === "win"
										? "bg-[var(--success-tint)] text-[var(--success-strong)]"
										: currentStreak.result === "lose"
											? "bg-[var(--error-tint)] text-[var(--error-strong)]"
											: "bg-[var(--draw-tint)] text-[var(--draw-strong)]"
								}`}>
								{currentStreak.result === "win"
									? t("record.stats.streakWin", { count: currentStreak.count })
									: currentStreak.result === "lose"
										? t("record.stats.streakLose", { count: currentStreak.count })
										: t("record.stats.streakDraw", { count: currentStreak.count })}
							</span>
						) : (
							<p className="text-xl font-black text-[var(--text-muted)]">—</p>
						)}
					</div>
					<p className="text-[11px] font-bold text-[var(--text-secondary)]">
						{t("record.stats.longestStreak", { count: longestWinStreak })}
					</p>
				</Panel>

				<Panel padding="sm" accentTop className="flex flex-col justify-between gap-2">
					<div className="flex items-center justify-between gap-2">
						<SectionEyebrow>{t("record.stats.goesFirstTitle")}</SectionEyebrow>
						{goesFirstStats.firstShare !== null && (
							<span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--surface-tint)] text-[var(--text-secondary)]">
								{t("record.stats.firstShare", { rate: goesFirstStats.firstShare })}
							</span>
						)}
					</div>
					<div className="grid grid-cols-2 gap-2">
						{[
							{
								label: t("record.form.goesFirst.first"),
								rate: goesFirstStats.firstRate,
								total: goesFirstStats.firstTotal,
							},
							{
								label: t("record.form.goesFirst.second"),
								rate: goesFirstStats.secondRate,
								total: goesFirstStats.secondTotal,
							},
						].map((side) => (
							<div key={side.label} className="flex flex-col gap-1">
								<div className="flex items-baseline justify-between">
									<span className="text-[10px] font-bold text-[var(--text-muted)]">{side.label}</span>
									<span className="text-sm font-black text-[var(--text)]">
										{side.rate === null ? "—" : `${side.rate}%`}
									</span>
								</div>
								<div className="h-1.5 rounded-full bg-[var(--surface-tint)] overflow-hidden">
									{side.rate !== null && (
										<div className="h-full bg-[var(--accent)] rounded-full" style={{ width: `${side.rate}%` }} />
									)}
								</div>
								<span className="text-[10px] text-[var(--text-muted)]">
									{t("record.stats.gamesCount", { count: side.total })}
								</span>
							</div>
						))}
					</div>
				</Panel>
			</div>

			{/* ── Row 2: Trend & Recent Form ─────────────────────── */}
			<div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
				<Panel className="lg:col-span-7 flex flex-col gap-3">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<SectionEyebrow>{t("record.stats.trendTitle")}</SectionEyebrow>
						<SegmentedControl
							size="sm"
							value={trendPeriod}
							onChange={onChangeTrendPeriod}
							options={[
								{ value: "month", label: t("record.stats.trendMonth") },
								{ value: "week", label: t("record.stats.trendWeek") },
								{ value: "rolling", label: t("record.stats.trendRolling") },
							]}
						/>
					</div>
					<TrendChart
						trendData={trendData}
						trendPeriod={trendPeriod}
						formatSeries={formatSeries}
						t={t}
					/>
				</Panel>

				<Panel className="lg:col-span-5 flex flex-col justify-between gap-3">
					<div>
						<SectionEyebrow className="mb-1">{t("record.stats.recentFormTitle")}</SectionEyebrow>
						<p className="text-xs text-[var(--text-muted)] mb-3">{t("record.stats.recentFormDesc")}</p>
						<div className="flex flex-wrap gap-1.5">
							{recentForm.map((rec, i) => {
								const isSelected = i === activeFormIndex;
								const bg =
									rec.result === "win"
										? "bg-[var(--success)]"
										: rec.result === "lose"
											? "bg-[var(--error)]"
											: "bg-[var(--draw)]";
								return (
									<button
										key={rec._id || i}
										type="button"
										onMouseEnter={() => setSelectedFormIdx(i)}
										onClick={() => setSelectedFormIdx(i)}
										className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-[10px] font-black transition-all ${bg} ${
											isSelected ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface-solid)] scale-105" : "opacity-85 hover:opacity-100"
										}`}>
										{rec.result === "win" ? "W" : rec.result === "lose" ? "L" : "D"}
									</button>
								);
							})}
						</div>
					</div>

					{selectedFormRec && (
						<div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-tint)] flex flex-col gap-1.5 text-xs">
							<div className="flex items-center justify-between gap-2">
								<span className="font-bold text-[var(--text-muted)]">
									{new Date(selectedFormRec.timestamp).toLocaleDateString()}
								</span>
								<div className="flex items-center gap-1.5">
									{selectedFormRec.goesFirst !== null && selectedFormRec.goesFirst !== undefined && (
										<span className="px-1.5 py-0.5 rounded bg-[var(--surface-solid)] border border-[var(--border)] text-[10px] font-bold text-[var(--text-secondary)]">
											{selectedFormRec.goesFirst ? t("record.form.goesFirst.first") : t("record.form.goesFirst.second")}
										</span>
									)}
									<span
										className={`px-1.5 py-0.5 rounded text-[10px] font-black text-white ${
											selectedFormRec.result === "win"
												? "bg-[var(--success)]"
												: selectedFormRec.result === "lose"
													? "bg-[var(--error)]"
													: "bg-[var(--draw)]"
										}`}>
										{selectedFormRec.result === "win"
											? t("record.form.result.win")
											: selectedFormRec.result === "lose"
												? t("record.form.result.lose")
												: t("record.form.result.doubleLose")}
									</span>
								</div>
							</div>
							<p className="font-bold text-[var(--text)] truncate">
								{`${selectedFormRec.playerDeckName || unknownDeckLabel} VS ${selectedFormRec.opponentDeckName || unknownDeckLabel}`}
							</p>
							<p className="text-[11px] text-[var(--text-secondary)] truncate">
								{`${formatSeries(selectedFormRec.playerSeries || unknownSeriesLabel)} · ${formatSeries(selectedFormRec.opponentSeries || unknownSeriesLabel)}`}
							</p>
							{selectedFormRec.tags?.length > 0 && (
								<div className="flex flex-wrap gap-1 pt-0.5">
									{selectedFormRec.tags.map((tg) => (
										<span key={tg} className="px-2 py-0.5 rounded-full bg-[var(--surface-solid)] border border-[var(--border)] text-[10px] font-bold text-[var(--text-secondary)]">
											{tg}
										</span>
									))}
								</div>
							)}
						</div>
					)}
				</Panel>
			</div>

			{/* ── Row 3: Multi-dimensional Breakdown & Metagame Share ── */}
			<Panel className="flex flex-col gap-4">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<SectionEyebrow>{t("record.stats.seriesBreakdownTitle")}</SectionEyebrow>
					<SegmentedControl
						size="md"
						value={breakdownTab}
						onChange={setBreakdownTab}
						options={[
							{ value: "deck", label: t("record.stats.tabDeck") },
							{ value: "mySeries", label: t("record.stats.tabMySeries") },
							{ value: "oppSeries", label: t("record.stats.tabOpponentSeries") },
							{ value: "tags", label: t("record.stats.tabTags") },
						]}
					/>
				</div>

				<div className="flex flex-wrap items-center justify-between gap-2">
					<SegmentedControl
						size="sm"
						value={seriesSort}
						onChange={onChangeSeriesSort}
						options={[
							{ value: "total", label: t("record.stats.sortByTotal") },
							{ value: "winRate_desc", label: t("record.stats.sortByWinRateDesc") },
							{ value: "winRate_asc", label: t("record.stats.sortByWinRateAsc") },
							{ value: "wins_desc", label: t("record.stats.sortByWinsDesc") },
							{ value: "wins_asc", label: t("record.stats.sortByWinsAsc") },
						]}
					/>
					<SegmentedControl
						size="sm"
						value={minGames}
						onChange={setMinGames}
						options={[
							{ value: 0, label: t("record.stats.minGamesAll") },
							{ value: 3, label: t("record.stats.minGames3") },
							{ value: 5, label: t("record.stats.minGames5") },
						]}
					/>
				</div>

				{/* Metagame Share Bar (Opponent Series only) */}
				{shareSegments.length > 0 && (
					<div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-tint)] flex flex-col gap-2">
						<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
							{t("record.stats.metagameShare")}
						</span>
						<div className="h-3.5 w-full rounded-full overflow-hidden flex gap-px bg-[var(--surface-solid)]">
							{shareSegments.map((seg) => (
								<div
									key={seg.label}
									title={`${seg.label}: ${seg.count} (${seg.pct.toFixed(1)}%)`}
									style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
									className="h-full transition-all"
								/>
							))}
						</div>
						<div className="flex flex-wrap gap-x-4 gap-y-1">
							{shareSegments.map((seg) => (
								<div key={seg.label} className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
									<span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
									<span className="font-bold text-[var(--text)]">{seg.label}</span>
									<span>{`${seg.pct.toFixed(0)}%`}</span>
								</div>
							))}
						</div>
					</div>
				)}

				{/* Drill-down hint */}
				{(breakdownTab === "deck" || breakdownTab === "tags") && (
					<p className="text-[11px] text-[var(--text-muted)]">
						{breakdownTab === "deck" ? t("record.stats.deckDrillHint") : t("record.stats.tagDrillHint")}
					</p>
				)}

				{breakdownSorted.length === 0 ? (
					<p className="text-sm text-center text-[var(--text-muted)] py-8">
						{minGames > 0 ? t("record.stats.minGamesEmpty", { min: minGames }) : t("record.charts.noData")}
					</p>
				) : (
					<div className="flex flex-col gap-2">
						{breakdownSorted.map((item) => {
							const isDeckActive =
								breakdownTab === "deck" &&
								deckFilter &&
								deckFilter.series === item.series &&
								deckFilter.deck === item.deck;
							const isTagActive = breakdownTab === "tags" && tagFilter === item.name;
							const isClickable = breakdownTab === "deck" || breakdownTab === "tags";
							const handleClick =
								breakdownTab === "deck"
									? () => onToggleDeckFilter(item)
									: breakdownTab === "tags"
										? () => onToggleTagFilter(item.name)
										: undefined;

							return (
								<div
									key={item.name}
									onClick={handleClick}
									className={`flex items-center gap-3 rounded-xl px-2.5 py-2 border transition-all ${
										isDeckActive || isTagActive
											? "border-[var(--accent)] bg-[var(--accent-soft)]/40 ring-1 ring-[var(--accent)]"
											: "border-transparent hover:bg-[var(--surface-tint)]"
									} ${isClickable ? "cursor-pointer" : ""}`}>
									{breakdownTab === "deck" ? (
										<div className="shrink-0 w-36 sm:w-44 min-w-0 flex flex-col gap-0.5">
											<span className="text-[10px] text-[var(--text-muted)] truncate" title={item.series}>
												{formatSeries(item.series)}
											</span>
											<span className="text-xs font-bold text-[var(--text)] truncate" title={item.deck}>
												{item.deck}
											</span>
										</div>
									) : (
										<div className="shrink-0 w-36 sm:w-44 min-w-0 flex items-center gap-1.5">
											<span
												className="text-xs font-bold text-[var(--text)] truncate"
												title={item.name}>
												{breakdownTab === "tags" ? item.name : formatSeries(item.name)}
											</span>
											{breakdownTab === "oppSeries" && item.share && (
												<span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--surface-tint)] text-[var(--text-secondary)]">
													{`${Math.round(parseFloat(item.share))}%`}
												</span>
											)}
										</div>
									)}

									<div className="flex-1 flex h-5 rounded-full overflow-hidden bg-[var(--surface-tint)] border border-[var(--border)]/50">
										{item.wins > 0 && (
											<div className="bg-[var(--success)] h-full" style={{ width: `${(item.wins / item.total) * 100}%` }} />
										)}
										{item.draws > 0 && (
											<div className="bg-[var(--draw)] h-full" style={{ width: `${(item.draws / item.total) * 100}%` }} />
										)}
										{item.losses > 0 && (
											<div className="bg-[var(--error)] h-full" style={{ width: `${(item.losses / item.total) * 100}%` }} />
										)}
									</div>

									<div className="shrink-0 text-right w-28 sm:w-32">
										<span className="text-xs font-black text-[var(--text)]">{`${item.winRate}%`}</span>
										<span className="text-[10px] text-[var(--text-muted)] ml-1.5">
											{`${item.wins}W ${item.losses}L${item.draws > 0 ? ` ${item.draws}D` : ""}`}
										</span>
									</div>
								</div>
							);
						})}
					</div>
				)}
			</Panel>

			{/* ── Row 4: Full-Width Matchup Matrix ───────────────── */}
			<Panel className="flex flex-col gap-3">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						<SectionEyebrow>{t("record.stats.matchupTitle")}</SectionEyebrow>
						<p className="text-xs text-[var(--text-muted)] mt-1">
							{matrixRowMode === "deck" ? t("record.stats.matchupDeckDesc") : t("record.stats.matchupDesc")}
						</p>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<SegmentedControl
							size="sm"
							value={matrixRowMode}
							onChange={setMatrixRowMode}
							options={[
								{ value: "series", label: t("record.stats.matrixBySeries") },
								{ value: "deck", label: t("record.stats.matrixByDeck") },
							]}
						/>
						<SegmentedControl
							size="sm"
							value={matrixOppLimit}
							onChange={setMatrixOppLimit}
							options={[
								{ value: "top8", label: t("record.stats.matrixTop8") },
								{ value: "all", label: t("record.stats.matrixAll") },
							]}
						/>
						{activeMatrix.myRows.length > 0 && (
							<Button
								variant="secondary"
								size="sm"
								onClick={() => onExportMatrix(activeMatrix, formatMatrixRow, formatSeries)}>
								<Download size={13} />
								{t("record.stats.exportPNG")}
							</Button>
						)}
					</div>
				</div>

				{activeMatrix.myRows.length === 0 ? (
					<p className="text-sm text-center text-[var(--text-muted)] py-8">{t("record.charts.noData")}</p>
				) : (
					<div className="overflow-x-auto -mx-1 px-1">
						<table className="text-xs border-collapse w-full">
							<thead>
								<tr>
									<th className="sticky left-0 bg-[var(--surface-solid)] z-10 p-2 min-w-[140px] max-w-[180px]" />
									{activeMatrix.oppCols.map((col) => {
										const label = formatSeries(col);
										return (
											<th key={col} className="p-1.5 font-bold text-center min-w-[72px]">
												<span className="block truncate max-w-[84px] mx-auto text-[var(--text-secondary)] text-[11px]" title={label}>
													{label}
												</span>
											</th>
										);
									})}
								</tr>
							</thead>
							<tbody>
								{activeMatrix.myRows.map((row) => {
									const rowLabel = formatMatrixRow(row);
									return (
										<tr key={row} className="border-t border-[var(--border)]">
											<td
												className="sticky left-0 bg-[var(--surface-solid)] z-10 py-2 px-2.5 font-bold text-[var(--text)] truncate min-w-[140px] max-w-[180px]"
												title={rowLabel}>
												{rowLabel}
											</td>
											{activeMatrix.oppCols.map((col) => {
												const cell = activeMatrix.matrix[row]?.[col];
												if (!cell) {
													return (
														<td key={col} className="p-1.5 text-center text-[var(--text-muted)] opacity-35">
															—
														</td>
													);
												}
												const pct = ((cell.wins / cell.total) * 100).toFixed(0);
												return (
													<td
														key={col}
														className="p-1 text-center"
														title={`${rowLabel} vs ${formatSeries(col)}: ${pct}% (${t("record.stats.recordSummary", { wins: cell.wins, total: cell.total })})`}>
														<div
															className="rounded-lg flex flex-col items-center justify-center py-2 px-1"
															style={cellStyle(cell.wins, cell.total)}>
															<span className="font-black text-white leading-none">{`${pct}%`}</span>
															<span className="text-white/80 text-[10px] leading-none mt-1">
																{`${cell.wins}/${cell.total}`}
															</span>
														</div>
													</td>
												);
											})}
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				)}

				<div className="flex items-center gap-2 justify-end">
					<span className="text-[10px] text-[var(--text-muted)]">{t("record.stats.matchupLegend")}</span>
					<div className="flex rounded overflow-hidden h-2.5 w-24">
						{Array.from({ length: 10 }, (_, i) => {
							const hue = Math.round((i / 9) * 120);
							return (
								<div key={i} className="flex-1 h-full" style={{ backgroundColor: `hsla(${hue}, 55%, 46%, 0.84)` }} />
							);
						})}
					</div>
					<span className="text-[10px] font-bold text-[var(--success-strong)]">100%</span>
				</div>
			</Panel>
		</div>
	);
}

RecordAnalyticsTab.propTypes = {
	loading: PropTypes.bool.isRequired,
	fetchError: PropTypes.bool.isRequired,
	recordsCount: PropTypes.number.isRequired,
	searchedRecords: PropTypes.arrayOf(PropTypes.object).isRequired,
	summary: PropTypes.shape({
		total: PropTypes.number.isRequired,
		wins: PropTypes.number.isRequired,
		losses: PropTypes.number.isRequired,
		draws: PropTypes.number.isRequired,
		winRate: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
	}).isRequired,
	recentForm: PropTypes.array.isRequired,
	currentStreak: PropTypes.object,
	longestWinStreak: PropTypes.number.isRequired,
	trendData: PropTypes.array.isRequired,
	trendPeriod: PropTypes.string.isRequired,
	onChangeTrendPeriod: PropTypes.func.isRequired,
	goesFirstStats: PropTypes.shape({
		firstRate: PropTypes.number,
		firstTotal: PropTypes.number,
		secondRate: PropTypes.number,
		secondTotal: PropTypes.number,
		firstShare: PropTypes.number,
	}).isRequired,
	mySeriesWinRate: PropTypes.array.isRequired,
	opponentSeriesWinRate: PropTypes.array.isRequired,
	deckData: PropTypes.array.isRequired,
	tagData: PropTypes.array.isRequired,
	seriesSort: PropTypes.string.isRequired,
	onChangeSeriesSort: PropTypes.func.isRequired,
	deckFilter: PropTypes.shape({ series: PropTypes.string, deck: PropTypes.string }),
	onToggleDeckFilter: PropTypes.func.isRequired,
	tagFilter: PropTypes.string,
	onToggleTagFilter: PropTypes.func.isRequired,
	formatSeries: PropTypes.func.isRequired,
	unknownSeriesLabel: PropTypes.string.isRequired,
	unknownDeckLabel: PropTypes.string.isRequired,
	onExportMatrix: PropTypes.func.isRequired,
	onOpenExport: PropTypes.func.isRequired,
	onRefresh: PropTypes.func.isRequired,
	onClearSearchFilters: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};
