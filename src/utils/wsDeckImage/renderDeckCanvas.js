// High-resolution (2×) WS Deck Poster Canvas Renderer & Export Helpers

import { WS_COLORS, normalizeCardType, normalizeColor } from "./deckStats.js";
import { resolveCanvasImageUrl } from "./fetchDeckCards.js";

const DPR = 2;
const POSTER_W = 1120;
const PAD = 34;
const INNER_W = POSTER_W - PAD * 2;
const CARD_RATIO = 265 / 373; // exact WS portrait ratio
const LOAD_CONCURRENCY = 8;

const imageCache = new Map();

const THEME_STYLES = {
	obsidian: {
		bgTop: "#0b1019",
		bgBot: "#141c2b",
		panelBg: "rgba(255,255,255,0.06)",
		panelBorder: "rgba(255,255,255,0.12)",
		text: "#f8fafc",
		textSub: "rgba(226,232,240,0.72)",
		textMuted: "rgba(148,163,184,0.85)",
		rule: "rgba(255,255,255,0.12)",
		cardBorder: "rgba(255,255,255,0.16)",
		placeholderBg: "#1e293b",
		placeholderFg: "#cbd5e1",
		barTrack: "rgba(255,255,255,0.10)",
		badgeBg: "rgba(15,23,42,0.92)",
		badgeBorder: "rgba(255,255,255,0.65)",
		badgeText: "#ffffff",
		shadowColor: "rgba(0,0,0,0.45)",
		isDark: true,
	},
	gallery: {
		bgTop: "#f8fafc",
		bgBot: "#e9eff6",
		panelBg: "rgba(255,255,255,0.86)",
		panelBorder: "rgba(15,23,42,0.09)",
		text: "#0f172a",
		textSub: "#334155",
		textMuted: "#64748b",
		rule: "rgba(15,23,42,0.10)",
		cardBorder: "rgba(15,23,42,0.12)",
		placeholderBg: "#e2e8f0",
		placeholderFg: "#334155",
		barTrack: "rgba(15,23,42,0.08)",
		badgeBg: "rgba(15,23,42,0.92)",
		badgeBorder: "rgba(255,255,255,0.95)",
		badgeText: "#ffffff",
		shadowColor: "rgba(15,23,42,0.18)",
		isDark: false,
	},
	prism: {
		bgTop: "#111827",
		bgBot: "#090d16",
		panelBg: "rgba(0,0,0,0.34)",
		panelBorder: "rgba(255,255,255,0.18)",
		text: "#ffffff",
		textSub: "rgba(241,245,249,0.82)",
		textMuted: "rgba(203,213,225,0.78)",
		rule: "rgba(255,255,255,0.18)",
		cardBorder: "rgba(255,255,255,0.22)",
		placeholderBg: "rgba(15,23,42,0.75)",
		placeholderFg: "#f1f5f9",
		barTrack: "rgba(255,255,255,0.16)",
		badgeBg: "rgba(15,23,42,0.94)",
		badgeBorder: "rgba(255,255,255,0.80)",
		badgeText: "#ffffff",
		shadowColor: "rgba(0,0,0,0.5)",
		isDark: true,
	},
};

function hexToRgba(hex, alpha) {
	const clean = hex.replace("#", "");
	const num = parseInt(clean, 16);
	const r = (num >> 16) & 255;
	const g = (num >> 8) & 255;
	const b = num & 255;
	return `rgba(${r},${g},${b},${alpha})`;
}

function loadImage(src) {
	if (!src) return Promise.resolve(null);
	if (imageCache.has(src)) return Promise.resolve(imageCache.get(src));
	return new Promise((resolve) => {
		const img = new Image();
		img.crossOrigin = "anonymous";
		img.onload = () => {
			imageCache.set(src, img);
			resolve(img);
		};
		img.onerror = () => resolve(null);
		img.src = src;
	});
}

async function loadAssets(urls, onProgress) {
	const unique = Array.from(new Set(urls.filter(Boolean)));
	const map = new Map();
	let done = 0;
	onProgress?.(0, unique.length);

	let cursor = 0;
	async function worker() {
		while (cursor < unique.length) {
			const url = unique[cursor++];
			const img = await loadImage(url);
			if (img) map.set(url, img);
			done++;
			onProgress?.(done, unique.length);
		}
	}

	const workers = Array.from(
		{ length: Math.min(LOAD_CONCURRENCY, Math.max(1, unique.length)) },
		() => worker()
	);
	await Promise.all(workers);
	return map;
}

