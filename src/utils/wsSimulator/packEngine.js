import { TIER, classifyRarity, isClimaxCard, isPromoOrTdRarity } from "./rarityTiers.js";

function extractBaseKey(cardno) {
	if (!cardno) return "";
	const m = String(cardno).trim().match(/^(.*\d)([A-Za-z]+)$/);
	return m ? m[1] : String(cardno).trim();
}

function pickRandom(arr, rng) {
	return arr[Math.floor(rng() * arr.length)];
}

function pickUnique(pool, usedBaseKeys, fallbackPool, rng) {
	const candidatePool = pool.length > 0 ? pool : fallbackPool;
	if (!candidatePool || candidatePool.length === 0) return null;

	const unused = candidatePool.filter((c) => !usedBaseKeys.has(c._baseKey));
	const source = unused.length > 0 ? unused : candidatePool;
	const chosen = pickRandom(source, rng);
	usedBaseKeys.add(chosen._baseKey);
	return chosen;
}

export function filterBoosterPool(cards = []) {
	if (!Array.isArray(cards) || cards.length === 0) return [];
	const nonPromo = cards.filter((c) => !isPromoOrTdRarity(c?.rarity));
	return nonPromo.length > 0 ? nonPromo : cards;
}

export function pickCoverCards(cards = [], count = 3) {
	const portrait = cards.filter((c) => c?.image_url && !isClimaxCard(c));
	const pool = portrait.length > 0 ? portrait : cards.filter((c) => c?.image_url);
	if (pool.length === 0) return [];

	const priority = (tier) => {
		if (tier === TIER.CHASE) return 5;
		if (tier === TIER.SIGNATURE) return 4;
		if (tier === TIER.DOUBLE_RARE) return 3;
		if (tier === TIER.FOIL) return 2;
		if (tier === TIER.RARE) return 1;
		return 0;
	};

	const sorted = pool
		.map((card) => ({ card, tier: classifyRarity(card.rarity) }))
		.sort((a, b) => priority(b.tier) - priority(a.tier));

	const picked = [];
	const seenNames = new Set();
	for (const { card } of sorted) {
		const nameKey = card.name || card.cardno;
		if (seenNames.has(nameKey)) continue;
		seenNames.add(nameKey);
		picked.push(card);
		if (picked.length >= count) break;
	}
	return picked;
}

function buildPools(rawCards) {
	const filtered = filterBoosterPool(rawCards);
	const annotated = filtered.map((card) => ({
		...card,
		_tier: classifyRarity(card.rarity),
		_isClimax: isClimaxCard(card),
		_baseKey: extractBaseKey(card.cardno),
	}));

	const commons = [];
	const uncommons = [];
	const climaxes = [];
	const byTier = [[], [], [], [], [], []];

	for (const card of annotated) {
		byTier[card._tier].push(card);
		if (card._isClimax && card._tier === TIER.COMMON) {
			climaxes.push(card);
		} else if (card._tier === TIER.COMMON) {
			const r = String(card.rarity || "").trim().toUpperCase();
			if (r === "U") uncommons.push(card);
			else commons.push(card);
		}
	}

	return {
		all: annotated,
		commons,
		uncommons,
		climaxes,
		byTier,
	};
}

function annotatePull(card, uid) {
	return {
		...card,
		_uid: uid,
	};
}

