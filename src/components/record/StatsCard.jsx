/* eslint-disable react/prop-types */
import PropTypes from "prop-types";
import { useLocale } from "../../contexts/LocaleContext";
import { EXPORT_MODULE_IDS, EXPORT_CARD_THEMES } from "./exportModules.js";

// ── Stats Card (HTML → PNG via html-to-image) ────────────────────────────────
// Export poster is intentionally self-contained with explicit dark/light palettes
// (defined in exportModules.js) so exported PNGs look crisp regardless of UI theme.

function CardLabel({ children, pal }) {
	return (
		<div
			style={{
				fontSize: 9,
				fontWeight: 800,
				color: pal.muted,
				textTransform: "uppercase",
				letterSpacing: "0.09em",
				marginBottom: 8,
			}}>
			{children}
		</div>
	);
}

function CardTrendChart({ data, pal, notEnoughText }) {
	if (!data || data.length < 2) {
		return <div style={{ fontSize: 11, color: pal.muted, padding: "12px 0" }}>{notEnoughText}</div>;
	}
	const W = 480;
	const H = 128;
	const pL = 30;
	const pR = 10;
	const pT = 10;
	const pB = 22;
	const iW = W - pL - pR;
	const iH = H - pT - pB;
	const pts = data.map((d, i) => ({
		x: pL + (data.length === 1 ? iW / 2 : (i / (data.length - 1)) * iW),
		y: pT + iH - (d.winRate / 100) * iH,
		label: d.label,
	}));
	const linePts = pts.map((p) => `${p.x},${p.y}`).join(" ");
	const areaPts = `${pL},${pT + iH} ${linePts} ${pts[pts.length - 1].x},${pT + iH}`;
	const step = data.length <= 8 ? 1 : data.length <= 16 ? 2 : Math.ceil(data.length / 7);
	return (
		<svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
			{[0, 50, 100].map((pct) => {
				const gy = pT + iH - (pct / 100) * iH;
				return (
					<g key={pct}>
						<line
							x1={pL}
							y1={gy}
							x2={W - pR}
							y2={gy}
							stroke={pct === 50 ? pal.midLine : pal.gridLine}
							strokeWidth={pct === 50 ? 1 : 0.6}
							strokeDasharray={pct === 50 ? "4 3" : undefined}
						/>
						<text x={pL - 4} y={gy + 3.5} textAnchor="end" fontSize="8" fill={pal.muted}>
							{pct}%
						</text>
					</g>
				);
			})}
			<polygon points={areaPts} fill={pal.accentSoft} />
			<polyline
				points={linePts}
				fill="none"
				stroke={pal.accent}
				strokeWidth="2"
				strokeLinejoin="round"
				strokeLinecap="round"
			/>
			{pts.map((p, i) => (
				data.length <= 24 || i === 0 || i === pts.length - 1
					? <circle key={i} cx={p.x} cy={p.y} r="2.6" fill={pal.accent} stroke={pal.mod} strokeWidth="1.2" />
					: null
			))}
			{pts.map((p, i) => {
				if (i % step !== 0 && i !== pts.length - 1) return null;
				return (
					<text key={i} x={p.x} y={H - 4} textAnchor="middle" fontSize="8" fill={pal.muted}>
						{p.label}
					</text>
				);
			})}
		</svg>
	);
}

/* eslint-enable react/prop-types */

