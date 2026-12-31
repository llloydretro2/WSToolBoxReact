/**
 * Pure statistics calculations for Match Records.
 * Zero React / DOM dependencies — safe to test directly in Node.
 * All callers MUST pass `searchedRecords` (the single filtered metric source).
 */

function toWinRate(wins, total) {
	return total > 0 ? ((wins / total) * 100).toFixed(1) : "0.0";
}

function tallyResult(bucket, result) {
	bucket.total++;
	if (result === "win") bucket.wins++;
	else if (result === "lose") bucket.losses++;
	else bucket.draws++;
}

export function computeSummary(records) {
	const total = records.length;
	let wins = 0;
	let losses = 0;
	for (const rec of records) {
		if (rec.result === "win") wins++;
		else if (rec.result === "lose") losses++;
	}
	return { total, wins, losses, winRate: toWinRate(wins, total) };
}

export function computeSeriesWinRate(records, field, unknownLabel) {
	const map = {};
	records.forEach((rec) => {
		const key = rec[field] || unknownLabel;
		if (!map[key]) map[key] = { total: 0, wins: 0, losses: 0, draws: 0 };
		tallyResult(map[key], rec.result);
	});
	return Object.entries(map)
		.map(([name, s]) => ({
			name,
			...s,
			winRate: toWinRate(s.wins, s.total),
		}))
		.sort((a, b) => b.total - a.total);
}

export function computeRecentForm(records, limit = 15) {
	return records.slice(0, limit).reverse();
}

export function computeCurrentStreak(records) {
	if (!records.length) return null;
	const first = records[0].result;
	let count = 0;
	for (const rec of records) {
		if (rec.result === first) count++;
		else break;
	}
	return { result: first, count };
}

export function computeLongestWinStreak(records) {
	if (!records.length) return 0;
	let max = 0;
	let cur = 0;
	const sorted = [...records].sort(
		(a, b) => new Date(a.timestamp) - new Date(b.timestamp)
	);
	for (const rec of sorted) {
		if (rec.result === "win") {
			cur++;
			if (cur > max) max = cur;
		} else {
			cur = 0;
		}
	}
	return max;
}

export function computeTrendData(records, period = "month") {
	if (!records.length) return [];
	const groups = {};
	records.forEach((rec) => {
		const date = new Date(rec.timestamp);
		let key;
		if (period === "week") {
			const d = new Date(date);
			d.setHours(0, 0, 0, 0);
			d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday
			key = d.toISOString().split("T")[0];
		} else {
			key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
		}
		if (!groups[key]) groups[key] = { total: 0, wins: 0 };
		groups[key].total++;
		if (rec.result === "win") groups[key].wins++;
	});
	return Object.entries(groups)
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([key, s]) => ({
			key,
			...s,
			winRate: s.total > 0 ? (s.wins / s.total) * 100 : 0,
			label:
				period === "week"
					? key.slice(5).replace("-", "/")
					: key.slice(2).replace("-", "/"),
		}));
}

export function computeMatchupMatrix(records, unknownLabel) {
	const matrix = {};
	const mySeriesSet = new Set();
	const oppSeriesSet = new Set();
	records.forEach((rec) => {
		const ms = rec.playerSeries || unknownLabel;
		const os = rec.opponentSeries || unknownLabel;
		mySeriesSet.add(ms);
		oppSeriesSet.add(os);
		if (!matrix[ms]) matrix[ms] = {};
		if (!matrix[ms][os]) matrix[ms][os] = { total: 0, wins: 0 };
		matrix[ms][os].total++;
		if (rec.result === "win") matrix[ms][os].wins++;
	});
	return {
		matrix,
		myRows: [...mySeriesSet].sort(),
		oppCols: [...oppSeriesSet].sort(),
	};
}

export function computeDeckData(records, unknownSeries, unknownDeck) {
	const map = {};
	records.forEach((rec) => {
		const series = rec.playerSeries || unknownSeries;
		const deck = rec.playerDeckName || unknownDeck;
		const key = `${series}\x00${deck}`;
		if (!map[key]) map[key] = { series, deck, total: 0, wins: 0, losses: 0, draws: 0 };
		tallyResult(map[key], rec.result);
	});
	return Object.entries(map)
		.map(([, s]) => ({
			name: `${s.series} / ${s.deck}`,
			series: s.series,
			deck: s.deck,
			total: s.total,
			wins: s.wins,
			losses: s.losses,
			draws: s.draws,
			winRate: toWinRate(s.wins, s.total),
		}))
		.sort((a, b) => b.total - a.total);
}

export function computeTagData(records) {
	const map = {};
	records.forEach((rec) => {
		if (!rec.tags?.length) return;
		rec.tags.forEach((tag) => {
			if (!map[tag]) map[tag] = { total: 0, wins: 0, losses: 0, draws: 0 };
			tallyResult(map[tag], rec.result);
		});
	});
	return Object.entries(map)
		.map(([name, s]) => ({
			name,
			...s,
			winRate: toWinRate(s.wins, s.total),
		}))
		.sort((a, b) => b.total - a.total);
}

export function computeGoesFirstStats(records) {
	const firstRecs = records.filter((r) => r.goesFirst === true);
	const secondRecs = records.filter((r) => r.goesFirst === false);
	const rate = (recs) =>
		recs.length === 0
			? null
			: Math.round((recs.filter((r) => r.result === "win").length / recs.length) * 100);
	return {
		firstRate: rate(firstRecs),
		firstTotal: firstRecs.length,
		secondRate: rate(secondRecs),
		secondTotal: secondRecs.length,
	};
}

export function computeCardStats({
	records,
	summary,
	currentStreak,
	longestWinStreak,
	opponentSeriesWinRate,
	deckData,
	tagData,
	trendData,
}) {
	const oppMin = opponentSeriesWinRate.filter((s) => s.total >= 3);
	const gf = computeGoesFirstStats(records);
	return {
		total: summary.total,
		wins: summary.wins,
		losses: summary.losses,
		winRate: summary.winRate,
		currentStreak,
		longestWinStreak,
		goesFirst: {
			firstRate: gf.firstRate ?? 0,
			firstTotal: gf.firstTotal,
			secondRate: gf.secondRate ?? 0,
			secondTotal: gf.secondTotal,
		},
		topDecks: deckData.slice(0, 3),
		bestDeck:
			[...deckData]
				.sort((a, b) => parseFloat(b.winRate) - parseFloat(a.winRate))
				.find((d) => d.total >= 3) || null,
		hardestOpp: [...oppMin].sort((a, b) => parseFloat(a.winRate) - parseFloat(b.winRate))[0] || null,
		easiestOpp: [...oppMin].sort((a, b) => parseFloat(b.winRate) - parseFloat(a.winRate))[0] || null,
		topTags: tagData.slice(0, 3),
		trendData,
	};
}

export function sortBreakdown(items, sortKey) {
	return [...items].sort((a, b) => {
		if (sortKey === "winRate_desc") return parseFloat(b.winRate) - parseFloat(a.winRate);
		if (sortKey === "winRate_asc") return parseFloat(a.winRate) - parseFloat(b.winRate);
		if (sortKey === "wins_desc") return b.wins - a.wins;
		if (sortKey === "wins_asc") return a.wins - b.wins;
		return b.total - a.total;
	});
}