function createPackCards({ pools, spec, slotUpgrades, rng, uidRef }) {
	const cardsPerPack = Math.max(1, spec.cardsPerPack);
	const usedBaseKeys = new Set();
	const result = [];

	const take = (pool, fallback) => {
		const c = pickUnique(pool, usedBaseKeys, fallback, rng);
		return c ? annotatePull(c, `${uidRef.next++}-${c.cardno}`) : null;
	};

	const nonClimaxBase = pools.commons.length > 0 ? pools.commons : pools.all;
	const rareFallback =
		pools.byTier[TIER.RARE].length > 0
			? pools.byTier[TIER.RARE]
			: pools.byTier[TIER.DOUBLE_RARE].length > 0
			? pools.byTier[TIER.DOUBLE_RARE]
			: pools.all;

	if (spec.formatType === "premium") {
		const foilPool =
			pools.byTier[TIER.FOIL].length > 0
				? pools.byTier[TIER.FOIL]
				: pools.byTier[TIER.SIGNATURE].length > 0
				? pools.byTier[TIER.SIGNATURE]
				: pools.all;
		const guaranteedBack = slotUpgrades.length > 0 ? slotUpgrades : [TIER.FOIL];
		const frontCount = Math.max(0, cardsPerPack - guaranteedBack.length);

		for (let i = 0; i < frontCount; i++) {
			const card = take(nonClimaxBase, pools.all);
			if (card) result.push(card);
		}
		// Sort ascending so highest rarity sits at the very end
		const sortedUpgrades = guaranteedBack.slice().sort((a, b) => a - b);
		for (const tier of sortedUpgrades) {
			const pool = pools.byTier[tier].length > 0 ? pools.byTier[tier] : foilPool;
			const card = take(pool, pools.all);
			if (card) result.push(card);
		}
	} else {
		const sortedUpgrades = slotUpgrades.slice().sort((a, b) => a - b);
		// Standard / Extra pack: front C -> U -> Climax -> back slot(s) R/RR/Foil/Hit
		const hasClimaxSlot = pools.climaxes.length > 0 && cardsPerPack >= 5;
		const backCount = Math.min(
			cardsPerPack - (hasClimaxSlot ? 1 : 0),
			Math.max(1, sortedUpgrades.length)
		);
		const frontCount = Math.max(0, cardsPerPack - (hasClimaxSlot ? 1 : 0) - backCount);
		const uncommonTarget =
			spec.formatType === "extra"
				? Math.min(2, Math.floor(frontCount / 2))
				: Math.min(2, Math.max(0, Math.floor(frontCount / 3)));
		const commonTarget = Math.max(0, frontCount - uncommonTarget);

		for (let i = 0; i < commonTarget; i++) {
			const card = take(pools.commons, nonClimaxBase);
			if (card) result.push(card);
		}
		for (let i = 0; i < uncommonTarget; i++) {
			const card = take(pools.uncommons, nonClimaxBase);
			if (card) result.push(card);
		}
		if (hasClimaxSlot) {
			const cx = take(pools.climaxes, pools.all);
			if (cx) result.push(cx);
		}

		// Fill back slots; if fewer upgrades than backCount, pad front of back slots with R
		const backTiers = sortedUpgrades.slice(-backCount);
		while (backTiers.length < backCount) backTiers.unshift(TIER.RARE);

		for (const tier of backTiers) {
			const targetPool =
				pools.byTier[tier].length > 0 ? pools.byTier[tier] : rareFallback;
			const card = take(targetPool, rareFallback);
			if (card) result.push(card);
		}
	}

	// Safety pad if any pool edge case yielded fewer cards
	while (result.length < cardsPerPack && pools.all.length > 0) {
		const card = take(pools.all, pools.all);
		if (card) result.push(card);
		else break;
	}

	return result;
}

function assignBoxSlotUpgrades({ packsPerBox, spec, pools, rng }) {
	const packUpgrades = Array.from({ length: packsPerBox }, () => []);
	const availableIndices = () =>
		Array.from({ length: packsPerBox }, (_, i) => i);

	const shuffleIndices = (arr) => {
		const copy = arr.slice();
		for (let i = copy.length - 1; i > 0; i--) {
			const j = Math.floor(rng() * (i + 1));
			[copy[i], copy[j]] = [copy[j], copy[i]];
		}
		return copy;
	};

	// Determine box-level Signature & Chase rolls (independent probabilities, NOT deterministic carton!)
	const highHitSlots = [];
	if (pools.byTier[TIER.CHASE].length > 0 && rng() < spec.chaseChance) {
		highHitSlots.push(TIER.CHASE);
	} else if (pools.byTier[TIER.SIGNATURE].length > 0 && rng() < spec.signatureChance) {
		highHitSlots.push(TIER.SIGNATURE);
	}

	const foilTarget =
		pools.byTier[TIER.FOIL].length > 0 ? Math.max(0, Math.round(spec.foilPerBox)) : 0;
	const rrTarget =
		pools.byTier[TIER.DOUBLE_RARE].length > 0
			? Math.max(0, Math.min(packsPerBox, Math.round(spec.rrPerBox)))
			: 0;

	const order = shuffleIndices(availableIndices());
	let cursor = 0;

	// Place high hits first on distinct packs
	for (const hitTier of highHitSlots) {
		if (cursor < order.length) {
			packUpgrades[order[cursor++]].push(hitTier);
		}
	}

	// Place foils (in Premium Booster, guarantee at least 1 per pack when foilTarget >= packsPerBox)
	if (spec.formatType === "premium") {
		for (let i = 0; i < packsPerBox; i++) {
			if (packUpgrades[i].length === 0 && pools.byTier[TIER.FOIL].length > 0) {
				packUpgrades[i].push(TIER.FOIL);
			}
		}
	} else {
		let placedFoils = 0;
		for (let i = 0; i < order.length && placedFoils < foilTarget; i++) {
			const idx = order[(cursor + i) % order.length];
			if (packUpgrades[idx].length === 0) {
				packUpgrades[idx].push(TIER.FOIL);
				placedFoils++;
			}
		}
	}

	// Place RRs preferring empty packs first, then stacking as 2nd-to-last card if needed
	let placedRrs = 0;
	const rrOrder = shuffleIndices(availableIndices());
	for (const idx of rrOrder) {
		if (placedRrs >= rrTarget) break;
		if (packUpgrades[idx].length === 0) {
			packUpgrades[idx].push(TIER.DOUBLE_RARE);
			placedRrs++;
		}
	}
	for (const idx of rrOrder) {
		if (placedRrs >= rrTarget) break;
		if (packUpgrades[idx].length < 2) {
			packUpgrades[idx].push(TIER.DOUBLE_RARE);
			placedRrs++;
		}
	}

	return packUpgrades;
}

