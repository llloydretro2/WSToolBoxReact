import assert from "node:assert";
import process from "node:process";
import {
	SAMPLE_DECK_CODE,
	parseDeckCode,
	detectDeckLang,
} from "../../src/utils/wsDeckImage/parseDeckCode.js";
import {
	normalizeCardType,
	normalizeColor,
	parseCardTriggers,
	sortDeckItems,
	computeDeckStats,
} from "../../src/utils/wsDeckImage/deckStats.js";

let passed = 0;
let failed = 0;

function test(name, fn) {
	try {
		fn();
		passed++;
		console.log(`  ✅ ${name}`);
	} catch (err) {
		failed++;
		console.error(`  ❌ ${name}\n       ${err.message}`);
	}
}

console.log("\n── parseDeckCode ──");
test("parses user sample 50-line PRS/S138 decklist accurately", () => {
	const res = parseDeckCode(SAMPLE_DECK_CODE);
	assert.strictEqual(res.totalCount, 50);
	assert.strictEqual(res.uniqueCount, 18);
	assert.strictEqual(res.detectedLang, "jp");
	assert.deepStrictEqual(res.invalidLines, []);
	const byNo = new Map(res.entries.map((e) => [e.cardno, e.count]));
	assert.strictEqual(byNo.get("PRS/S138-040"), 3);
	assert.strictEqual(byNo.get("PRS/S138-034"), 4);
	assert.strictEqual(byNo.get("PRS/S138-056"), 4);
	assert.strictEqual(byNo.get("PRS/S138-057"), 4);
	assert.strictEqual(byNo.get("PRS/S138-109"), 1);
});

test("supports prefix/suffix counts, tab-separated lines, comments, and uppercase normalization", () => {
	const text = [
		"# my deck",
		"// header",
		"4x prs/s138-040",
		"2× PRS/S138-041",
		"3 PRS/S138-034",
		"PRS/S138-035 x3",
		"PRS/S138-036x1",
		"PRS/S138-037\t4\tSome Card Name",
		"not a card line",
	].join("\n");
	const res = parseDeckCode(text);
	assert.strictEqual(res.totalCount, 17);
	assert.strictEqual(res.uniqueCount, 6);
	assert.deepStrictEqual(res.invalidLines, ["not a card line"]);
	assert.strictEqual(res.entries[0].cardno, "PRS/S138-040");
	assert.strictEqual(res.entries[0].count, 4);
});

test("auto-detects EN and CN deck codes", () => {
	assert.strictEqual(
		detectDeckLang([{ cardno: "5HY/W101-E001", count: 4 }, { cardno: "5HY/W101-TE02", count: 4 }]),
		"en"
	);
	assert.strictEqual(
		detectDeckLang([{ cardno: "BD/WZ01-001", count: 4 }, { cardno: "BD/WZ01-002", count: 4 }]),
		"cn"
	);
	assert.strictEqual(
		detectDeckLang([{ cardno: "PRS/S138-040", count: 4 }]),
		"jp"
	);
});

console.log("\n── normalization & triggers ──");
test("normalizes JP/EN/CN card types", () => {
	assert.strictEqual(normalizeCardType({ card_type: "キャラ" }), "character");
	assert.strictEqual(normalizeCardType({ card_type: "イベント" }), "event");
	assert.strictEqual(normalizeCardType({ card_type: "クライマックス" }), "climax");
	assert.strictEqual(normalizeCardType({ card_type: "Climax" }), "climax");
	assert.strictEqual(normalizeCardType({ card_type: "高潮卡" }), "climax");
	assert.strictEqual(normalizeCardType({ card_type: "事件卡" }), "event");
});

test("normalizes colors across EN/JP/CN", () => {
	assert.strictEqual(normalizeColor("yellow"), "yellow");
	assert.strictEqual(normalizeColor("緑"), "green");
	assert.strictEqual(normalizeColor("红色"), "red");
	assert.strictEqual(normalizeColor("青"), "blue");
	assert.strictEqual(normalizeColor("purple"), "purple");
	assert.strictEqual(normalizeColor("unknown"), null);
});

test("maps WS trigger strings to canonical icon keys", () => {
	assert.deepStrictEqual(parseCardTriggers(["soul+1", "comeback"]), ["soul", "comeback"]);
	assert.deepStrictEqual(parseCardTriggers(["soul+2"]), ["2soul"]);
	assert.deepStrictEqual(parseCardTriggers(["-", ""]), []);
	assert.deepStrictEqual(parseCardTriggers(["gate", "treasure", "standby"]), [
		"gate",
		"treasure",
		"standby",
	]);
});

console.log("\n── sortDeckItems & computeDeckStats ──");
const mockItems = [
	{ cardno: "A-CX", count: 4, firstIndex: 0, card: { card_type: "クライマックス", color: "red", level: 0, cost: 0, trigger: ["comeback"], series: "Persona" } },
	{ cardno: "A-L3", count: 4, firstIndex: 1, card: { card_type: "キャラ", color: "green", level: 3, cost: 2, trigger: ["soul+1"], series: "Persona" } },
	{ cardno: "A-E1", count: 2, firstIndex: 2, card: { card_type: "イベント", color: "yellow", level: 1, cost: 1, trigger: [], series: "Persona" } },
	{ cardno: "A-L0", count: 4, firstIndex: 3, card: { card_type: "キャラ", color: "green", level: 0, cost: 0, trigger: [], series: "Persona" } },
	{ cardno: "A-L1", count: 4, firstIndex: 4, card: { card_type: "キャラ", color: "red", level: 1, cost: 0, trigger: [], series: "Persona" } },
];

test("standard sort orders Lv0 -> Lv1 char -> Lv1 event -> Lv3 -> CX", () => {
	const sorted = sortDeckItems(mockItems, "standard").map((x) => x.cardno);
	assert.deepStrictEqual(sorted, ["A-L0", "A-L1", "A-E1", "A-L3", "A-CX"]);
});

test("input sort preserves original firstIndex order", () => {
	const sorted = sortDeckItems(mockItems, "input").map((x) => x.cardno);
	assert.deepStrictEqual(sorted, ["A-CX", "A-L3", "A-E1", "A-L0", "A-L1"]);
});

test("computeDeckStats aggregates levels, types, colors, triggers, and suggestedTitle", () => {
	const stats = computeDeckStats(mockItems);
	assert.strictEqual(stats.totalCards, 18);
	assert.strictEqual(stats.uniqueCount, 5);
	assert.deepStrictEqual(stats.levels, { 0: 4, 1: 6, 2: 0, 3: 4, cx: 4 });
	assert.deepStrictEqual(stats.types, { character: 12, event: 2, climax: 4 });
	assert.strictEqual(stats.colors.green, 8);
	assert.strictEqual(stats.colors.red, 8);
	assert.strictEqual(stats.colors.yellow, 2);
	assert.strictEqual(stats.suggestedTitle, "Persona");
	assert.strictEqual(stats.triggers.find((t) => t.key === "comeback")?.count, 4);
	assert.strictEqual(stats.triggers.find((t) => t.key === "soul")?.count, 4);
});

console.log(`\n══════════════════════════════════════════════`);
console.log(`通过 ${passed} / 失败 ${failed}`);
if (failed > 0) process.exit(1);
