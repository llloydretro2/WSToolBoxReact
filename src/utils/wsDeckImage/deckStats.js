// WS Deck stats, color/type normalization, trigger mapping, and sorting (pure JS)

export const WS_COLORS = {
	yellow: { hex: "#eab308", light: "#fde047", labelKey: "deckImage.colors.yellow" },
	green:  { hex: "#22c55e", light: "#4ade80", labelKey: "deckImage.colors.green" },
	red:    { hex: "#ef4444", light: "#f87171", labelKey: "deckImage.colors.red" },
	blue:   { hex: "#3b82f6", light: "#60a5fa", labelKey: "deckImage.colors.blue" },
	purple: { hex: "#a855f7", light: "#c084fc", labelKey: "deckImage.colors.purple" },
};

const COLOR_ORDER = ["yellow", "green", "red", "blue", "purple"];
const COLOR_RANK = new Map(COLOR_ORDER.map((c, i) => [c, i]));

const TYPE_RANK = {
	character: 0,
	event: 1,
	climax: 2,
};

export const TRIGGER_ICON_FILES = {
	soul:     "/assets/triggers/soul.gif",
	"2soul":  "/assets/triggers/2soul.gif",
	gate:     "/assets/triggers/gate.gif",
	choice:   "/assets/triggers/choice.gif",
	comeback: "/assets/triggers/comeback.gif",
	standby:  "/assets/triggers/standby.gif",
	treasure: "/assets/triggers/treasure.gif",
	draw:     "/assets/triggers/draw.gif",
	shot:     "/assets/triggers/shot.gif",
	return:   "/assets/triggers/return.gif",
	pool:     "/assets/triggers/pool.gif",
};

const TRIGGER_ORDER = [
	"soul",
	"2soul",
	"comeback",
	"gate",
	"choice",
	"standby",
	"treasure",
	"draw",
	"shot",
	"return",
	"pool",
];

export function normalizeCardType(card) {
	const raw = String(card?.card_type || card?.type || "").trim().toLowerCase();
	if (!raw) return "character";
	if (raw.includes("クライマックス") || raw.includes("climax") || raw.includes("高潮") || raw === "cx") {
		return "climax";
	}
	if (raw.includes("イベント") || raw.includes("event") || raw.includes("事件")) {
		return "event";
	}
	return "character";
}

export function normalizeColor(color) {
	const raw = String(color || "").trim().toLowerCase();
	if (raw === "yellow" || raw.startsWith("黄")) return "yellow";
	if (raw === "green" || raw.startsWith("緑") || raw.startsWith("绿")) return "green";
	if (raw === "red" || raw.startsWith("赤") || raw.startsWith("红")) return "red";
	if (raw === "blue" || raw.startsWith("青") || raw.startsWith("蓝")) return "blue";
	if (raw === "purple" || raw.startsWith("紫")) return "purple";
	return null;
}

function mapSingleTrigger(raw) {
	const t = String(raw || "").trim().toLowerCase();
	if (!t || t === "-" || t === "none" || t === "null") return null;
	if (t === "soul+2" || t === "2soul" || t === "soul2" || t === "ソウル+2" || t === "ダブルソウル") return "2soul";
	if (t === "soul+1" || t === "soul" || t === "1soul" || t === "ソウル" || t === "ソウル+1") return "soul";
	if (t.includes("gate") || t.includes("ゲート") || t.includes("門") || t.includes("门") || t.includes("pants")) return "gate";
	if (t.includes("choice") || t.includes("チョイス") || t.includes("选择")) return "choice";
	if (t.includes("comeback") || t.includes("salvage") || t.includes("door") || t.includes("カムバック") || t.includes("扉") || t.includes("回收")) return "comeback";
	if (t.includes("standby") || t.includes("スタンバイ") || t.includes("電") || t.includes("电") || t.includes("電源") || t.includes("电源")) return "standby";
	if (t.includes("treasure") || t.includes("bar") || t.includes("gold") || t.includes("トレジャー") || t.includes("宝")) return "treasure";
	if (t.includes("draw") || t.includes("book") || t.includes("ドロー") || t.includes("本") || t.includes("书")) return "draw";
	if (t.includes("shot") || t.includes("flame") || t.includes("ショット") || t.includes("炎") || t.includes("火")) return "shot";
	if (t.includes("return") || t.includes("bounce") || t.includes("wind") || t.includes("リターン") || t.includes("風") || t.includes("风")) return "return";
	if (t.includes("pool") || t.includes("bag") || t.includes("stock") || t.includes("プール") || t.includes("袋")) return "pool";
	return null;
}

