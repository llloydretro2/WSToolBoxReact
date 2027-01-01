/* global process */
/**
 * recordStats.js 自测。运行：node tests/record/test-recordStats.js
 */
import {
	computeSummary,
	computeSeriesWinRate,
	computeRecentForm,
	computeCurrentStreak,
	computeLongestWinStreak,
	computeTrendData,
	computeMatchupMatrix,
	computeDeckData,
	computeTagData,
	computeGoesFirstStats,
	computeCardStats,
	sortBreakdown,
} from "../../src/utils/recordStats.js";

let passed = 0;
let failed = 0;
const check = (name, cond, detail = "") => {
	if (cond) { passed++; console.log(`  ✅ ${name}`); }
	else { failed++; console.log(`  ❌ ${name}${detail ? `\n       ${detail}` : ""}`); }
};
const eq = (name, actual, expected) =>
	check(
		name,
		JSON.stringify(actual) === JSON.stringify(expected),
		`期望 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}`
	);
const section = (t) => console.log(`\n── ${t} ──`);

const SAMPLE = [
	// newest first (matches /history order)
	{ _id: "6", result: "win",        goesFirst: true,  playerSeries: "SAO", playerDeckName: "Blue", opponentSeries: "UMA", opponentDeckName: "Red",  tags: ["Shop", "Bo1"], timestamp: "2026-06-15T12:00:00Z" },
	{ _id: "5", result: "win",        goesFirst: false, playerSeries: "SAO", playerDeckName: "Blue", opponentSeries: "UMA", opponentDeckName: "Red",  tags: ["Shop"],        timestamp: "2026-06-14T12:00:00Z" },
	{ _id: "4", result: "doubleLose", goesFirst: false, playerSeries: "SAO", playerDeckName: "Blue", opponentSeries: "UMA", opponentDeckName: "Blue", tags: [],              timestamp: "2026-06-10T12:00:00Z" },
	{ _id: "3", result: "win",        goesFirst: null,  playerSeries: "IMS", playerDeckName: "Blue", opponentSeries: "SAO", opponentDeckName: "Gold", tags: ["Regionals"],   timestamp: "2026-05-20T12:00:00Z" },
	{ _id: "2", result: "win",        goesFirst: true,  playerSeries: "IMS", playerDeckName: "Blue", opponentSeries: "SAO", opponentDeckName: "Gold", tags: ["Regionals"],   timestamp: "2026-05-19T12:00:00Z" },
	{ _id: "1", result: "lose",       goesFirst: false, playerSeries: "",    playerDeckName: "",     opponentSeries: "",    opponentDeckName: "",     tags: [],              timestamp: "2026-05-18T12:00:00Z" },
];

section("empty records");
eq("summary empty", computeSummary([]), { total: 0, wins: 0, losses: 0, draws: 0, winRate: "0.0" });
eq("series empty", computeSeriesWinRate([], "playerSeries", "?"), []);
eq("currentStreak empty", computeCurrentStreak([]), null);
eq("longestWinStreak empty", computeLongestWinStreak([]), 0);
eq("trend empty", computeTrendData([]), []);
eq("trend rolling empty", computeTrendData([], "rolling"), []);
eq("matrix empty", computeMatchupMatrix([], "?"), { matrix: {}, myRows: [], oppCols: [] });
eq("deck empty", computeDeckData([], "?", "?"), []);
eq("tag empty", computeTagData([]), []);
eq("goesFirst empty", computeGoesFirstStats([]), {
	firstRate: null, firstTotal: 0, firstWins: 0,
	secondRate: null, secondTotal: 0, secondWins: 0,
	knownTotal: 0, firstShare: null, secondShare: null,
});

section("computeSummary — doubleLose counted in total, draws & denominator");
eq("summary totals", computeSummary(SAMPLE), { total: 6, wins: 4, losses: 1, draws: 1, winRate: "66.7" });

