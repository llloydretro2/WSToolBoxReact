// WS Deck Code Parser (pure JS, no DOM dependency)

export const SAMPLE_DECK_CODE = [
	"PRS/S138-040",
	"PRS/S138-040",
	"PRS/S138-040",
	"PRS/S138-041",
	"PRS/S138-041",
	"PRS/S138-034",
	"PRS/S138-034",
	"PRS/S138-034",
	"PRS/S138-034",
	"PRS/S138-036",
	"PRS/S138-039",
	"PRS/S138-043",
	"PRS/S138-043",
	"PRS/S138-035",
	"PRS/S138-035",
	"PRS/S138-035",
	"PRS/S138-109",
	"PRS/S138-049",
	"PRS/S138-049",
	"PRS/S138-037",
	"PRS/S138-037",
	"PRS/S138-037",
	"PRS/S138-037",
	"PRS/S138-031",
	"PRS/S138-031",
	"PRS/S138-031",
	"PRS/S138-031",
	"PRS/S138-053",
	"PRS/S138-053",
	"PRS/S138-053",
	"PRS/S138-053",
	"PRS/S138-038",
	"PRS/S138-038",
	"PRS/S138-045",
	"PRS/S138-045",
	"PRS/S138-045",
	"PRS/S138-045",
	"PRS/S138-033",
	"PRS/S138-033",
	"PRS/S138-033",
	"PRS/S138-033",
	"PRS/S138-054",
	"PRS/S138-056",
	"PRS/S138-056",
	"PRS/S138-056",
	"PRS/S138-056",
	"PRS/S138-057",
	"PRS/S138-057",
	"PRS/S138-057",
	"PRS/S138-057",
].join("\n");

const CARDNO_RE = /^[A-Za-z0-9_]+\/[A-Za-z0-9]+-[A-Za-z0-9+]+$/;
const PREFIX_COUNT_RE = /^(\d{1,2})\s*[x×*]?\s+([A-Za-z0-9_]+\/[A-Za-z0-9]+-[A-Za-z0-9+]+)\b/i;
const SUFFIX_COUNT_RE = /^([A-Za-z0-9_]+\/[A-Za-z0-9]+-[A-Za-z0-9+]+)\s+(?:[x×*]\s*(\d{1,2})|(\d{1,2})\s*[x×*]?)(?:\s|$)/i;
const SUFFIX_ATTACHED_RE = /^([A-Za-z0-9_]+\/[A-Za-z0-9]+-[A-Za-z0-9+]+)\s*[x×*](\d{1,2})(?:\s|$)/i;
const TAB_LINE_RE = /^([A-Za-z0-9_]+\/[A-Za-z0-9]+-[A-Za-z0-9+]+)\t+(\d{1,2})\b/i;

function clampCount(raw) {
	const n = parseInt(raw, 10);
	if (!Number.isFinite(n) || n < 1) return 1;
	return Math.min(50, n);
}

function parseSingleLine(line) {
	// Tab-separated: PRS/S138-040\t4\t...
	let m = line.match(TAB_LINE_RE);
	if (m) return { cardno: m[1].toUpperCase(), count: clampCount(m[2]) };

	// Exact bare card number: PRS/S138-040
	if (CARDNO_RE.test(line)) {
		return { cardno: line.toUpperCase(), count: 1 };
	}

	// Prefix count: "4x PRS/S138-040", "4× PRS/S138-040", "4 PRS/S138-040"
	m = line.match(PREFIX_COUNT_RE);
	if (m) return { cardno: m[2].toUpperCase(), count: clampCount(m[1]) };

	// Attached suffix: "PRS/S138-040x4", "PRS/S138-040×4"
	m = line.match(SUFFIX_ATTACHED_RE);
	if (m) return { cardno: m[1].toUpperCase(), count: clampCount(m[2]) };

	// Spaced suffix: "PRS/S138-040 x4", "PRS/S138-040 4"
	m = line.match(SUFFIX_COUNT_RE);
	if (m) return { cardno: m[1].toUpperCase(), count: clampCount(m[2] || m[3]) };

	// Trailing cardno before name/comment (first whitespace token is cardno)
	const firstToken = line.split(/[\s,]+/)[0];
	if (CARDNO_RE.test(firstToken)) {
		return { cardno: firstToken.toUpperCase(), count: 1 };
	}

	return null;
}

export function detectDeckLang(entries) {
	if (!Array.isArray(entries) || entries.length === 0) return "jp";
	let enVotes = 0;
	let cnVotes = 0;
	for (const entry of entries) {
		const cn = entry.cardno || "";
		if (/-(T|P)?E\d/i.test(cn)) enVotes += entry.count || 1;
		else if (/\/(WZ|SZ)\d/i.test(cn)) cnVotes += entry.count || 1;
	}
	const total = entries.reduce((sum, e) => sum + (e.count || 1), 0) || 1;
	if (enVotes > total / 2) return "en";
	if (cnVotes > total / 2) return "cn";
	return "jp";
}

export function parseDeckCode(rawText) {
	const map = new Map();
	const invalidLines = [];
	const lines = String(rawText || "").split(/\r?\n/);

	let nextIndex = 0;
	for (const raw of lines) {
		const line = raw.trim();
		if (!line || line.startsWith("#") || line.startsWith("//")) continue;

		const parsed = parseSingleLine(line);
		if (!parsed) {
			invalidLines.push(line);
			continue;
		}
		if (map.has(parsed.cardno)) {
			const existing = map.get(parsed.cardno);
			existing.count = Math.min(50, existing.count + parsed.count);
		} else {
			map.set(parsed.cardno, {
				cardno: parsed.cardno,
				count: parsed.count,
				firstIndex: nextIndex++,
			});
		}
	}

	const entries = Array.from(map.values());
	const totalCount = entries.reduce((sum, e) => sum + e.count, 0);
	return {
		entries,
		totalCount,
		uniqueCount: entries.length,
		detectedLang: detectDeckLang(entries),
		invalidLines,
	};
}
