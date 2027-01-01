import { apiRequest } from "../api.js";

const API_BASE = import.meta.env.VITE_BACKEND_URL || "https://api.cardtoolbox.org";
const FALLBACK_CONCURRENCY = 6;

async function fetchSingleCard(cardno, lang) {
	const url = `/api/cards/${lang}?cardno=${encodeURIComponent(cardno)}&pageSize=5`;
	const res = await apiRequest(url);
	const json = await res.json();
	const list = Array.isArray(json?.data) ? json.data : [];
	if (list.length === 0) return null;
	const upper = cardno.toUpperCase();
	return (
		list.find((c) => String(c.cardno || "").toUpperCase() === upper) ||
		list[0]
	);
}

async function fetchFallbackBatch(cardnos, lang) {
	const map = new Map();
	let cursor = 0;

	async function worker() {
		while (cursor < cardnos.length) {
			const idx = cursor++;
			const cn = cardnos[idx];
			try {
				const card = await fetchSingleCard(cn, lang);
				if (card) {
					map.set(String(card.cardno || cn).toUpperCase(), card);
				}
			} catch {
				// Leave missing in map so caller can report unfound cardnos
			}
		}
	}

	const workers = Array.from(
		{ length: Math.min(FALLBACK_CONCURRENCY, cardnos.length) },
		() => worker()
	);
	await Promise.all(workers);
	return map;
}

export async function fetchDeckCards(cardnos, lang = "jp") {
	const unique = Array.from(
		new Set((cardnos || []).map((c) => String(c || "").trim()).filter(Boolean))
	);
	if (unique.length === 0) return new Map();

	try {
		const res = await apiRequest(`/api/cards/${lang}/by-cardnos`, {
			method: "POST",
			body: JSON.stringify({ cardnos: unique }),
		});
		const json = await res.json();
		const map = new Map();
		for (const card of Array.isArray(json?.data) ? json.data : []) {
			if (card?.cardno) {
				map.set(String(card.cardno).toUpperCase(), card);
			}
		}
		return map;
	} catch {
		// Fallback when backend has not yet deployed POST /by-cardnos
		return fetchFallbackBatch(unique, lang);
	}
}

export function resolveCanvasImageUrl(imageUrl) {
	if (!imageUrl || typeof imageUrl !== "string") return "";
	if (imageUrl.startsWith("https://api.cardtoolbox.org/")) return imageUrl;
	if (typeof window !== "undefined" && imageUrl.startsWith(window.location.origin)) {
		return imageUrl;
	}
	if (import.meta.env.DEV) {
		return `/_dev/image-proxy?url=${encodeURIComponent(imageUrl)}`;
	}
	return `${API_BASE}/api/cards/image-proxy?url=${encodeURIComponent(imageUrl)}`;
}