section("computeSeriesWinRate");
const mySeries = computeSeriesWinRate(SAMPLE, "playerSeries", "UNK");
eq("sorted by total desc", mySeries.map((s) => s.name), ["SAO", "IMS", "UNK"]);
eq("SAO tally includes draw and share", mySeries[0], {
	name: "SAO", total: 3, wins: 2, losses: 0, draws: 1, share: "50.0", winRate: "66.7",
});
const oppSeries = computeSeriesWinRate(SAMPLE, "opponentSeries", "UNK");
eq("opponentSeries fallback UNK", oppSeries[2].name, "UNK");

section("form & streaks");
eq("recentForm reverses newest-first slice", computeRecentForm(SAMPLE, 3).map((r) => r._id), ["4", "5", "6"]);
eq("currentStreak from index 0", computeCurrentStreak(SAMPLE), { result: "win", count: 2 });
eq("currentStreak handles doubleLose", computeCurrentStreak([{ result: "doubleLose" }, { result: "doubleLose" }, { result: "win" }]), { result: "doubleLose", count: 2 });
eq("longestWinStreak sorts chronologically and breaks on doubleLose", computeLongestWinStreak(SAMPLE), 2);
eq("longestWinStreak finds longer run in shuffled order", computeLongestWinStreak([
	{ result: "win", timestamp: "2026-01-03T00:00:00Z" },
	{ result: "win", timestamp: "2026-01-01T00:00:00Z" },
	{ result: "win", timestamp: "2026-01-02T00:00:00Z" },
	{ result: "lose", timestamp: "2026-01-04T00:00:00Z" },
]), 3);

section("computeTrendData");
const monthly = computeTrendData(SAMPLE, "month");
eq("monthly keys asc", monthly.map((m) => m.key), ["2026-05", "2026-06"]);
eq("monthly labels", monthly.map((m) => m.label), ["26/05", "26/06"]);
eq("monthly counts", monthly.map((m) => [m.total, m.wins]), [[3, 2], [3, 2]]);
const weekly = computeTrendData(SAMPLE, "week");
check("weekly produces Monday-aligned YYYY-MM-DD keys", weekly.every((w) => /^\d{4}-\d{2}-\d{2}$/.test(w.key)));
check("weekly label MM/DD", weekly.every((w) => /^\d{2}\/\d{2}$/.test(w.label)));
eq("rolling < 2 returns empty", computeTrendData([SAMPLE[0]], "rolling"), []);
const rolling = computeTrendData(SAMPLE, "rolling");
eq("rolling length matches records", rolling.length, 6);
eq("rolling starts at #1 oldest", rolling[0].key, "#1");
eq("rolling #1 result is lose (0%)", rolling[0].winRate, 0);
eq("rolling last point has 4 wins / 6 total", [rolling[5].wins, rolling[5].total], [4, 6]);
eq("rolling carries opponent metadata", rolling[5].opponentSeries, "UMA");

section("computeMatchupMatrix");
const mat = computeMatchupMatrix(SAMPLE, "UNK");
eq("myRows sorted", mat.myRows, ["IMS", "SAO", "UNK"]);
eq("oppCols sorted", mat.oppCols, ["SAO", "UMA", "UNK"]);
eq("SAO vs UMA cell", mat.matrix.SAO.UMA, { total: 3, wins: 2 });
const deckMat = computeMatchupMatrix(SAMPLE, "UNK", { rowMode: "deck", unknownDeck: "NO_DECK", sortByCount: true, maxOppCols: 2 });
eq("deck matrix row keys include deck name", deckMat.myRows, ["SAO / Blue", "IMS / Blue", "UNK / NO_DECK"]);
eq("deck matrix sorts oppCols by count and caps to 2", deckMat.oppCols, ["UMA", "SAO"]);
eq("deck matrix SAO / Blue vs UMA", deckMat.matrix["SAO / Blue"].UMA, { total: 3, wins: 2 });