function assignLoosePackUpgrades({ spec, pools, rng }) {
	const upgrades = [];
	const pBox = Math.max(1, spec.packsPerBox);
	const pChase = pools.byTier[TIER.CHASE].length > 0 ? spec.chaseChance / pBox : 0;
	const pSig = pools.byTier[TIER.SIGNATURE].length > 0 ? spec.signatureChance / pBox : 0;
	const pFoil = pools.byTier[TIER.FOIL].length > 0 ? Math.min(1, spec.foilPerBox / pBox) : 0;
	const pRr = pools.byTier[TIER.DOUBLE_RARE].length > 0 ? Math.min(1, spec.rrPerBox / pBox) : 0;

	const roll = rng();
	if (roll < pChase) {
		upgrades.push(TIER.CHASE);
	} else if (roll < pChase + pSig) {
		upgrades.push(TIER.SIGNATURE);
	} else if (roll < pChase + pSig + pFoil || spec.formatType === "premium") {
		if (pools.byTier[TIER.FOIL].length > 0) upgrades.push(TIER.FOIL);
	} else if (roll < pChase + pSig + pFoil + pRr) {
		if (pools.byTier[TIER.DOUBLE_RARE].length > 0) upgrades.push(TIER.DOUBLE_RARE);
	}

	return upgrades;
}

export function buildSimulatedBoxes({
	cards = [],
	spec,
	mode = "box",
	count = 1,
	overrides = null,
	rng = Math.random,
}) {
	const effectiveSpec = {
		...spec,
		...(overrides || {}),
	};
	const pools = buildPools(cards);
	const uidRef = { next: 1 };
	const safeCount = Math.max(1, Math.floor(count || 1));

	const boxes = [];
	const allPacks = [];
	const allCards = [];

	if (mode === "pack") {
		const packs = [];
		for (let p = 0; p < safeCount; p++) {
			const upgrades = assignLoosePackUpgrades({ spec: effectiveSpec, pools, rng });
			const packCards = createPackCards({
				pools,
				spec: effectiveSpec,
				slotUpgrades: upgrades,
				rng,
				uidRef,
			});
			const maxTier = packCards.reduce((m, c) => Math.max(m, c._tier), TIER.COMMON);
			const topCard = packCards.find((c) => c._tier === maxTier) || packCards[packCards.length - 1];
			const packObj = {
				boxIndex: 0,
				packIndex: p,
				cards: packCards,
				maxTier,
				maxRarity: topCard?.rarity || "",
				hasHit: maxTier >= TIER.FOIL,
			};
			packs.push(packObj);
			allPacks.push(packObj);
			allCards.push(...packCards);
		}
		const boxMaxTier = packs.reduce((m, p) => Math.max(m, p.maxTier), TIER.COMMON);
		boxes.push({
			boxIndex: 0,
			packs,
			maxTier: boxMaxTier,
			hitCount: allCards.filter((c) => c._tier >= TIER.FOIL).length,
		});
	} else {
		const packsPerBox = Math.max(1, Math.round(effectiveSpec.packsPerBox));
		for (let b = 0; b < safeCount; b++) {
			const upgradesByPack = assignBoxSlotUpgrades({
				packsPerBox,
				spec: effectiveSpec,
				pools,
				rng,
			});
			const packs = [];
			for (let p = 0; p < packsPerBox; p++) {
				const packCards = createPackCards({
					pools,
					spec: effectiveSpec,
					slotUpgrades: upgradesByPack[p],
					rng,
					uidRef,
				});
				const maxTier = packCards.reduce((m, c) => Math.max(m, c._tier), TIER.COMMON);
				const topCard = packCards.find((c) => c._tier === maxTier) || packCards[packCards.length - 1];
				const packObj = {
					boxIndex: b,
					packIndex: p,
					cards: packCards,
					maxTier,
					maxRarity: topCard?.rarity || "",
					hasHit: maxTier >= TIER.FOIL,
				};
				packs.push(packObj);
				allPacks.push(packObj);
				allCards.push(...packCards);
			}
			const boxMaxTier = packs.reduce((m, p) => Math.max(m, p.maxTier), TIER.COMMON);
			boxes.push({
				boxIndex: b,
				packs,
				maxTier: boxMaxTier,
				hitCount: packs.reduce(
					(sum, pk) => sum + pk.cards.filter((c) => c._tier >= TIER.FOIL).length,
					0
				),
			});
		}
	}

	const hits = allCards
		.filter((c) => c._tier >= TIER.FOIL)
		.sort((a, b) => b._tier - a._tier);
	const maxTier = allCards.reduce((m, c) => Math.max(m, c._tier), TIER.COMMON);

	return {
		boxes,
		allPacks,
		allCards,
		hits,
		maxTier,
		spec: effectiveSpec,
	};
}
