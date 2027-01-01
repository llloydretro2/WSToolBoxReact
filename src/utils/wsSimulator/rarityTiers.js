export const TIER = {
	COMMON: 0,
	RARE: 1,
	DOUBLE_RARE: 2,
	FOIL: 3,
	SIGNATURE: 4,
	CHASE: 5,
};

export const TIER_META = {
	[TIER.COMMON]: {
		key: "common",
		labelKey: "simulator.tiers.common",
		primary: "#94a3b8",
		secondary: "#cbd5e1",
		glow: "rgba(148, 163, 184, 0.25)",
		seamGradient: "linear-gradient(90deg, transparent, rgba(226,232,240,0.45), transparent)",
		badgeClass: "bg-slate-200 text-slate-700 border-slate-300",
		particleCount: 0,
		shake: "none",
		revealDelayMs: 0,
	},
	[TIER.RARE]: {
		key: "rare",
		labelKey: "simulator.tiers.rare",
		primary: "#e2e8f0",
		secondary: "#94a3b8",
		glow: "rgba(226, 232, 240, 0.55)",
		seamGradient: "linear-gradient(90deg, transparent, rgba(248,250,252,0.85), transparent)",
		badgeClass: "bg-gradient-to-r from-slate-200 via-white to-slate-300 text-slate-800 border-slate-300",
		particleCount: 4,
		shake: "none",
		revealDelayMs: 0,
	},
	[TIER.DOUBLE_RARE]: {
		key: "rr",
		labelKey: "simulator.tiers.rr",
		primary: "#818cf8",
		secondary: "#c084fc",
		glow: "rgba(129, 140, 248, 0.72)",
		seamGradient: "linear-gradient(90deg, transparent, #60a5fa, #a78bfa, #60a5fa, transparent)",
		badgeClass: "bg-gradient-to-r from-indigo-500 via-violet-500 to-blue-500 text-white border-indigo-300",
		particleCount: 8,
		shake: "light",
		revealDelayMs: 100,
	},
	[TIER.FOIL]: {
		key: "foil",
		labelKey: "simulator.tiers.foil",
		primary: "#fbbf24",
		secondary: "#f59e0b",
		glow: "rgba(251, 191, 36, 0.85)",
		seamGradient: "linear-gradient(90deg, transparent, #fde68a, #f59e0b, #fff7ed, #f59e0b, transparent)",
		badgeClass: "bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-amber-950 border-yellow-200",
		particleCount: 14,
		shake: "light",
		revealDelayMs: 220,
	},
	[TIER.SIGNATURE]: {
		key: "signature",
		labelKey: "simulator.tiers.signature",
		primary: "#f97316",
		secondary: "#facc15",
		glow: "rgba(251, 146, 60, 0.92)",
		seamGradient: "linear-gradient(90deg, #fb923c, #fef08a, #ffffff, #f59e0b, #fb7185)",
		badgeClass: "bg-gradient-to-r from-orange-500 via-amber-300 to-rose-500 text-slate-950 border-yellow-200 shadow-lg",
		particleCount: 26,
		shake: "med",
		revealDelayMs: 380,
	},
	[TIER.CHASE]: {
		key: "chase",
		labelKey: "simulator.tiers.chase",
		primary: "#ec4899",
		secondary: "#38bdf8",
		glow: "rgba(236, 72, 153, 0.95)",
		seamGradient: "linear-gradient(90deg, #f43f5e, #facc15, #34d399, #38bdf8, #a855f7, #f43f5e)",
		badgeClass: "bg-gradient-to-r from-fuchsia-500 via-amber-300 via-cyan-400 to-violet-500 text-slate-950 border-white shadow-xl",
		particleCount: 42,
		shake: "heavy",
		revealDelayMs: 520,
	},
};

const CLIMAX_TYPES = new Set(["クライマックス", "Climax", "高潮卡"]);

const CHASE_RARITIES = new Set([
	"SSP", "SSP+", "SEC", "SEC+", "OFR/SEC", "AGR", "SIR", "ABR",
	"AVGR", "CSMR", "SGNM", "ZHS", "LUXO", "MAX", "MKS", "OLR",
	"PXR", "RBR", "SCC", "WIR", "WR",
]);