section("computeDeckData — series\\x00deck separation");
const decks = computeDeckData(SAMPLE, "UNK_S", "UNK_D");
eq("same deck name 'Blue' in SAO and IMS stay separate", decks.length, 3);
eq("SAO / Blue first", decks[0].name, "SAO / Blue");
eq("IMS / Blue second", decks[1].name, "IMS / Blue");
eq("fallback labels", decks[2].name, "UNK_S / UNK_D");

section("computeTagData — multi-tag counted per tag");
const tags = computeTagData(SAMPLE);
eq("tag order", tags.map((x) => x.name), ["Shop", "Regionals", "Bo1"]);
eq("Shop counts 2 records", tags[0].total, 2);
eq("Bo1 counts 1 win", tags[2], { name: "Bo1", total: 1, wins: 1, losses: 0, draws: 0, winRate: "100.0" });

section("computeGoesFirstStats — boolean tri-state");
eq("handles true/false/null", computeGoesFirstStats(SAMPLE), {
	firstRate: 100,
	firstTotal: 2,
	firstWins: 2,
	secondRate: 33,
	secondTotal: 3,
	secondWins: 1,
	knownTotal: 5,
	firstShare: 40,
	secondShare: 60,
});

section("computeCardStats & thresholds");
const summary = computeSummary(SAMPLE);
const card = computeCardStats({
	records: SAMPLE,
	summary,
	currentStreak: computeCurrentStreak(SAMPLE),
	longestWinStreak: computeLongestWinStreak(SAMPLE),
	opponentSeriesWinRate: oppSeries,
	deckData: decks,
	tagData: tags,
	trendData: monthly,
});
eq("cardStats includes draws", card.draws, 1);
eq("cardStats includes firstShare", card.goesFirst.firstShare, 40);
eq("bestDeck enforces total >= 3", card.bestDeck.name, "SAO / Blue");
eq("hardestOpp enforces total >= 3", card.hardestOpp.name, "UMA");
eq("easiestOpp enforces total >= 3", card.easiestOpp.name, "UMA");
eq("topDecks max 3", card.topDecks.length, 3);
eq("goesFirst empty defaults rate to 0", computeCardStats({
	records: [],
	summary: computeSummary([]),
	currentStreak: null,
	longestWinStreak: 0,
	opponentSeriesWinRate: [],
	deckData: [],
	tagData: [],
	trendData: [],
}).goesFirst, { firstRate: 0, firstTotal: 0, secondRate: 0, secondTotal: 0, firstShare: null });

section("sortBreakdown — non-mutating, minGames & tie-breaker");
const input = [
	{ name: "A", total: 5, wins: 2, winRate: "40.0" },
	{ name: "B", total: 2, wins: 2, winRate: "100.0" },
	{ name: "C", total: 4, wins: 1, winRate: "25.0" },
	{ name: "D", total: 8, wins: 2, winRate: "25.0" },
];
eq("total desc", sortBreakdown(input, "total").map((i) => i.name), ["D", "A", "C", "B"]);
eq("winRate_desc tie-breaks by total desc", sortBreakdown(input, "winRate_desc").map((i) => i.name), ["B", "A", "D", "C"]);
eq("winRate_asc tie-breaks by total desc", sortBreakdown(input, "winRate_asc").map((i) => i.name), ["D", "C", "A", "B"]);
eq("wins_desc tie-breaks by total desc", sortBreakdown(input, "wins_desc").map((i) => i.name), ["D", "A", "B", "C"]);
eq("wins_asc tie-breaks by total desc", sortBreakdown(input, "wins_asc").map((i) => i.name), ["C", "D", "A", "B"]);
eq("minGames=3 filters out B", sortBreakdown(input, "winRate_desc", 3).map((i) => i.name), ["A", "D", "C"]);
eq("original order untouched", input.map((i) => i.name), ["A", "B", "C", "D"]);

console.log(`\n══════════════════════════════════════════════`);
console.log(`通过 ${passed} / 失败 ${failed}`);
if (failed > 0) process.exit(1);
