import { TIER, classifyRarity } from "./rarityTiers.js";

const EXCLUDE_PRODUCT_RE =
	/トライアル|エクストラトライアル|Trial Deck|Tutorial Deck|Starter Deck|预构筑|预购筑|预组|PRカード|^PR\s*card$|^PR卡$|积分兑换\s*PR|プロモ|ボックス封入|スリーブコレクション|サプライ|プレミアムセット|Premium Set|カードゲームしよ子|マイデッキ|My Deck|^\[TD\+?\]|^\[TDP\]|コレクションパック|スペシャルカードセット|スペシャルセット|パワーアップセット|Power Up Set|開催記念カードセット|スタートデッキ|^Others$|^Booster pack$|^Extra pack \/ Extra booster$/i;

export function isOpenableProduct(productName) {
	if (!productName || typeof productName !== "string") return false;
	const trimmed = productName.trim();
	if (!trimmed) return false;
	return !EXCLUDE_PRODUCT_RE.test(trimmed);
}

export const FORMAT_PROFILES = {
	jp_booster_2026: {
		formatType: "booster",
		formatKey: "jp2026",
		packsPerBox: 10,
		cardsPerPack: 8,
		boxesPerCarton: 12,
		rrPerBox: 4,
		foilPerBox: 2,
		signaturePerCarton: 2.5,
		chasePerCarton: 1,
	},
	jp_booster_modern: {
		formatType: "booster",
		formatKey: "jpModern",
		packsPerBox: 12,
		cardsPerPack: 8,
		boxesPerCarton: 24,
		rrPerBox: 4,
		foilPerBox: 2,
		signaturePerCarton: 3,
		chasePerCarton: 1,
	},
	jp_booster_classic: {
		formatType: "booster",
		formatKey: "jpClassic",
		packsPerBox: 16,
		cardsPerPack: 9,
		boxesPerCarton: 18,
		rrPerBox: 4,
		foilPerBox: 2,
		signaturePerCarton: 2.5,
		chasePerCarton: 1,
	},
	en_booster_modern: {
		formatType: "booster",
		formatKey: "enModern",
		packsPerBox: 12,
		cardsPerPack: 8,
		boxesPerCarton: 24,
		rrPerBox: 4,
		foilPerBox: 2,
		signaturePerCarton: 3,
		chasePerCarton: 1,
	},
	en_booster_classic: {
		formatType: "booster",
		formatKey: "enClassic",
		packsPerBox: 16,
		cardsPerPack: 9,
		boxesPerCarton: 18,
		rrPerBox: 4,
		foilPerBox: 2,
		signaturePerCarton: 3,
		chasePerCarton: 1,
	},
	cn_booster: {
		formatType: "booster",
		formatKey: "cnBooster",
		packsPerBox: 12,
		cardsPerPack: 8,
		boxesPerCarton: 12,
		rrPerBox: 4,
		foilPerBox: 3,
		signaturePerCarton: 2.5,
		chasePerCarton: 1,
	},
	extra_booster: {
		formatType: "extra",
		formatKey: "extraBooster",
		packsPerBox: 6,
		cardsPerPack: 6,
		boxesPerCarton: 30,
		rrPerBox: 2,
		foilPerBox: 2,
		signaturePerCarton: 3,
		chasePerCarton: 1,
	},
	premium_booster: {
		formatType: "premium",
		formatKey: "premiumBooster",
		packsPerBox: 6,
		cardsPerPack: 4,
		boxesPerCarton: 30,
		rrPerBox: 0,
		foilPerBox: 6,
		signaturePerCarton: 4,
		chasePerCarton: 1,
	},
};

export const PRODUCT_SPEC_OVERRIDES = [
	{
		match: /ジョジョの奇妙な冒険|JoJo's Bizarre Adventure/i,
		requirePremium: true,
		override: { cardsPerPack: 3 },
	},
	{
		match: /Shakugan no Shana/i,
		requirePremium: true,
		override: { cardsPerPack: 3 },
	},
	{
		match: /Summer Pockets/i,
		langs: ["jp"],
		override: { ...FORMAT_PROFILES.jp_booster_2026 },
		requireMainNumberMin: 120,
	},
	{
		match: /Azur Lane|GODDESS OF VICTORY:\s*NIKKE Vol\.2/i,
		langs: ["en"],
		override: { ...FORMAT_PROFILES.en_booster_classic },
	},
];

const EXTRA_CODE_RE = /\/(?:WE|SE)\d+/i;
const MAIN_NUM_RE = /\/(?:WS|W|S|WZ|SZ)(\d+)/i;

export function extractSetMeta(cards = []) {
	const tierCounts = [0, 0, 0, 0, 0, 0];
	let hasExtraCode = false;
	let maxMainNumber = 0;
	let hasN = false;
	let hasCU = false;

	for (const card of cards) {
		const tier = classifyRarity(card?.rarity);
		tierCounts[tier]++;

		const rarityUpper = String(card?.rarity ?? "").trim().toUpperCase();
		if (rarityUpper === "N") hasN = true;
		if (rarityUpper === "C" || rarityUpper === "U") hasCU = true;

		const cardno = String(card?.cardno ?? "");
		if (EXTRA_CODE_RE.test(cardno)) hasExtraCode = true;
		const numMatch = cardno.match(MAIN_NUM_RE);
		if (numMatch) {
			const n = parseInt(numMatch[1], 10);
			if (Number.isFinite(n) && n > maxMainNumber) maxMainNumber = n;
		}
	}

	const totalCards = cards.length;
	const parallelCount = tierCounts[TIER.FOIL] + tierCounts[TIER.SIGNATURE] + tierCounts[TIER.CHASE];
	const parallelRatio = totalCards > 0 ? parallelCount / totalCards : 0;

	return {
		tierCounts,
		hasExtraCode,
		maxMainNumber,
		hasN,
		hasCU,
		parallelRatio,
		totalCards,
	};
}

