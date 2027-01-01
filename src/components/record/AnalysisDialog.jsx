import React from "react";
import PropTypes from "prop-types";
import { X as XIcon } from "lucide-react";
import RecordDialog from "./RecordDialog.jsx";
import { sortBreakdown } from "../../utils/recordStats.js";

export default function AnalysisDialog({
	onClose,
	analysisTab,
	setAnalysisTab,
	seriesSort,
	setSeriesSort,
	trendPeriod,
	setTrendPeriod,
	summary,
	recentForm,
	currentStreak,
	longestWinStreak,
	trendData,
	goesFirstStats,
	mySeriesWinRate,
	opponentSeriesWinRate,
	tagData,
	deckData,
	matchupMatrix,
	onSelectDeck,
	onExportMatrix,
	t,
}) {
	const { total: totalMatches, wins, losses, winRate } = summary;

	return (
		<RecordDialog
			open
			onClose={onClose}
			panelClassName="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl overflow-hidden shadow-2xl bg-[var(--surface-elevated)] border border-[var(--border)]">
			{/* Header */}
			<div className="px-5 py-4 bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-between shrink-0">
				<p className="font-bold text-base">{t("record.stats.analysisTitle")}</p>
				<button onClick={onClose} className="opacity-75 hover:opacity-100 transition-opacity">
					<XIcon size={16} />
				</button>
			</div>

			{/* Tab bar */}
			<div className="px-5 pt-4 shrink-0">
				<div className="flex bg-[var(--surface-tint)] rounded-xl p-1">
					{[
						{ idx: 0, label: t("record.stats.tabForm") },
						{ idx: 1, label: t("record.stats.tabMySeries") },
						{ idx: 2, label: t("record.stats.tabOpponentSeries") },
						{ idx: 3, label: t("record.stats.tabMatchup") },
						{ idx: 4, label: t("record.stats.tabTags") },
						{ idx: 5, label: t("record.stats.tabDeck") },
					].map(({ idx, label }) => (
						<button
							key={idx}
							onClick={() => setAnalysisTab(idx)}
							className={`flex-1 py-1.5 text-xs rounded-lg font-bold transition-all duration-200 ${
								analysisTab === idx
									? "bg-[var(--surface-solid)] text-[var(--accent)] shadow-sm"
									: "text-[var(--text-secondary)] opacity-75 hover:opacity-100"
							}`}>
							{label}
						</button>
					))}
				</div>
			</div>

			{/* Content */}
			<div className="flex-1 overflow-auto p-5">
				{/* Tab 0: Recent Form */}
				{analysisTab === 0 && (
					<div>
						<div className="flex items-center gap-3 mb-2">
							<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
								{t("record.stats.recentFormTitle")}
							</span>
							<div className="flex-1 border-t border-[var(--border)]" />
						</div>
						<p className="text-xs text-[var(--text-muted)] mb-4">{t("record.stats.recentFormDesc")}</p>
						<div className="flex flex-wrap gap-1.5 mb-4">
							{recentForm.length === 0 ? (
								<p className="text-sm text-[var(--text-muted)]">{t("record.charts.noData")}</p>
							) : (
								recentForm.map((rec, i) => (
									<div
										key={rec._id || i}
										title={new Date(rec.timestamp).toLocaleDateString()}
										className={`w-8 h-8 rounded-lg flex items-center justify-center text-white text-[10px] font-black select-none ${
											rec.result === "win"
												? "bg-[var(--success)]"
												: rec.result === "lose"
													? "bg-[var(--error)]"
													: "bg-[var(--draw)]"
										}`}>
										{rec.result === "win" ? "W" : rec.result === "lose" ? "L" : "D"}
									</div>
								))
							)}
						</div>
						{currentStreak && (
							<div className="flex flex-wrap gap-2 mb-5">
								<span
									className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold ${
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
								<span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-[var(--card-background)] text-[var(--text-secondary)]">
									{t("record.stats.longestStreak", { count: longestWinStreak })}
								</span>
							</div>
						)}
						<div className="flex items-center gap-3 mb-3">
							<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
								{t("record.stats.basicSection")}
							</span>
							<div className="flex-1 border-t border-[var(--border)]" />
						</div>
						<div className="grid grid-cols-2 gap-2">
							{[
								{ label: t("record.stats.totalLabel"), value: totalMatches, color: "text-[var(--text)]" },
								{ label: t("record.stats.winRateLabel"), value: `${winRate}%`, color: "text-[var(--success)]" },
								{ label: t("record.stats.winsLabel"), value: wins, color: "text-[var(--success)]" },
								{ label: t("record.stats.lossesLabel"), value: losses, color: "text-[var(--error)]" },
							].map(({ label, value, color }) => (
								<div key={label} className="border border-[var(--border)] rounded-xl p-3 flex flex-col gap-0.5 bg-[var(--surface-tint)]">
									<span className={`text-2xl font-black ${color}`}>{value}</span>
									<span className="text-[10px] font-bold uppercase tracking-wide text-[var(--text-muted)]">{label}</span>
								</div>
							))}
						</div>

						{/* Trend chart */}
						<div className="flex items-center gap-3 mt-5 mb-2">
							<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
								{t("record.stats.trendTitle")}
							</span>
							<div className="flex-1 border-t border-[var(--border)]" />
							<div className="inline-flex border border-[var(--border)] rounded-lg overflow-hidden">
								{[
									{ key: "month", label: t("record.stats.trendMonth") },
									{ key: "week", label: t("record.stats.trendWeek") },
								].map((opt) => (
									<button
										key={opt.key}
										onClick={() => setTrendPeriod(opt.key)}
										className={`px-2.5 py-1 text-[10px] font-bold border-r border-[var(--border)] last:border-r-0 transition-colors ${
											trendPeriod === opt.key
												? "bg-[var(--accent)] text-[var(--accent-fg)]"
												: "bg-transparent text-[var(--text)] hover:bg-[var(--surface-tint)]"
										}`}>
										{opt.label}
									</button>
								))}
							</div>
						</div>
						{trendData.length < 2 ? (
							<p className="text-xs text-center text-[var(--text-muted)] py-4">{t("record.stats.trendNotEnough")}</p>
						) : (() => {
							const cW = 400;
							const cH = 130;
							const pL = 32;
							const pR = 6;
							const pT = 10;
							const pB = 22;
							const iW = cW - pL - pR;
							const iH = cH - pT - pB;
							const maxTotal = Math.max(...trendData.map((d) => d.total));
							const pts = trendData.map((d, i) => ({
								...d,
								x: pL + (trendData.length === 1 ? iW / 2 : (i / (trendData.length - 1)) * iW),
								y: pT + iH - (d.winRate / 100) * iH,
							}));
							const step = trendData.length <= 8 ? 1 : trendData.length <= 14 ? 2 : Math.ceil(trendData.length / 7);
							return (
								<svg viewBox={`0 0 ${cW} ${cH}`} className="w-full" style={{ height: "auto" }}>
									{[0, 50, 100].map((pct) => {
										const gy = pT + iH - (pct / 100) * iH;
										return (
											<g key={pct}>
												<line
													x1={pL}
													y1={gy}
													x2={cW - pR}
													y2={gy}
													stroke={pct === 50 ? "var(--primary)" : "var(--border)"}
													strokeWidth={pct === 50 ? 1 : 0.5}
													strokeDasharray={pct === 50 ? "4 3" : undefined}
												/>
												<text x={pL - 3} y={gy + 3.5} textAnchor="end" fontSize="7.5" fill="var(--text-muted)">
													{pct}%
												</text>
											</g>
										);
									})}
									{pts.map((pt, i) => {
										const bW = Math.min((iW / trendData.length) * 0.55, 20);
										const bH = maxTotal > 0 ? (pt.total / maxTotal) * iH * 0.28 : 0;
										return (
											<rect
												key={i}
												x={pt.x - bW / 2}
												y={pT + iH - bH}
												width={bW}
												height={bH}
												fill="var(--card-background)"
												rx="2"
											/>
										);
									})}
									<polyline
										points={pts.map((pt) => `${pt.x},${pt.y}`).join(" ")}
										fill="none"
										stroke="var(--text-muted)"
										strokeWidth="1.8"
										strokeLinejoin="round"
										strokeLinecap="round"
									/>
									{pts.map((pt, i) => (
										<circle key={i} cx={pt.x} cy={pt.y} r="3" fill="var(--text-muted)" stroke="white" strokeWidth="1.2">
											<title>
												{`${pt.key}  ${pt.winRate.toFixed(0)}%  (${t("record.stats.recordSummary", { wins: pt.wins, total: pt.total })})`}
											</title>
										</circle>
									))}
									{pts.map((pt, i) => {
										if (i % step !== 0 && i !== pts.length - 1) return null;
										return (
											<text key={i} x={pt.x} y={cH - 4} textAnchor="middle" fontSize="8" fill="var(--text-muted)">
												{pt.label}
											</text>
										);
									})}
								</svg>
							);
						})()}
					</div>
				)}

				{/* Goes first stats (Tab 0) */}
				{analysisTab === 0 && (goesFirstStats.firstTotal > 0 || goesFirstStats.secondTotal > 0) && (
					<div className="mt-4 border border-[var(--border)] rounded-2xl p-4 bg-[var(--surface-tint)]">
						<div className="flex items-center gap-3 mb-3">
							<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
								{t("record.stats.goesFirstTitle")}
							</span>
							<div className="flex-1 border-t border-[var(--border)]" />
						</div>
						<div className="grid grid-cols-2 gap-3">
							{[
								{
									label: t("record.form.goesFirst.first"),
									count: goesFirstStats.firstTotal,
									rate: goesFirstStats.firstRate,
								},
								{
									label: t("record.form.goesFirst.second"),
									count: goesFirstStats.secondTotal,
									rate: goesFirstStats.secondRate,
								},
							].map(({ label, count, rate }) => (
								<div key={label} className="text-center p-3 rounded-xl bg-[var(--card-background)]">
									<p className="text-[10px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-1">{label}</p>
									<p className="text-2xl font-black text-[var(--text-muted)]">{rate === null ? "—" : `${rate}%`}</p>
									<p className="text-[11px] text-[var(--text-muted)]">
										{count} {t("record.stats.matchesUnit")}
									</p>
								</div>
							))}
						</div>
					</div>
				)}

				{/* Tabs 1, 2, 4, 5: Series / Tags / Deck breakdown */}
				{(analysisTab === 1 || analysisTab === 2 || analysisTab === 4 || analysisTab === 5) && (() => {
					const baseData =
						analysisTab === 1
							? mySeriesWinRate
							: analysisTab === 2
								? opponentSeriesWinRate
								: analysisTab === 4
									? tagData
									: deckData;
					const desc =
						analysisTab === 1
							? t("record.stats.mySeriesDesc")
							: analysisTab === 2
								? t("record.stats.opponentSeriesDesc")
								: analysisTab === 4
									? t("record.stats.tagsDesc")
									: t("record.stats.deckDesc");
					const sorted = sortBreakdown(baseData, seriesSort);
					const sortOptions = [
						{ key: "total", label: t("record.stats.sortByTotal") },
						{ key: "winRate_desc", label: t("record.stats.sortByWinRateDesc") },
						{ key: "winRate_asc", label: t("record.stats.sortByWinRateAsc") },
						{ key: "wins_desc", label: t("record.stats.sortByWinsDesc") },
						{ key: "wins_asc", label: t("record.stats.sortByWinsAsc") },
					];
					return (
						<div>
							<div className="flex items-center gap-3 mb-2">
								<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
									{t("record.stats.seriesBreakdownTitle")}
								</span>
								<div className="flex-1 border-t border-[var(--border)]" />
							</div>
							<p className="text-xs text-[var(--text-muted)] mb-3">{desc}</p>
							<div className="inline-flex border border-[var(--border)] rounded-lg overflow-hidden mb-4">
								{sortOptions.map((opt) => (
									<button
										key={opt.key}
										onClick={() => setSeriesSort(opt.key)}
										className={`px-3 py-1.5 text-[11px] font-bold border-r border-[var(--border)] last:border-r-0 transition-colors ${
											seriesSort === opt.key
												? "bg-[var(--accent)] text-[var(--accent-fg)]"
												: "bg-transparent text-[var(--text)] hover:bg-[var(--surface-tint)]"
										}`}>
										{opt.label}
									</button>
								))}
							</div>
							{sorted.length === 0 ? (
								<p className="text-sm text-center text-[var(--text-muted)] py-8">{t("record.charts.noData")}</p>
							) : (
								<div className="flex flex-col gap-2.5">
									{sorted.map((item) => (
										<div
											key={item.name}
											className={`flex items-center gap-3 ${
												analysisTab === 5
													? "cursor-pointer rounded-xl px-2 py-1 -mx-2 hover:bg-[var(--card-background)] transition-colors"
													: ""
											}`}
											onClick={analysisTab === 5 ? () => onSelectDeck(item) : undefined}>
											{analysisTab === 5 ? (
												<div className="shrink-0 w-32 flex flex-col gap-0.5 min-w-0">
													<span className="text-[10px] text-[var(--text-muted)] truncate" title={item.series}>
														{item.series}
													</span>
													<span className="text-xs font-medium text-[var(--text)] truncate" title={item.deck}>
														{item.deck}
													</span>
												</div>
											) : (
												<span className="text-xs text-[var(--text)] truncate shrink-0 w-24">{item.name}</span>
											)}
											<div
												className={`flex-1 flex rounded-full overflow-hidden bg-[var(--card-background)] ${
													analysisTab === 5 ? "h-8" : "h-5"
												}`}>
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
											<div className="shrink-0 text-right w-20">
												<span className="text-xs font-bold text-[var(--text-muted)]">{item.winRate}%</span>
												<span className="text-[10px] text-[var(--text-muted)] ml-1">
													{t("record.stats.gamesCount", { count: item.total })}
												</span>
											</div>
										</div>
									))}
								</div>
							)}
						</div>
					);
				})()}

				{/* Tab 3: Matchup Matrix */}
				{analysisTab === 3 && (() => {
					const { matrix, myRows, oppCols } = matchupMatrix;
					const cellStyle = (w, tot) => {
						if (!tot) return {};
						const hue = Math.round((w / tot) * 120);
						return { backgroundColor: `hsla(${hue}, 55%, 48%, 0.80)` };
					};
					return (
						<div>
							<div className="flex items-center gap-3 mb-2">
								<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
									{t("record.stats.matchupTitle")}
								</span>
								<div className="flex-1 border-t border-[var(--border)]" />
								{myRows.length > 0 && (
									<button
										onClick={onExportMatrix}
										className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--text-muted)] hover:text-[var(--text-muted)] transition-colors">
										{t("record.stats.exportPNG")}
									</button>
								)}
							</div>
							<p className="text-xs text-[var(--text-muted)] mb-4">{t("record.stats.matchupDesc")}</p>
							{myRows.length === 0 ? (
								<p className="text-sm text-center text-[var(--text-muted)] py-8">{t("record.charts.noData")}</p>
							) : (
								<div className="overflow-x-auto">
									<table className="text-[11px] border-collapse w-full">
										<thead>
											<tr>
												<th className="sticky left-0 bg-[var(--surface-elevated)] z-10 p-2 min-w-[88px] max-w-[88px]" />
												{oppCols.map((col) => (
													<th key={col} className="p-1.5 font-bold text-center min-w-[56px]">
														<span className="block truncate max-w-[56px] text-[var(--text-secondary)] text-[10px]" title={col}>
															{col}
														</span>
													</th>
												))}
											</tr>
										</thead>
										<tbody>
											{myRows.map((row) => (
												<tr key={row} className="border-t border-[var(--border)]">
													<td className="sticky left-0 bg-[var(--surface-elevated)] z-10 py-2 px-2 font-bold text-[var(--text)] truncate max-w-[88px]" title={row}>
														{row}
													</td>
													{oppCols.map((col) => {
														const cell = matrix[row]?.[col];
														if (!cell) {
															return (
																<td key={col} className="p-1.5 text-center text-[var(--text-muted)] opacity-30">—</td>
															);
														}
														return (
															<td
																key={col}
																className="p-1 text-center"
																title={`${((cell.wins / cell.total) * 100).toFixed(0)}%  ${t("record.stats.recordSummary", { wins: cell.wins, total: cell.total })}`}>
																<div
																	className="rounded-md flex flex-col items-center justify-center py-1.5 px-1"
																	style={cellStyle(cell.wins, cell.total)}>
																	<span className="font-black text-white leading-none">
																		{((cell.wins / cell.total) * 100).toFixed(0)}%
																	</span>
																	<span className="text-white/70 text-[9px] leading-none mt-0.5">
																		{cell.wins}/{cell.total}
																	</span>
																</div>
															</td>
														);
													})}
												</tr>
											))}
										</tbody>
									</table>
								</div>
							)}
							{/* Legend */}
							<div className="flex items-center gap-2 mt-4 justify-end">
								<span className="text-[10px] text-[var(--text-muted)]">{t("record.stats.matchupLegend")}</span>
								<div className="flex rounded overflow-hidden h-3 w-20">
									{Array.from({ length: 10 }, (_, i) => {
										const hue = Math.round((i / 9) * 120);
										return (
											<div key={i} className="flex-1 h-full" style={{ backgroundColor: `hsla(${hue}, 55%, 48%, 0.80)` }} />
										);
									})}
								</div>
								<span className="text-[10px] font-bold text-[var(--success-strong)]">100%</span>
							</div>
						</div>
					);
				})()}
			</div>

			{/* Footer */}
			<div className="px-5 py-3 border-t border-[var(--border)] flex justify-end shrink-0">
				<button
					onClick={onClose}
					className="px-5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold hover:bg-[var(--accent-hover)] transition-colors">
					{t("record.stats.close")}
				</button>
			</div>
		</RecordDialog>
	);
}