function roundRect(ctx, x, y, w, h, r) {
	const radius = Math.min(r, w / 2, h / 2);
	ctx.beginPath();
	ctx.moveTo(x + radius, y);
	ctx.arcTo(x + w, y, x + w, y + h, radius);
	ctx.arcTo(x + w, y + h, x, y + h, radius);
	ctx.arcTo(x, y + h, x, y, radius);
	ctx.arcTo(x, y, x + w, y, radius);
	ctx.closePath();
}

function drawTruncatedText(ctx, text, x, y, maxW) {
	const str = String(text || "");
	if (!str) return;
	if (ctx.measureText(str).width <= maxW) {
		ctx.fillText(str, x, y);
		return;
	}
	let out = str;
	while (out.length > 0 && ctx.measureText(`${out}…`).width > maxW) {
		out = out.slice(0, -1);
	}
	ctx.fillText(`${out}…`, x, y);
}

function drawPill(ctx, text, x, y, { bg, border, fg, fontSize = 11, padX = 10, h = 22 }) {
	ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
	const w = Math.ceil(ctx.measureText(text).width) + padX * 2;
	roundRect(ctx, x, y, w, h, h / 2);
	ctx.fillStyle = bg;
	ctx.fill();
	if (border) {
		ctx.strokeStyle = border;
		ctx.lineWidth = 1;
		ctx.stroke();
	}
	ctx.fillStyle = fg;
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";
	ctx.fillText(text, x + padX, y + h / 2 + 0.5);
	return w;
}

function drawPlaceholderCard(ctx, item, x, y, w, h, style) {
	const colorKey = normalizeColor(item.card?.color);
	const accentHex = colorKey ? WS_COLORS[colorKey].hex : style.placeholderFg;
	roundRect(ctx, x, y, w, h, 8);
	ctx.fillStyle = style.placeholderBg;
	ctx.fill();

	// Top color stripe
	ctx.save();
	roundRect(ctx, x, y, w, h, 8);
	ctx.clip();
	ctx.fillStyle = accentHex;
	ctx.fillRect(x, y, w, 6);
	ctx.restore();

	ctx.strokeStyle = style.cardBorder;
	ctx.lineWidth = 1;
	roundRect(ctx, x, y, w, h, 8);
	ctx.stroke();

	ctx.fillStyle = style.placeholderFg;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.font = `700 ${Math.max(10, Math.round(w * 0.085))}px ui-monospace, SFMono-Regular, monospace`;
	drawTruncatedText(ctx, item.cardno, x + w / 2, y + h / 2 - 8, w - 16);
	if (item.card?.name) {
		ctx.font = `500 ${Math.max(9, Math.round(w * 0.07))}px system-ui, -apple-system, sans-serif`;
		ctx.fillStyle = style.textMuted;
		drawTruncatedText(ctx, item.card.name, x + w / 2, y + h / 2 + 12, w - 16);
	}
}

function drawCardImage(ctx, img, x, y, w, h, rotateToMatch, style) {
	ctx.save();
	ctx.shadowColor = style.shadowColor;
	ctx.shadowBlur = 14;
	ctx.shadowOffsetY = 5;
	roundRect(ctx, x, y, w, h, 8);
	ctx.fillStyle = style.isDark ? "#0f172a" : "#e2e8f0";
	ctx.fill();
	ctx.restore();

	ctx.save();
	roundRect(ctx, x, y, w, h, 8);
	ctx.clip();

	const imgW = img.naturalWidth || img.width;
	const imgH = img.naturalHeight || img.height;
	const slotLandscape = w > h;
	const imgLandscape = imgW > imgH;

	if (rotateToMatch && slotLandscape !== imgLandscape) {
		ctx.translate(x + w / 2, y + h / 2);
		ctx.rotate(-Math.PI / 2);
		const scale = Math.max(h / imgW, w / imgH);
		const dw = imgW * scale;
		const dh = imgH * scale;
		ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
	} else {
		const scale = Math.max(w / imgW, h / imgH);
		const dw = imgW * scale;
		const dh = imgH * scale;
		ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
	}
	ctx.restore();

	ctx.strokeStyle = style.cardBorder;
	ctx.lineWidth = 1;
	roundRect(ctx, x, y, w, h, 8);
	ctx.stroke();
}