function isPremiumName(name) {
	return /プレミアムブースター|Premium Booster/i.test(name);
}

function isExtraName(name) {
	return /エクストラブースター|Extra Booster/i.test(name);
}

export function inferProductSpec({ lang = "jp", productName = "", cards = [], catalogEntry = null }) {
	const meta = extractSetMeta(cards);
	const name = String(productName || "");
	const lowerLang = String(lang || "jp").toLowerCase();
	const releaseDate = String(catalogEntry?.date || "");
	const catOverride = catalogEntry?.cat || "";

	let baseProfile;
	const premiumDetected =
		catOverride === "premium" ||
		isPremiumName(name) ||
		(meta.hasN && !meta.hasCU && meta.parallelRatio >= 0.35);

	const extraDetected =
		catOverride === "extra" ||
		isExtraName(name) ||
		meta.hasExtraCode;

	if (premiumDetected && catOverride !== "booster" && catOverride !== "extra") {
		baseProfile = { ...FORMAT_PROFILES.premium_booster };
	} else if (extraDetected && catOverride !== "booster") {
		baseProfile = { ...FORMAT_PROFILES.extra_booster };
	} else if (lowerLang === "cn") {
		baseProfile = { ...FORMAT_PROFILES.cn_booster };
	} else if (lowerLang === "en") {
		if (releaseDate) {
			baseProfile =
				releaseDate >= "2024-07-01"
					? { ...FORMAT_PROFILES.en_booster_modern }
					: { ...FORMAT_PROFILES.en_booster_classic };
		} else {
			baseProfile =
				meta.maxMainNumber >= 115
					? { ...FORMAT_PROFILES.en_booster_modern }
					: { ...FORMAT_PROFILES.en_booster_classic };
		}
	} else {
		if (releaseDate) {
			if (releaseDate >= "2026-04-01") {
				baseProfile = { ...FORMAT_PROFILES.jp_booster_2026 };
			} else if (releaseDate >= "2024-07-01") {
				baseProfile = { ...FORMAT_PROFILES.jp_booster_modern };
			} else {
				baseProfile = { ...FORMAT_PROFILES.jp_booster_classic };
			}
		} else if (meta.maxMainNumber >= 130) {
			baseProfile = { ...FORMAT_PROFILES.jp_booster_2026 };
		} else if (meta.maxMainNumber >= 115) {
			baseProfile = { ...FORMAT_PROFILES.jp_booster_modern };
		} else {
			baseProfile = { ...FORMAT_PROFILES.jp_booster_classic };
		}
	}

	let source = catalogEntry?.img || releaseDate ? "catalog" : "inferred";
	for (const entry of PRODUCT_SPEC_OVERRIDES) {
		if (!entry.match.test(name)) continue;
		if (entry.langs && !entry.langs.includes(lowerLang)) continue;
		if (entry.requirePremium && !premiumDetected) continue;
		if (entry.requireMainNumberMin && meta.maxMainNumber < entry.requireMainNumberMin) continue;
		baseProfile = { ...baseProfile, ...entry.override };
		source = "override";
		break;
	}

	// Adapt hit odds to what tiers actually exist in the card pool
	const rrPerBox = meta.tierCounts[TIER.DOUBLE_RARE] > 0 ? baseProfile.rrPerBox : 0;
	const foilPerBox =
		meta.tierCounts[TIER.FOIL] > 0
			? Math.min(baseProfile.foilPerBox, baseProfile.packsPerBox)
			: 0;

	const cartonSize = Math.max(1, baseProfile.boxesPerCarton);
	const hasSig = meta.tierCounts[TIER.SIGNATURE] > 0;
	const hasChase = meta.tierCounts[TIER.CHASE] > 0;

	let signaturePerBox = hasSig ? baseProfile.signaturePerCarton / cartonSize : 0;
	let chasePerBox = hasChase ? baseProfile.chasePerCarton / cartonSize : 0;

	if (!hasChase && hasSig) {
		signaturePerBox = (baseProfile.signaturePerCarton + baseProfile.chasePerCarton) / cartonSize;
	}
	if (!hasSig && hasChase) {
		chasePerBox = (baseProfile.signaturePerCarton + baseProfile.chasePerCarton) / cartonSize;
	}

	const signatureChance = Math.min(1, signaturePerBox);
	const chaseChance = Math.min(1, chasePerBox);

	return {
		...baseProfile,
		source,
		lang: lowerLang,
		tierCounts: meta.tierCounts,
		hasExtraCode: meta.hasExtraCode,
		maxMainNumber: meta.maxMainNumber,
		rrPerBox,
		foilPerBox,
		signatureChance,
		chaseChance,
		signatureOddsOneIn: signatureChance > 0 ? Math.max(1, Math.round(1 / signatureChance)) : 0,
		chaseOddsOneIn: chaseChance > 0 ? Math.max(1, Math.round(1 / chaseChance)) : 0,
		boxImageUrl: catalogEntry?.img || "",
		releaseDate,
	};
}