function StatModule({ id, stats, pal, fullSpan, formatSeries }) {
	const { t } = useLocale();
	const box = {
		background: pal.mod,
		border: pal.bdr,
		borderRadius: 12,
		padding: "14px 16px",
		gridColumn: fullSpan ? "1 / -1" : "span 1",
		display: "flex",
		flexDirection: "column",
		justifyContent: "space-between",
	};
	const noData = (msg = t("record.charts.noData")) => (
		<div style={{ fontSize: 11, color: pal.muted }}>{msg}</div>
	);

	if (id === "overview") {
		const draws = stats.draws ?? 0;
		const items = [
			{ v: stats.total, l: t("record.stats.totalLabel"), c: pal.text },
			{ v: stats.wins, l: t("record.stats.winsLabel"), c: pal.win },
			{ v: stats.losses, l: t("record.stats.lossesLabel"), c: pal.lose },
			...(draws > 0 ? [{ v: draws, l: t("record.stats.drawsLabel"), c: pal.draw }] : []),
			{ v: `${stats.winRate}%`, l: t("record.stats.winRateLabel"), c: pal.accent },
		];
		return (
			<div style={box}>
				<CardLabel pal={pal}>{t("record.cardLabels.overview")}</CardLabel>
				<div style={{ display: "flex", alignItems: "center" }}>
					{items.map((it, i, arr) => (
						<div
							key={i}
							style={{
								flex: 1,
								textAlign: "center",
								padding: "0 4px",
								borderRight: i < arr.length - 1 ? `1px solid ${pal.rule}` : "none",
							}}>
							<div style={{ fontSize: 24, fontWeight: 800, color: it.c, lineHeight: 1.1 }}>{it.v}</div>
							<div style={{ fontSize: 10, color: pal.muted, marginTop: 4 }}>{it.l}</div>
						</div>
					))}
				</div>
			</div>
		);
	}

	if (id === "streak") {
		const color = !stats.currentStreak
			? pal.muted
			: stats.currentStreak.result === "win"
				? pal.win
				: stats.currentStreak.result === "lose"
					? pal.lose
					: pal.draw;
		return (
			<div style={box}>
				<CardLabel pal={pal}>{t("record.exportModules.streak")}</CardLabel>
				{!stats.currentStreak ? noData() : (
					<div style={{ fontSize: 24, fontWeight: 800, color }}>
						{stats.currentStreak.result === "win"
							? t("record.stats.streakWin", { count: stats.currentStreak.count })
							: stats.currentStreak.result === "lose"
								? t("record.stats.streakLose", { count: stats.currentStreak.count })
								: t("record.stats.streakDraw", { count: stats.currentStreak.count })}
					</div>
				)}
			</div>
		);
	}

	if (id === "bestStreak") {
		return (
			<div style={box}>
				<CardLabel pal={pal}>{t("record.cardLabels.bestStreak")}</CardLabel>
				<div style={{ fontSize: 24, fontWeight: 800, color: pal.text }}>
					{stats.longestWinStreak}{" "}
					<span style={{ fontSize: 13, fontWeight: 600, color: pal.muted }}>
						{t("record.stats.matchesUnit")}
					</span>
				</div>
			</div>
		);
	}

	if (id === "goesFirst") {
		const sides = [
			{ l: t("record.cardLabels.first"), rate: stats.goesFirst.firstRate, total: stats.goesFirst.firstTotal },
			{ l: t("record.cardLabels.second"), rate: stats.goesFirst.secondRate, total: stats.goesFirst.secondTotal },
		];
		return (
			<div style={box}>
				<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
					<span style={{ fontSize: 9, fontWeight: 800, color: pal.muted, textTransform: "uppercase", letterSpacing: "0.09em" }}>
						{t("record.cardLabels.goesFirst")}
					</span>
					{stats.goesFirst.firstShare !== null && stats.goesFirst.firstShare !== undefined && (
						<span style={{ fontSize: 9, fontWeight: 700, color: pal.accent }}>
							{t("record.stats.firstShare", { rate: stats.goesFirst.firstShare })}
						</span>
					)}
				</div>
				<div style={{ display: "flex" }}>
					{sides.map((s, i) => (
						<div
							key={i}
							style={{
								flex: 1,
								textAlign: "center",
								borderRight: i === 0 ? `1px solid ${pal.rule}` : "none",
								padding: "0 6px",
							}}>
							<div style={{ fontSize: 10, color: pal.muted, marginBottom: 4 }}>{s.l}</div>
							<div style={{ fontSize: 21, fontWeight: 800, color: pal.text }}>
								{s.total > 0 ? `${s.rate}%` : "—"}
							</div>
							<div style={{ fontSize: 9, color: pal.dim, marginTop: 2 }}>
								{t("record.stats.gamesCount", { count: s.total })}
							</div>
						</div>
					))}
				</div>
			</div>
		);
	}

	if (id === "topDecks") {
		return (
			<div style={box}>
				<CardLabel pal={pal}>{t("record.exportModules.topDecks")}</CardLabel>
				{!stats.topDecks.length ? noData() : stats.topDecks.slice(0, 3).map((d, i) => (
					<div
						key={i}
						style={{
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							gap: 8,
							marginBottom: i < Math.min(stats.topDecks.length, 3) - 1 ? 8 : 0,
						}}>
						<div style={{ minWidth: 0 }}>
							<div style={{ fontSize: 11, fontWeight: 700, color: pal.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
								{formatSeries(d.series)}
							</div>
							<div style={{ fontSize: 10, color: pal.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
								{d.deck}
							</div>
						</div>
						<div style={{ fontSize: 10, fontWeight: 700, color: pal.muted, whiteSpace: "nowrap" }}>
							{`${t("record.stats.gamesCount", { count: d.total })} · `}
							<span style={{ color: pal.text }}>{`${d.winRate}%`}</span>
						</div>
					</div>
				))}
			</div>
		);
	}

	if (id === "bestDeck") {
		return (
			<div style={box}>
				<CardLabel pal={pal}>{t("record.cardLabels.bestDeck")}</CardLabel>
				{!stats.bestDeck ? noData(t("record.cardLabels.noDataMinGames")) : (
					<>
						<div style={{ fontSize: 26, fontWeight: 800, color: pal.accent, marginBottom: 4 }}>
							{`${stats.bestDeck.winRate}%`}
						</div>
						<div style={{ fontSize: 11, fontWeight: 700, color: pal.text }}>
							{formatSeries(stats.bestDeck.series)}
						</div>
						<div style={{ fontSize: 10, color: pal.muted, marginTop: 1 }}>{stats.bestDeck.deck}</div>
					</>
				)}
			</div>
		);
	}

	if (id === "hardestOpp") {
		return (
			<div style={box}>
				<CardLabel pal={pal}>{t("record.exportModules.hardestOpp")}</CardLabel>
				{!stats.hardestOpp ? noData(t("record.cardLabels.noDataMinGames")) : (
					<>
						<div style={{ fontSize: 26, fontWeight: 800, color: pal.lose, marginBottom: 4 }}>
							{`${stats.hardestOpp.winRate}%`}
						</div>
						<div style={{ fontSize: 11, fontWeight: 700, color: pal.text }}>
							{formatSeries(stats.hardestOpp.name)}
						</div>
						<div style={{ fontSize: 10, color: pal.muted, marginTop: 1 }}>
							{t("record.stats.gamesCount", { count: stats.hardestOpp.total })}
						</div>
					</>
				)}
			</div>
		);
	}

	if (id === "easiestOpp") {
		return (
			<div style={box}>
				<CardLabel pal={pal}>{t("record.exportModules.easiestOpp")}</CardLabel>
				{!stats.easiestOpp ? noData(t("record.cardLabels.noDataMinGames")) : (
					<>
						<div style={{ fontSize: 26, fontWeight: 800, color: pal.win, marginBottom: 4 }}>
							{`${stats.easiestOpp.winRate}%`}
						</div>
						<div style={{ fontSize: 11, fontWeight: 700, color: pal.text }}>
							{formatSeries(stats.easiestOpp.name)}
						</div>
						<div style={{ fontSize: 10, color: pal.muted, marginTop: 1 }}>
							{t("record.stats.gamesCount", { count: stats.easiestOpp.total })}
						</div>
					</>
				)}
			</div>
		);
	}

	if (id === "topTags") {
		return (
			<div style={box}>
				<CardLabel pal={pal}>{t("record.exportModules.topTags")}</CardLabel>
				{!stats.topTags.length ? noData() : stats.topTags.slice(0, 3).map((tg, i) => (
					<div
						key={i}
						style={{
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: i < Math.min(stats.topTags.length, 3) - 1 ? 8 : 0,
						}}>
						<div style={{ fontSize: 11, fontWeight: 700, color: pal.text }}>{tg.name}</div>
						<div style={{ fontSize: 10, fontWeight: 700, color: pal.muted }}>
							{`${t("record.stats.gamesCount", { count: tg.total })} · `}
							<span style={{ color: pal.text }}>{`${tg.winRate}%`}</span>
						</div>
					</div>
				))}
			</div>
		);
	}

	if (id === "trend") {
		return (
			<div style={box}>
				<CardLabel pal={pal}>{t("record.cardLabels.trend")}</CardLabel>
				<CardTrendChart data={stats.trendData} pal={pal} notEnoughText={t("record.stats.trendNotEnough")} />
			</div>
		);
	}

	return null;
}

StatModule.propTypes = {
	id: PropTypes.string.isRequired,
	stats: PropTypes.object.isRequired,
	pal: PropTypes.object.isRequired,
	fullSpan: PropTypes.bool,
	formatSeries: PropTypes.func.isRequired,
};

function StatsCardView({
	selectedIds,
	stats,
	username,
	dateLabel,
	cardRef,
	cardTheme = "dark",
	formatSeries = (v) => v,
}) {
	const { t } = useLocale();
	const pal = EXPORT_CARD_THEMES[cardTheme] || EXPORT_CARD_THEMES.dark;
	const exportModulesLocal = EXPORT_MODULE_IDS.map((m) => ({
		...m,
		label: t(`record.exportModules.${m.id}`) || m.id,
	}));
	const ordered = exportModulesLocal.filter((m) => selectedIds.includes(m.id));

	// Full-span modules: overview and trend; plus smart span if an odd half module is alone in its row
	const isFullBase = (m) => m.id === "overview" || m.id === "trend";
	const halfIndices = ordered.reduce((acc, m, idx) => {
		if (!isFullBase(m)) acc.push(idx);
		return acc;
	}, []);
	const trailingOddIdx = halfIndices.length % 2 === 1 ? halfIndices[halfIndices.length - 1] : -1;

	return (
		<div
			ref={cardRef}
			style={{
				width: 560,
				background: pal.bg,
				padding: 0,
				fontFamily: "system-ui, -apple-system, sans-serif",
				boxSizing: "border-box",
				borderRadius: 16,
				overflow: "hidden",
				border: pal.bdr,
			}}>
			{/* Emerald WS accent top stripe */}
			<div style={{ height: 4, background: `linear-gradient(90deg, ${pal.accent}, #16a34a)` }} />

			<div style={{ padding: 24 }}>
				{/* Header */}
				<div style={{ marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
					<div>
						<div style={{ fontSize: 20, fontWeight: 800, color: pal.text, lineHeight: 1.15 }}>
							{username || t("record.export.defaultTitle")}
						</div>
						<div style={{ fontSize: 10, color: pal.muted, marginTop: 4 }}>
							{"Weiss Schwarz · cardtoolbox.org"}
						</div>
					</div>
					<div
						style={{
							fontSize: 10,
							fontWeight: 700,
							color: pal.accent,
							background: pal.accentSoft,
							padding: "4px 10px",
							borderRadius: 999,
						}}>
						{dateLabel}
					</div>
				</div>

				<div style={{ height: 1, background: pal.rule, marginBottom: 14 }} />

				{/* 2-Column Grid */}
				<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
					{ordered.map((m, idx) => (
						<StatModule
							key={m.id}
							id={m.id}
							stats={stats}
							pal={pal}
							fullSpan={isFullBase(m) || idx === trailingOddIdx}
							formatSeries={formatSeries}
						/>
					))}
				</div>

				{/* Footer */}
				<div style={{ height: 1, background: pal.rule, marginTop: 14, marginBottom: 10 }} />
				<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
					<span style={{ fontSize: 9, fontWeight: 700, color: pal.dim }}>cardtoolbox.org</span>
					<span style={{ fontSize: 9, fontWeight: 700, color: pal.dim }}>{`@${username || "user"}`}</span>
				</div>
			</div>
		</div>
	);
}

StatsCardView.propTypes = {
	selectedIds: PropTypes.arrayOf(PropTypes.string).isRequired,
	stats: PropTypes.object.isRequired,
	username: PropTypes.string,
	dateLabel: PropTypes.string,
	cardRef: PropTypes.object,
	cardTheme: PropTypes.oneOf(["dark", "light"]),
	formatSeries: PropTypes.func,
};

export default StatsCardView;