export function parseCardTriggers(triggerArr) {
	if (!triggerArr) return [];
	const list = Array.isArray(triggerArr) ? triggerArr : [triggerArr];
	const mapped = [];
	for (const raw of list) {
		const key = mapSingleTrigger(raw);
		if (key) mapped.push(key);
	}
	return mapped;
}

export function sortDeckItems(items, sortMode = "standard") {
	const arr = Array.isArray(items) ? items.slice() : [];
	if (sortMode === "input") {
		return arr.sort((a, b) => (a.firstIndex ?? 0) - (b.firstIndex ?? 0));
	}

	return arr.sort((a, b) => {
		const typeA = normalizeCardType(a.card);
		const typeB = normalizeCardType(b.card);
		const isCxA = typeA === "climax";
		const isCxB = typeB === "climax";
		if (isCxA !== isCxB) return isCxA ? 1 : -1;

		const colorA = COLOR_RANK.get(normalizeColor(a.card?.color)) ?? 99;
		const colorB = COLOR_RANK.get(normalizeColor(b.card?.color)) ?? 99;

		if (isCxA && isCxB) {
			if (colorA !== colorB) return colorA - colorB;
			return String(a.cardno || "").localeCompare(String(b.cardno || ""));
		}

		const lvA = Number.isFinite(Number(a.card?.level)) ? Number(a.card.level) : 99;
		const lvB = Number.isFinite(Number(b.card?.level)) ? Number(b.card.level) : 99;
		if (lvA !== lvB) return lvA - lvB;

		const tRankA = TYPE_RANK[typeA] ?? 9;
		const tRankB = TYPE_RANK[typeB] ?? 9;
		if (tRankA !== tRankB) return tRankA - tRankB;

		const costA = Number.isFinite(Number(a.card?.cost)) ? Number(a.card.cost) : 99;
		const costB = Number.isFinite(Number(b.card?.cost)) ? Number(b.card.cost) : 99;
		if (costA !== costB) return costA - costB;

		if (colorA !== colorB) return colorA - colorB;
		return String(a.cardno || "").localeCompare(String(b.cardno || ""));
	});
}

export function computeDeckStats(items) {
	const levels = { 0: 0, 1: 0, 2: 0, 3: 0, cx: 0 };
	const types = { character: 0, event: 0, climax: 0 };
	const colorCounts = { yellow: 0, green: 0, red: 0, blue: 0, purple: 0 };
	const triggerCounts = {};
	const seriesCounts = new Map();
	let totalCards = 0;

	for (const item of Array.isArray(items) ? items : []) {
		const count = item.count || 0;
		totalCards += count;
		const card = item.card;
		if (!card) continue;

		const type = normalizeCardType(card);
		types[type] = (types[type] || 0) + count;

		if (type === "climax") {
			levels.cx += count;
		} else {
			const lv = Number(card.level);
			if (lv === 0 || lv === 1 || lv === 2 || lv === 3) {
				levels[lv] += count;
			} else if (Number.isFinite(lv) && lv > 3) {
				levels[3] += count;
			}
		}

		const color = normalizeColor(card.color);
		if (color && colorCounts[color] !== undefined) {
			colorCounts[color] += count;
		}

		for (const trig of parseCardTriggers(card.trigger)) {
			triggerCounts[trig] = (triggerCounts[trig] || 0) + count;
		}

		const seriesName = String(card.series || card.product_name || "").trim();
		if (seriesName) {
			seriesCounts.set(seriesName, (seriesCounts.get(seriesName) || 0) + count);
		}
	}

	const dominantColors = COLOR_ORDER
		.map((color) => ({ color, count: colorCounts[color] }))
		.filter((c) => c.count > 0)
		.sort((a, b) => b.count - a.count)
		.map((c) => c.color);

	const triggers = TRIGGER_ORDER
		.map((key) => ({ key, count: triggerCounts[key] || 0, icon: TRIGGER_ICON_FILES[key] }))
		.filter((t) => t.count > 0);

	let suggestedTitle = "";
	let bestSeriesCount = -1;
	for (const [name, cnt] of seriesCounts.entries()) {
		if (cnt > bestSeriesCount) {
			bestSeriesCount = cnt;
			suggestedTitle = name;
		}
	}

	return {
		totalCards,
		uniqueCount: Array.isArray(items) ? items.length : 0,
		levels,
		types,
		colors: colorCounts,
		dominantColors,
		triggers,
		suggestedTitle,
	};
}
