/**
 * Unit tests for WS Pack Simulator engine & specs.
 * Run: node tests/wsSimulator/test-simulator.js
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import process from "node:process";
import {
	TIER,
	classifyRarity,
	isClimaxCard,
} from "../../src/utils/wsSimulator/rarityTiers.js";
import {
	FORMAT_PROFILES,
	isOpenableProduct,
	inferProductSpec,
} from "../../src/utils/wsSimulator/productSpecs.js";
import {
	buildSimulatedBoxes,
	pickCoverCards,
} from "../../src/utils/wsSimulator/packEngine.js";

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

function makeRng(seed = 42) {
	let s = seed >>> 0;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 0x100000000;
	};
}

function makeSampleBoosterPool(prefix = "TST/W100", extraRarities = {}) {
	const cards = [];
	for (let i = 1; i <= 24; i++) {
		cards.push({ cardno: `${prefix}-${String(i).padStart(3, "0")}`, name: `C${i}`, rarity: "C", card_type: "キャラ", image_url: `https://example.com/c${i}.webp` });
	}
	for (let i = 25; i <= 40; i++) {
		cards.push({ cardno: `${prefix}-${String(i).padStart(3, "0")}`, name: `U${i}`, rarity: "U", card_type: "キャラ", image_url: `https://example.com/u${i}.webp` });
	}
	for (let i = 41; i <= 48; i++) {
		cards.push({ cardno: `${prefix}-${String(i).padStart(3, "0")}`, name: `CX${i}`, rarity: i <= 44 ? "CC" : "CR", card_type: "クライマックス", image_url: `https://example.com/cx${i}.webp` });
	}
	for (let i = 49; i <= 60; i++) {
		cards.push({ cardno: `${prefix}-${String(i).padStart(3, "0")}`, name: `R${i}`, rarity: "R", card_type: "キャラ", image_url: `https://example.com/r${i}.webp` });
	}
	for (let i = 61; i <= 68; i++) {
		cards.push({ cardno: `${prefix}-${String(i).padStart(3, "0")}`, name: `RR${i}`, rarity: "RR", card_type: "キャラ", image_url: `https://example.com/rr${i}.webp` });
	}
	for (let i = 69; i <= 76; i++) {
		cards.push({ cardno: `${prefix}-${String(i).padStart(3, "0")}`, name: `SR${i}`, rarity: extraRarities.foil || "SR", card_type: "キャラ", image_url: `https://example.com/sr${i}.webp` });
	}
	if (extraRarities.sig !== null) {
		cards.push({ cardno: `${prefix}-077SP`, name: "Heroine SP", rarity: extraRarities.sig || "SP", card_type: "キャラ", image_url: "https://example.com/sp.webp" });
	}
	if (extraRarities.chase !== null) {
		cards.push({ cardno: `${prefix}-078SSP`, name: "Heroine SSP", rarity: extraRarities.chase || "SSP", card_type: "キャラ", image_url: "https://example.com/ssp.webp" });
	}
	return cards;
}

console.log("\n── isOpenableProduct ──");
test("filters JP/EN/CN Trial Decks and PR sets", () => {
	assert.equal(isOpenableProduct("2016年度トライアルデッキ【W】"), false);
	assert.equal(isOpenableProduct("PRカード【WSサイド】"), false);
	assert.equal(isOpenableProduct("Trial Deck Blue Archive"), false);
	assert.equal(isOpenableProduct("PR card"), false);
	assert.equal(isOpenableProduct("PR卡"), false);
	assert.equal(isOpenableProduct("【女神异闻录：夜幕魅影】 - 预购筑卡组"), false);
	assert.equal(isOpenableProduct("BanG Dream! MyGO!!!!!- 预构筑卡组"), false);
	assert.equal(isOpenableProduct("刀剑神域 10th Anniversary 积分兑换PR"), false);
	assert.equal(isOpenableProduct("Premium Set Marvel"), false);
	assert.equal(isOpenableProduct("[TD+]Cars"), false);
	assert.equal(isOpenableProduct("【Tutorial Deck】 Detective Opera Milky Holmes"), false);
	assert.equal(isOpenableProduct("パワーアップセット CLANNAD"), false);
	assert.equal(isOpenableProduct("Power Up Set 2023 - LOG HORIZON"), false);
	assert.equal(isOpenableProduct("【スペシャルセット】うーさーのその日暮らし"), false);
	assert.equal(isOpenableProduct("Others"), false);
});
test("keeps regular Booster, Extra, Premium, and PRISMA ILLYA", () => {
	assert.equal(isOpenableProduct("Fate/kaleid liner PRISMA ILLYA"), true);
	assert.equal(isOpenableProduct("プレミアムブースター ガールズバンドクライ"), true);
	assert.equal(isOpenableProduct("Extra Booster Nazarick: Tomb of the Undead Vol.3"), true);
	assert.equal(isOpenableProduct("【少女前线系列】- 补充包"), true);
	assert.equal(isOpenableProduct("「GODDESS OF VICTORY: NIKKE Vol.2」"), true);
});

console.log("\n── classifyRarity ──");
test("maps all 6 tiers accurately across JP / EN / CN codes", () => {
	for (const r of ["SSP", "SSP+", "SEC", "SEC+", "SEC＋", "OFR/SEC", "AGR", "SIR", "ABR", "AVGR", "CSMR", "ZHS"]) {
		assert.equal(classifyRarity(r), TIER.CHASE, `expected CHASE for ${r}`);
	}
	for (const r of ["SP", "SPa", "SPM", "OFR", "HYR", "GUR", "GFR", "C/SP", "RR/SP", "TDSP", "SR★★★"]) {
		assert.equal(classifyRarity(r), TIER.SIGNATURE, `expected SIGNATURE for ${r}`);
	}
	for (const r of ["SR", "SR★", "SR★★", "RRR", "HLP", "FP"]) {
		assert.equal(classifyRarity(r), TIER.FOIL, `expected FOIL for ${r}`);
	}
	assert.equal(classifyRarity("RR"), TIER.DOUBLE_RARE);
	assert.equal(classifyRarity("RR+"), TIER.DOUBLE_RARE);
	assert.equal(classifyRarity("R"), TIER.RARE);
	assert.equal(classifyRarity("R+"), TIER.RARE);
	for (const r of ["C", "U", "CC", "CR", "N", "PR", "TD", "", "-"]) {
		assert.equal(classifyRarity(r), TIER.COMMON, `expected COMMON for ${r}`);
	}
});
test("detects climax cards across JP/EN/CN", () => {
	assert.equal(isClimaxCard({ card_type: "クライマックス", rarity: "CC" }), true);
	assert.equal(isClimaxCard({ card_type: "Climax", rarity: "R" }), true);
	assert.equal(isClimaxCard({ card_type: "高潮卡", rarity: "CR" }), true);
	assert.equal(isClimaxCard({ card_type: "キャラ", rarity: "RR" }), false);
});

console.log("\n── inferProductSpec ──");
test("infers JP classic / modern / 2026+ boosters", () => {
	const classic = inferProductSpec({ lang: "jp", productName: "Old Set", cards: makeSampleBoosterPool("OLD/W100") });
	assert.equal(classic.formatKey, FORMAT_PROFILES.jp_booster_classic.formatKey);
	assert.equal(classic.packsPerBox, 16);
	assert.equal(classic.cardsPerPack, 9);

	const modern = inferProductSpec({ lang: "jp", productName: "Modern Set", cards: makeSampleBoosterPool("MOD/W124") });
	assert.equal(modern.formatKey, FORMAT_PROFILES.jp_booster_modern.formatKey);
	assert.equal(modern.packsPerBox, 12);

	const y2026 = inferProductSpec({ lang: "jp", productName: "New Set", cards: makeSampleBoosterPool("NEW/W132") });
	assert.equal(y2026.formatKey, FORMAT_PROFILES.jp_booster_2026.formatKey);
	assert.equal(y2026.packsPerBox, 10);
});
test("infers Extra, Premium, JoJo 3-card override, and CN booster", () => {
	const eb = inferProductSpec({ lang: "jp", productName: "Mini Set", cards: makeSampleBoosterPool("HOL/WE44") });
	assert.equal(eb.formatType, "extra");
	assert.equal(eb.packsPerBox, 6);
	assert.equal(eb.cardsPerPack, 6);

	const pb = inferProductSpec({ lang: "jp", productName: "プレミアムブースター ガールズバンドクライ", cards: makeSampleBoosterPool("GBC/W100") });
	assert.equal(pb.formatType, "premium");
	assert.equal(pb.cardsPerPack, 4);

	const jojo = inferProductSpec({ lang: "en", productName: "Premium Booster JoJo's Bizarre Adventure", cards: makeSampleBoosterPool("JJ/SE41") });
	assert.equal(jojo.formatType, "premium");
	assert.equal(jojo.cardsPerPack, 3);
	assert.equal(jojo.source, "override");

	const cn = inferProductSpec({ lang: "cn", productName: "【少女前线系列】- 补充包", cards: makeSampleBoosterPool("GFL/SZ11", { foil: "SR★", sig: "GFR", chase: "SEC+" }) });
	assert.equal(cn.formatKey, "cnBooster");
	assert.equal(cn.packsPerBox, 12);
	assert.equal(cn.foilPerBox, 3);
});
test("adapts odds when chase tier is absent", () => {
	const noChase = inferProductSpec({
		lang: "jp",
		productName: "No Chase Set",
		cards: makeSampleBoosterPool("NC/W100", { chase: null }),
	});
	assert.equal(noChase.chaseChance, 0);
	assert.ok(noChase.signatureChance > 0);
});
test("uses catalogEntry category, release date, and official box image", () => {
	const spec = inferProductSpec({
		lang: "jp",
		productName: "TVアニメ『Summer Pockets』",
		cards: makeSampleBoosterPool("SMP/W100"),
		catalogEntry: { img: "https://ws-tcg.com/example.png", cat: "booster", date: "2026-04-10" },
	});
	assert.equal(spec.formatKey, "jp2026");
	assert.equal(spec.packsPerBox, 10);
	assert.equal(spec.boxImageUrl, "https://ws-tcg.com/example.png");
	assert.equal(spec.releaseDate, "2026-04-10");

	const catalog = JSON.parse(
		fs.readFileSync(new URL("../../src/utils/wsSimulator/productCatalog.json", import.meta.url), "utf8")
	);
	assert.ok(Object.keys(catalog.jp || {}).length > 300, "expected >300 JP catalog covers");
	assert.ok(Object.keys(catalog.en || {}).length > 100, "expected >100 EN catalog covers");
	assert.ok(Object.keys(catalog.cn || {}).length >= 20, "expected >=20 CN catalog covers");
});

console.log("\n── buildSimulatedBoxes ──");
test("produces exact pack/card counts and back-loaded rarity order", () => {
	const pool = makeSampleBoosterPool("TST/W120");
	const spec = inferProductSpec({ lang: "jp", productName: "Test Booster", cards: pool });
	const res = buildSimulatedBoxes({ cards: pool, spec, mode: "box", count: 2, rng: makeRng(7) });

	assert.equal(res.boxes.length, 2);
	assert.equal(res.allPacks.length, 2 * spec.packsPerBox);
	assert.equal(res.allCards.length, 2 * spec.packsPerBox * spec.cardsPerPack);

	for (const pack of res.allPacks) {
		assert.equal(pack.cards.length, spec.cardsPerPack);
		// Every card must be defined and annotated
		for (const card of pack.cards) {
			assert.ok(card.cardno);
			assert.ok(typeof card._tier === "number");
		}
		// Highest rarity in a pack should sit at the final slot
		const lastTier = pack.cards[pack.cards.length - 1]._tier;
		assert.equal(lastTier, pack.maxTier, `expected max tier ${pack.maxTier} at back slot, got ${lastTier}`);
	}
});
test("supports loose pack mode with exact count", () => {
	const pool = makeSampleBoosterPool("TST/W120");
	const spec = inferProductSpec({ lang: "jp", productName: "Test Booster", cards: pool });
	const res = buildSimulatedBoxes({ cards: pool, spec, mode: "pack", count: 5, rng: makeRng(99) });
	assert.equal(res.allPacks.length, 5);
	assert.equal(res.allCards.length, 5 * spec.cardsPerPack);
});
test("pickCoverCards skips climax cards and prefers unique high-rarity portraits", () => {
	const pool = makeSampleBoosterPool("TST/W120");
	const covers = pickCoverCards(pool, 3);
	assert.equal(covers.length, 3);
	assert.ok(covers.every((c) => !isClimaxCard(c)));
	assert.equal(covers[0].rarity, "SSP");
	assert.equal(covers[1].rarity, "SP");
});
test("box hits are probabilistic (not strictly identical across many boxes)", () => {
	const pool = makeSampleBoosterPool("TST/W120");
	const spec = inferProductSpec({ lang: "jp", productName: "Test Booster", cards: pool });
	const res = buildSimulatedBoxes({ cards: pool, spec, mode: "box", count: 40, rng: makeRng(12345) });
	const sigOrChaseBoxes = res.boxes.filter((b) => b.maxTier >= TIER.SIGNATURE).length;
	assert.ok(sigOrChaseBoxes > 0, "expected at least one high-hit box in 40 boxes");
	assert.ok(sigOrChaseBoxes < 40, "expected most boxes not to contain SP/SSP");
});

console.log(`\n══════════════════════════════════════════════`);
console.log(`通过 ${passed} / 失败 ${failed}`);
if (failed > 0) process.exit(1);