function drawCountBadge(ctx, count, x, y, w, h, style, accentHex) {
	const text = `×${count}`;
	const fontSize = Math.max(12, Math.min(18, Math.round(Math.min(w, h) * 0.125)));
	ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
	const tw = ctx.measureText(text).width;
	const bw = Math.max(fontSize * 2.1, tw + 16);
	const bh = fontSize + 10;
	const bx = x + w - bw - 6;
	const by = y + h - bh - 6;

	ctx.save();
	ctx.shadowColor = "rgba(0,0,0,0.45)";
	ctx.shadowBlur = 8;
	ctx.shadowOffsetY = 2;
	roundRect(ctx, bx, by, bw, bh, bh / 2);
	ctx.fillStyle = style.badgeBg;
	ctx.fill();
	ctx.restore();

	roundRect(ctx, bx, by, bw, bh, bh / 2);
	ctx.strokeStyle = accentHex || style.badgeBorder;
	ctx.lineWidth = 2;
	ctx.stroke();

	ctx.fillStyle = style.badgeText;
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	ctx.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
}

function resolveAutoCols(count, layout) {
	if (layout === "spread") {
		if (count <= 32) return 8;
		return 10;
	}
	if (count <= 10) return 5;
	if (count <= 12) return 6;
	if (count <= 18) return 6;
	if (count <= 24) return 8;
	return 8;
}

function drawBackground(ctx, totalH, theme, style, dominantColors) {
	const bgGrad = ctx.createLinearGradient(0, 0, 0, totalH);
	bgGrad.addColorStop(0, style.bgTop);
	bgGrad.addColorStop(1, style.bgBot);
	ctx.fillStyle = bgGrad;
	ctx.fillRect(0, 0, POSTER_W, totalH);

	const c1 = WS_COLORS[dominantColors[0]]?.hex || "#5ce626";
	const c2 = WS_COLORS[dominantColors[1] || dominantColors[0]]?.hex || "#3b82f6";

	if (theme === "prism") {
		const g1 = ctx.createLinearGradient(0, 0, POSTER_W, totalH);
		g1.addColorStop(0, hexToRgba(c1, 0.52));
		g1.addColorStop(0.5, hexToRgba(c2, 0.28));
		g1.addColorStop(1, "rgba(9,13,22,0.92)");
		ctx.fillStyle = g1;
		ctx.fillRect(0, 0, POSTER_W, totalH);
	} else if (theme === "obsidian") {
		const r1 = ctx.createRadialGradient(140, 80, 20, 140, 80, 560);
		r1.addColorStop(0, hexToRgba(c1, 0.24));
		r1.addColorStop(1, "rgba(0,0,0,0)");
		ctx.fillStyle = r1;
		ctx.fillRect(0, 0, POSTER_W, totalH);

		const r2 = ctx.createRadialGradient(POSTER_W - 140, 120, 20, POSTER_W - 140, 120, 520);
		r2.addColorStop(0, hexToRgba(c2, 0.2));
		r2.addColorStop(1, "rgba(0,0,0,0)");
		ctx.fillStyle = r2;
		ctx.fillRect(0, 0, POSTER_W, totalH);
	} else {
		// Gallery: delicate top accent bar
		const bar = ctx.createLinearGradient(0, 0, POSTER_W, 0);
		bar.addColorStop(0, c1);
		bar.addColorStop(1, c2);
		ctx.fillStyle = bar;
		ctx.fillRect(0, 0, POSTER_W, 6);
	}
}

