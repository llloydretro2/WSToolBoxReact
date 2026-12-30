import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { apiRequest } from "../utils/api.js";
import { PAGE_SIZE, EMPTY_DRAFT, extractBaseCardNo } from "../components/cards/constants.js";

export function useCardSearch({ endpoint, optionsSource, neostandardMap, soulParam }) {
	// ── Derived filter option arrays ──────────────────────────────────────────
	const validLevels = useMemo(
		() => (optionsSource.level ?? []).filter((v) => v !== "-").map(Number).sort((a, b) => a - b),
		[optionsSource.level]
	);
	const validCosts = useMemo(
		() => (optionsSource.cost ?? []).filter((v) => v !== "-").map(Number).sort((a, b) => a - b),
		[optionsSource.cost]
	);
	const validPowers = useMemo(
		() => (optionsSource.power ?? []).filter((v) => v !== "-").map(Number).sort((a, b) => a - b),
		[optionsSource.power]
	);
	const triggerOptions = useMemo(
		() => (optionsSource.trigger ?? []).slice().sort(),
		[optionsSource.trigger]
	);
	const rarityOptions = useMemo(
		() => (optionsSource.rarity ?? []).filter((v) => v !== "-").slice().sort(),
		[optionsSource.rarity]
	);
	const productOptions = useMemo(
		() => (optionsSource.product_name ?? []).slice().sort(),
		[optionsSource.product_name]
	);
	const seriesOptions = useMemo(
		() => (optionsSource.series_number ?? []).slice().sort(),
		[optionsSource.series_number]
	);

	const maxLevel = validLevels.length > 0 ? validLevels[validLevels.length - 1] : 3;
	const maxCost = validCosts.length > 0 ? validCosts[validCosts.length - 1] : 4;

	// ── Draft filters ─────────────────────────────────────────────────────────
	const [draft, setDraft] = useState(EMPTY_DRAFT);
	const [draftNeostandard, setDraftNeostandard] = useState("");
	const [draftSoul, setDraftSoul] = useState(false);
	const [levelRange, setLevelRange] = useState([0, 3]);
	const [costRange, setCostRange] = useState([0, 4]);
	const [powerRange, setPowerRange] = useState(null);

	// ── Submitted snapshot (for pagination re-fetch) ──────────────────────────
	const lastSearchRef = useRef(null);

	// ── Results & UI state ────────────────────────────────────────────────────
	const [hasSearched, setHasSearched] = useState(false);
	const [cards, setCards] = useState([]);
	const [total, setTotal] = useState(0);
	const [page, setPage] = useState(1);
	const [loading, setLoading] = useState(false);
	const [fetchError, setFetchError] = useState(false);
	const [selectedCard, setSelectedCard] = useState(null);
	const [filtersOpen, setFiltersOpen] = useState(true);
	const [variantIdx, setVariantIdx] = useState({});

	// Initialise ranges once options load
	useEffect(() => {
		if (validPowers.length > 0 && powerRange === null) {
			setPowerRange([validPowers[0], validPowers[validPowers.length - 1]]);
		}
	}, [validPowers, powerRange]);

	useEffect(() => {
		if (maxLevel > 3) setLevelRange((prev) => [prev[0], maxLevel]);
	}, [maxLevel]);

	useEffect(() => {
		if (maxCost > 4) setCostRange((prev) => [prev[0], maxCost]);
	}, [maxCost]);

	// ── Core fetch (AbortController race protection) ──────────────────────────
	const fetchAbortRef = useRef(null);
	useEffect(() => () => fetchAbortRef.current?.abort(), []);

	const fetchCards = useCallback(
		async (searchParams, pg) => {
			fetchAbortRef.current?.abort();
			const controller = new AbortController();
			fetchAbortRef.current = controller;
			setLoading(true);
			setFetchError(false);
			try {
				searchParams.set("page", pg);
				searchParams.set("pageSize", PAGE_SIZE);
				const res = await apiRequest(`${endpoint}?${searchParams.toString()}`, {
					signal: controller.signal,
				});
				const data = await res.json();
				setCards(data.data ?? []);
				setTotal(data.total ?? 0);
			} catch (err) {
				if (err?.name === "AbortError") return;
				console.error("Card fetch failed:", err);
				setCards([]);
				setFetchError(true);
			} finally {
				if (fetchAbortRef.current === controller) {
					setLoading(false);
				}
			}
		},
		[endpoint]
	);

	// ── Build URLSearchParams ─────────────────────────────────────────────────
	const buildParams = useCallback(
		(d, neo, soul, lr, cr, pr) => {
			const params = new URLSearchParams();
			Object.entries(d).forEach(([k, v]) => {
				if (v !== "") params.set(k, v);
			});
			if (neo) {
				const codes = neostandardMap[neo];
				if (codes?.length) params.set("series_number", codes.join(","));
			}
			if (soul) params.set(soulParam, "1");

			const [lMin, lMax] = lr;
			if (lMin > 0) params.set("level_min", lMin);
			if (lMax < maxLevel) params.set("level_max", lMax);

			const [cMin, cMax] = cr;
			if (cMin > 0) params.set("cost_min", cMin);
			if (cMax < maxCost) params.set("cost_max", cMax);

			if (pr && validPowers.length > 0) {
				const [pMin, pMax] = pr;
				if (pMin > validPowers[0]) params.set("power_min", pMin);
				if (pMax < validPowers[validPowers.length - 1]) params.set("power_max", pMax);
			}
			return params;
		},
		[neostandardMap, soulParam, maxLevel, maxCost, validPowers]
	);

	// ── Search / Reset / Pagination ───────────────────────────────────────────
	const handleSearch = useCallback(() => {
		const pr = powerRange ?? (validPowers.length > 0 ? [validPowers[0], validPowers[validPowers.length - 1]] : null);
		lastSearchRef.current = { d: draft, neo: draftNeostandard, soul: draftSoul, lr: levelRange, cr: costRange, pr };
		const params = buildParams(draft, draftNeostandard, draftSoul, levelRange, costRange, pr);
		setPage(1);
		setHasSearched(true);
		setFiltersOpen(false);
		window.scrollTo({ top: 0, behavior: "smooth" });
		fetchCards(new URLSearchParams(params), 1);
	}, [draft, draftNeostandard, draftSoul, levelRange, costRange, powerRange, validPowers, buildParams, fetchCards]);

	const handleReset = useCallback(() => {
		const fullPr = validPowers.length > 0 ? [validPowers[0], validPowers[validPowers.length - 1]] : null;
		setDraft(EMPTY_DRAFT);
		setDraftNeostandard("");
		setDraftSoul(false);
		setLevelRange([0, maxLevel]);
		setCostRange([0, maxCost]);
		setPowerRange(fullPr);
		lastSearchRef.current = null;
		setHasSearched(false);
		setCards([]);
		setTotal(0);
		setPage(1);
		setFiltersOpen(true);
	}, [validPowers, maxLevel, maxCost]);

	const handlePageChange = useCallback(
		(pg) => {
			if (!lastSearchRef.current) return;
			const { d, neo, soul, lr, cr, pr } = lastSearchRef.current;
			const params = buildParams(d, neo, soul, lr, cr, pr);
			setPage(pg);
			fetchCards(new URLSearchParams(params), pg);
			window.scrollTo({ top: 0, behavior: "smooth" });
		},
		[buildParams, fetchCards]
	);

	const handleRelatedCardClick = useCallback(
		async (rc) => {
			try {
				const params = new URLSearchParams({ cardno: rc.cardno, pageSize: 1 });
				const res = await apiRequest(`${endpoint}?${params}`);
				const data = await res.json();
				setSelectedCard(data.data?.[0] ?? rc);
			} catch {
				setSelectedCard(rc);
			}
		},
		[endpoint]
	);

	// ── Variant grouping ──────────────────────────────────────────────────────
	const cardGroups = useMemo(() => {
		const map = new Map();
		const order = [];
		cards.forEach((c) => {
			const base = extractBaseCardNo(c.cardno) ?? c.cardno;
			if (!map.has(base)) {
				map.set(base, { key: base, variants: [] });
				order.push(base);
			}
			map.get(base).variants.push(c);
		});
		return order.map((k) => {
			const group = map.get(k);
			group.variants.sort((a, b) => {
				const aBase = a.cardno?.trim() === k;
				const bBase = b.cardno?.trim() === k;
				return aBase === bBase ? 0 : aBase ? -1 : 1;
			});
			return group;
		});
	}, [cards]);

	useEffect(() => {
		setVariantIdx({});
	}, [cards]);

	const selectVariant = useCallback((key, i) => {
		setVariantIdx((prev) => ({ ...prev, [key]: i }));
	}, []);

	const totalPages = Math.ceil(total / PAGE_SIZE);
	const activeCount =
		Object.values(draft).filter((v) => v !== "").length +
		(draftNeostandard ? 1 : 0) +
		(draftSoul ? 1 : 0) +
		(levelRange[0] > 0 || levelRange[1] < maxLevel ? 1 : 0) +
		(costRange[0] > 0 || costRange[1] < maxCost ? 1 : 0) +
		(powerRange &&
		validPowers.length > 0 &&
		(powerRange[0] > validPowers[0] || powerRange[1] < validPowers[validPowers.length - 1])
			? 1
			: 0);

	return {
		validLevels,
		validCosts,
		validPowers,
		triggerOptions,
		rarityOptions,
		productOptions,
		seriesOptions,
		maxLevel,
		maxCost,
		draft,
		setDraft,
		draftNeostandard,
		setDraftNeostandard,
		draftSoul,
		setDraftSoul,
		levelRange,
		setLevelRange,
		costRange,
		setCostRange,
		powerRange,
		setPowerRange,
		hasSearched,
		cards,
		total,
		page,
		totalPages,
		loading,
		fetchError,
		selectedCard,
		setSelectedCard,
		filtersOpen,
		setFiltersOpen,
		variantIdx,
		cardGroups,
		activeCount,
		handleSearch,
		handleReset,
		handlePageChange,
		handleRelatedCardClick,
		selectVariant,
	};
}