const SIGNATURE_RARITIES = new Set([
	"SP", "SPA", "SPB", "SPM", "SPMA", "SPMB", "SPYR", "MSP",
	"TDSP", "TSP", "C/SP", "U/SP", "R/SP", "RR/SP", "OFR", "HYR",
	"GUR", "GFR", "KBR", "FBR", "DCR", "BDR", "SBR", "RVR", "STR",
	"KSC", "LCR", "LLR", "LRP", "LRR", "MDR", "MVR", "PER", "PIR",
	"PPR", "RTR", "SWR", "TGR", "TRV", "TTR", "XR", "ASR", "ATR",
	"ACS", "AR", "BNP", "DCP", "DSR", "FOP", "FXR", "GBCR", "GGR",
	"HND", "HRR", "IFP", "IGP", "JJR", "KP", "KR", "LNR", "M@P",
	"MR", "OR", "PS", "SHR", "VR", "ΜR", "SR★★★", "SR⁂", "SR3", "RRR+",
]);

const FOIL_RARITIES = new Set([
	"SR", "SR★", "SR★★", "SR*", "SR⁑", "SR1", "SR2",
	"RRR", "HLP", "FP", "SHP", "BP", "CA", "HC", "HR", "HU",
]);

const DOUBLE_RARE_RARITIES = new Set(["RR", "RR+"]);
const RARE_RARITIES = new Set(["R", "R+", "FR"]);
const COMMON_RARITIES = new Set([
	"C", "U", "CC", "CR", "N", "CO", "CU", "PA", "LL", "NR",
	"RE", "UA", "DD", "DAN", "PR", "PR+", "TD", "TDP", "P", "0", "-", "",
]);

const PROMO_OR_TD_RARITIES = new Set(["PR", "PR+", "TD", "TDP", "TDSP", "TSP"]);

export function normalizeRarity(rarity) {
	return String(rarity ?? "")
		.trim()
		.replace(/＋/g, "+")
		.replace(/＊/g, "*");
}

export function classifyRarity(rarity) {
	const raw = normalizeRarity(rarity);
	const upper = raw.toUpperCase();

	if (CHASE_RARITIES.has(upper)) return TIER.CHASE;
	if (SIGNATURE_RARITIES.has(upper)) return TIER.SIGNATURE;
	if (FOIL_RARITIES.has(upper)) return TIER.FOIL;
	if (DOUBLE_RARE_RARITIES.has(upper)) return TIER.DOUBLE_RARE;
	if (RARE_RARITIES.has(upper)) return TIER.RARE;
	if (COMMON_RARITIES.has(upper)) return TIER.COMMON;

	// Heuristic fallback for future/unseen promo parallel codes
	if (upper.includes("SSP") || upper.includes("SEC") || upper.includes("AGR") || upper.includes("SIR")) {
		return TIER.CHASE;
	}
	if (upper.includes("SP") || upper.includes("OFR")) return TIER.SIGNATURE;
	if (upper.includes("RRR") || upper.includes("SR")) return TIER.FOIL;
	if (upper.startsWith("RR")) return TIER.DOUBLE_RARE;
	if (upper === "R" || upper.startsWith("R+")) return TIER.RARE;
	if (upper && /^[A-Z0-9★⁂⁑+/\-@]+$/.test(upper)) return TIER.FOIL;
	return TIER.COMMON;
}

export function isClimaxCard(card) {
	if (!card) return false;
	if (CLIMAX_TYPES.has(card.card_type)) return true;
	const upper = normalizeRarity(card.rarity).toUpperCase();
	return upper === "CC" || upper === "CR";
}

export function isPromoOrTdRarity(rarity) {
	return PROMO_OR_TD_RARITIES.has(normalizeRarity(rarity).toUpperCase());
}

export function getTierMeta(tier) {
	return TIER_META[tier] ?? TIER_META[TIER.COMMON];
}