export async function renderDeckCanvas(canvas, {
	items = [],
	stats,
	title = "",
	subtitle = "",
	lang = "jp",
	theme = "obsidian",
	layout = "compact",
	columns = "auto",
	separateClimax = true,
	showCardNo = false,
	onProgress,
}) {
	const style = THEME_STYLES[theme] || THEME_STYLES.obsidian;
	const dominantColors = stats?.dominantColors?.length ? stats.dominantColors : ["green"];
	const primaryAccent = WS_COLORS[dominantColors[0]]?.hex || "#22c55e";

	const cxItems = separateClimax
		? items.filter((it) => normalizeCardType(it.card) === "climax")
		: [];
	const mainItems = separateClimax
		? items.filter((it) => normalizeCardType(it.card) !== "climax")
		: items;

	// Build rendered slots (compact keeps 1 slot per unique card with ×N badge; spread expands)
	const mainSlots = layout === "spread"
		? mainItems.flatMap((it) => Array.from({ length: it.count }, () => it))
		: mainItems;
	const cxSlots = layout === "spread"
		? cxItems.flatMap((it) => Array.from({ length: it.count }, () => it))
		: cxItems;

	const gap = layout === "spread" ? 8 : 14;
	const labelH = showCardNo ? 18 : 0;

	const mainCols = columns === "auto"
		? resolveAutoCols(mainSlots.length, layout)
		: Math.max(4, Math.min(10, Number(columns) || 6));
	const cardW = Math.floor((INNER_W - gap * (mainCols - 1)) / mainCols);
	const cardH = Math.round(cardW / CARD_RATIO);
	const mainRows = mainSlots.length > 0 ? Math.ceil(mainSlots.length / mainCols) : 0;
	const mainGridH = mainRows > 0 ? mainRows * (cardH + labelH) + (mainRows - 1) * gap : 0;

	// Climax landscape showcase geometry
	let cxCols = 0;
	let cxW = 0;
	let cxH = 0;
	let cxRows = 0;
	let cxSectionH = 0;
	const cxHeaderH = 30;
	if (cxSlots.length > 0) {
		cxCols = layout === "spread"
			? Math.min(4, cxSlots.length)
			: Math.min(4, Math.max(2, cxSlots.length));
		cxW = Math.floor((INNER_W - gap * (cxCols - 1)) / cxCols);
		cxH = Math.round(cxW * CARD_RATIO); // landscape: h < w
		cxRows = Math.ceil(cxSlots.length / cxCols);
		cxSectionH = 26 + cxHeaderH + cxRows * (cxH + labelH) + (cxRows - 1) * gap;
	}

	const headerH = 148;
	const headerGap = 24;
	const footerH = 44;
	const totalH = PAD + headerH + headerGap + mainGridH + cxSectionH + 22 + footerH + PAD;

	// Collect all images to load
	const cardUrls = items.map((it) => resolveCanvasImageUrl(it.card?.image_url));
	const triggerUrls = (stats?.triggers || []).map((t) => t.icon);
	const assets = await loadAssets([...cardUrls, ...triggerUrls], onProgress);

	// Size canvas at 2× pixel resolution
	canvas.width = POSTER_W * DPR;
	canvas.height = totalH * DPR;
	canvas.style.width = `${POSTER_W}px`;
	canvas.style.height = `${totalH}px`;

	const ctx = canvas.getContext("2d");
	ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

	// 1. Background
	drawBackground(ctx, totalH, theme, style, dominantColors);

	// 2. Header Card
	const hx = PAD;
	const hy = PAD;
	roundRect(ctx, hx, hy, INNER_W, headerH, 20);
	ctx.fillStyle = style.panelBg;
	ctx.fill();
	ctx.strokeStyle = style.panelBorder;
	ctx.lineWidth = 1;
	ctx.stroke();

	// Left block: Title + Subtitle + Status Pills
	const leftW = 540;
	const displayTitle = (title || stats?.suggestedTitle || "Weiss Schwarz Deck").trim();
	ctx.fillStyle = style.text;
	ctx.textAlign = "left";
	ctx.textBaseline = "top";
	ctx.font = `900 32px system-ui, -apple-system, sans-serif`;
	drawTruncatedText(ctx, displayTitle, hx + 26, hy + 24, leftW);

	const subText = subtitle.trim() || `${lang.toUpperCase()} · ${stats?.types?.character ?? 0} CH / ${stats?.types?.event ?? 0} EV / ${stats?.types?.climax ?? 0} CX`;
	ctx.fillStyle = style.textSub;
	ctx.font = `500 14px system-ui, -apple-system, sans-serif`;
	drawTruncatedText(ctx, subText, hx + 26, hy + 68, leftW);

	let px = hx + 26;
	const py = hy + 102;
	const totalCards = stats?.totalCards ?? 0;
	const is50 = totalCards === 50;
	px += drawPill(ctx, `${totalCards} CARDS`, px, py, {
		bg: is50 ? "rgba(34,197,94,0.2)" : "rgba(245,158,11,0.22)",
		border: is50 ? "rgba(34,197,94,0.55)" : "rgba(245,158,11,0.6)",
		fg: is50 ? (style.isDark ? "#4ade80" : "#15803d") : (style.isDark ? "#fbbf24" : "#b45309"),
	}) + 8;
	px += drawPill(ctx, `${stats?.uniqueCount ?? 0} UNIQUE`, px, py, {
		bg: style.barTrack,
		border: style.panelBorder,
		fg: style.textSub,
	}) + 8;
	drawPill(ctx, lang.toUpperCase(), px, py, {
		bg: hexToRgba(primaryAccent, 0.2),
		border: hexToRgba(primaryAccent, 0.55),
		fg: style.isDark ? WS_COLORS[dominantColors[0]]?.light || primaryAccent : style.text,
	});

	// Vertical divider inside header
	ctx.strokeStyle = style.rule;
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(hx + 586, hy + 22);
	ctx.lineTo(hx + 586, hy + headerH - 22);
	ctx.stroke();

	// Right block: Level curve + Color bar + Trigger icons
	const rx = hx + 610;
	const rw = INNER_W - 636;

	// Level curve bars
	const lvEntries = [
		{ label: "Lv0", count: stats?.levels?.[0] ?? 0 },
		{ label: "Lv1", count: stats?.levels?.[1] ?? 0 },
		{ label: "Lv2", count: stats?.levels?.[2] ?? 0 },
		{ label: "Lv3", count: stats?.levels?.[3] ?? 0 },
		{ label: "CX",  count: stats?.levels?.cx ?? 0 },
	];
	const maxLv = Math.max(1, ...lvEntries.map((e) => e.count));
	const lvAreaW = 240;
	const lvColW = Math.floor(lvAreaW / lvEntries.length);
	const barMaxH = 52;
	const barBaseY = hy + 96;

	lvEntries.forEach((entry, i) => {
		const cx = rx + i * lvColW + lvColW / 2;
		const bh = Math.max(entry.count > 0 ? 4 : 0, Math.round((entry.count / maxLv) * barMaxH));

		// Track
		roundRect(ctx, cx - 12, barBaseY - barMaxH, 24, barMaxH, 5);
		ctx.fillStyle = style.barTrack;
		ctx.fill();

		// Fill
		if (bh > 0) {
			roundRect(ctx, cx - 12, barBaseY - bh, 24, bh, 5);
			ctx.fillStyle = entry.label === "CX" ? (style.isDark ? "#f472b6" : "#db2777") : primaryAccent;
			ctx.fill();
		}

		// Count above bar
		ctx.fillStyle = style.text;
		ctx.textAlign = "center";
		ctx.textBaseline = "bottom";
		ctx.font = `800 12px system-ui, -apple-system, sans-serif`;
		ctx.fillText(String(entry.count), cx, barBaseY - barMaxH - 5);

		// Label below bar
		ctx.fillStyle = style.textMuted;
		ctx.textBaseline = "top";
		ctx.font = `700 11px system-ui, -apple-system, sans-serif`;
		ctx.fillText(entry.label, cx, barBaseY + 7);
	});

	// Color bar & Trigger icons column
	const cxColX = rx + lvAreaW + 26;
	const cxColW = rw - lvAreaW - 26;

	// Segmented color bar
	const colorEntries = Object.entries(stats?.colors || {}).filter(([, c]) => c > 0);
	const colorSum = colorEntries.reduce((s, [, c]) => s + c, 0) || 1;
	ctx.fillStyle = style.textMuted;
	ctx.textAlign = "left";
	ctx.textBaseline = "top";
	ctx.font = `700 10px system-ui, -apple-system, sans-serif`;
	ctx.fillText("COLORS", cxColX, hy + 24);

	const cBarY = hy + 42;
	const cBarH = 12;
	ctx.save();
	roundRect(ctx, cxColX, cBarY, cxColW, cBarH, 6);
	ctx.clip();
	ctx.fillStyle = style.barTrack;
	ctx.fillRect(cxColX, cBarY, cxColW, cBarH);
	let bx = cxColX;
	colorEntries.forEach(([key, cnt], idx) => {
		const segW = idx === colorEntries.length - 1 ? cxColX + cxColW - bx : Math.round((cnt / colorSum) * cxColW);
		ctx.fillStyle = WS_COLORS[key]?.hex || "#64748b";
		ctx.fillRect(bx, cBarY, segW, cBarH);
		bx += segW;
	});
	ctx.restore();

	// Color numeric dots row
	let dotX = cxColX;
	const dotY = hy + 64;
	ctx.font = `700 11px system-ui, -apple-system, sans-serif`;
	for (const [key, cnt] of colorEntries) {
		ctx.fillStyle = WS_COLORS[key]?.hex || "#64748b";
		ctx.beginPath();
		ctx.arc(dotX + 5, dotY + 6, 4.5, 0, Math.PI * 2);
		ctx.fill();
		ctx.fillStyle = style.text;
		ctx.textAlign = "left";
		ctx.textBaseline = "middle";
		ctx.fillText(String(cnt), dotX + 13, dotY + 6.5);
		dotX += 13 + Math.ceil(ctx.measureText(String(cnt)).width) + 12;
	}

	// Triggers row
	ctx.fillStyle = style.textMuted;
	ctx.textAlign = "left";
	ctx.textBaseline = "top";
	ctx.font = `700 10px system-ui, -apple-system, sans-serif`;
	ctx.fillText("TRIGGERS", cxColX, hy + 88);

	let tx = cxColX;
	const ty = hy + 105;
	for (const trig of stats?.triggers || []) {
		const iconImg = assets.get(trig.icon);
		if (tx + 40 > cxColX + cxColW) break;
		if (iconImg) {
			ctx.drawImage(iconImg, tx, ty, 20, 20);
		} else {
			ctx.fillStyle = primaryAccent;
			ctx.beginPath();
			ctx.arc(tx + 10, ty + 10, 7, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.fillStyle = style.text;
		ctx.textAlign = "left";
		ctx.textBaseline = "middle";
		ctx.font = `800 12px system-ui, -apple-system, sans-serif`;
		const label = `${trig.count}`;
		ctx.fillText(label, tx + 24, ty + 10.5);
		tx += 24 + Math.ceil(ctx.measureText(label).width) + 12;
	}

	// 3. Main Card Grid
	let curY = hy + headerH + headerGap;
	mainSlots.forEach((item, idx) => {
		const col = idx % mainCols;
		const row = Math.floor(idx / mainCols);
		const x = PAD + col * (cardW + gap);
		const y = curY + row * (cardH + labelH + gap);
		const src = resolveCanvasImageUrl(item.card?.image_url);
		const img = assets.get(src);

		if (img) {
			drawCardImage(ctx, img, x, y, cardW, cardH, true, style);
		} else {
			drawPlaceholderCard(ctx, item, x, y, cardW, cardH, style);
		}

		if (layout === "compact" && item.count > 0) {
			const cHex = WS_COLORS[normalizeColor(item.card?.color)]?.hex;
			drawCountBadge(ctx, item.count, x, y, cardW, cardH, style, cHex);
		}

		if (showCardNo) {
			ctx.fillStyle = style.textMuted;
			ctx.textAlign = "center";
			ctx.textBaseline = "top";
			ctx.font = `600 10px ui-monospace, SFMono-Regular, monospace`;
			drawTruncatedText(ctx, item.cardno, x + cardW / 2, y + cardH + 4, cardW);
		}
	});

	curY += mainGridH;

	// 4. Dedicated Climax Showcase Strip
	if (cxSlots.length > 0) {
		curY += 26;
		const cxTotal = cxItems.reduce((sum, it) => sum + (it.count || 0), 0);
		ctx.fillStyle = style.textMuted;
		ctx.textAlign = "left";
		ctx.textBaseline = "middle";
		ctx.font = `900 12px system-ui, -apple-system, sans-serif`;
		const label = `CLIMAX  ·  ${cxTotal}`;
		ctx.fillText(label, PAD, curY + 10);
		const lw = ctx.measureText(label).width;
		ctx.strokeStyle = style.rule;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(PAD + lw + 14, curY + 10);
		ctx.lineTo(PAD + INNER_W, curY + 10);
		ctx.stroke();

		curY += cxHeaderH;

		// Center row if fewer cards than cxCols
		cxSlots.forEach((item, idx) => {
			const row = Math.floor(idx / cxCols);
			const col = idx % cxCols;
			const itemsInRow = Math.min(cxCols, cxSlots.length - row * cxCols);
			const rowW = itemsInRow * cxW + (itemsInRow - 1) * gap;
			const rowStartX = PAD + Math.floor((INNER_W - rowW) / 2);

			const x = rowStartX + col * (cxW + gap);
			const y = curY + row * (cxH + labelH + gap);
			const src = resolveCanvasImageUrl(item.card?.image_url);
			const img = assets.get(src);

			if (img) {
				drawCardImage(ctx, img, x, y, cxW, cxH, true, style);
			} else {
				drawPlaceholderCard(ctx, item, x, y, cxW, cxH, style);
			}

			if (layout === "compact" && item.count > 0) {
				const cHex = WS_COLORS[normalizeColor(item.card?.color)]?.hex;
				drawCountBadge(ctx, item.count, x, y, cxW, cxH, style, cHex);
			}

			if (showCardNo) {
				ctx.fillStyle = style.textMuted;
				ctx.textAlign = "center";
				ctx.textBaseline = "top";
				ctx.font = `600 10px ui-monospace, SFMono-Regular, monospace`;
				drawTruncatedText(ctx, item.cardno, x + cxW / 2, y + cxH + 4, cxW);
			}
		});

		curY += cxRows * (cxH + labelH) + (cxRows - 1) * gap;
	}

	// 5. Footer
	const footY = totalH - PAD - footerH + 14;
	ctx.strokeStyle = style.rule;
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(PAD, footY);
	ctx.lineTo(PAD + INNER_W, footY);
	ctx.stroke();

	const now = new Date();
	const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
	ctx.fillStyle = style.textMuted;
	ctx.font = `600 12px system-ui, -apple-system, sans-serif`;
	ctx.textAlign = "left";
	ctx.textBaseline = "middle";
	ctx.fillText(dateStr, PAD, footY + 20);

	ctx.textAlign = "right";
	ctx.font = `700 12px system-ui, -apple-system, sans-serif`;
	ctx.fillText("CardToolBox  ·  cardtoolbox.org", PAD + INNER_W, footY + 20);
}

export function canvasToBlob(canvas, format = "png") {
	const mime = format === "jpg" || format === "jpeg" ? "image/jpeg" : "image/png";
	const quality = mime === "image/jpeg" ? 0.92 : undefined;
	return new Promise((resolve, reject) => {
		canvas.toBlob(
			(blob) => {
				if (blob) resolve(blob);
				else reject(new Error("Canvas export failed"));
			},
			mime,
			quality
		);
	});
}

function sanitizeFilename(name) {
	return (
		String(name || "ws-deck")
			.trim()
			.replace(/[\\/:*?"<>|]+/g, "_")
			.replace(/\s+/g, "-")
			.slice(0, 64) || "ws-deck"
	);
}

export async function downloadDeckImage(canvas, filenameBase, format = "png") {
	const ext = format === "jpg" || format === "jpeg" ? "jpg" : "png";
	const blob = await canvasToBlob(canvas, ext);
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = `${sanitizeFilename(filenameBase)}.${ext}`;
	document.body.appendChild(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function canNativeShareFiles() {
	if (typeof navigator === "undefined" || !navigator.share || !navigator.canShare) {
		return false;
	}
	try {
		const dummy = new File([new Uint8Array([0])], "test.png", { type: "image/png" });
		return navigator.canShare({ files: [dummy] });
	} catch {
		return false;
	}
}

export async function shareDeckImage(canvas, filenameBase, title) {
	const blob = await canvasToBlob(canvas, "png");
	const file = new File([blob], `${sanitizeFilename(filenameBase)}.png`, { type: "image/png" });
	await navigator.share({ files: [file], title: title || filenameBase });
}