AnalysisDialog.propTypes = {
	onClose: PropTypes.func.isRequired,
	analysisTab: PropTypes.number.isRequired,
	setAnalysisTab: PropTypes.func.isRequired,
	seriesSort: PropTypes.string.isRequired,
	setSeriesSort: PropTypes.func.isRequired,
	trendPeriod: PropTypes.string.isRequired,
	setTrendPeriod: PropTypes.func.isRequired,
	summary: PropTypes.shape({
		total: PropTypes.number,
		wins: PropTypes.number,
		losses: PropTypes.number,
		winRate: PropTypes.string,
	}).isRequired,
	recentForm: PropTypes.array.isRequired,
	currentStreak: PropTypes.object,
	longestWinStreak: PropTypes.number.isRequired,
	trendData: PropTypes.array.isRequired,
	goesFirstStats: PropTypes.shape({
		firstRate: PropTypes.number,
		firstTotal: PropTypes.number,
		secondRate: PropTypes.number,
		secondTotal: PropTypes.number,
	}).isRequired,
	mySeriesWinRate: PropTypes.array.isRequired,
	opponentSeriesWinRate: PropTypes.array.isRequired,
	tagData: PropTypes.array.isRequired,
	deckData: PropTypes.array.isRequired,
	matchupMatrix: PropTypes.shape({
		matrix: PropTypes.object,
		myRows: PropTypes.array,
		oppCols: PropTypes.array,
	}).isRequired,
	onSelectDeck: PropTypes.func.isRequired,
	onExportMatrix: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};
