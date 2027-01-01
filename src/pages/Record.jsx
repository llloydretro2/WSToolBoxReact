import { useState, useMemo, useEffect, useRef, useCallback, useDeferredValue } from "react";
import { apiRequest } from "../utils/api.js";
import { useLocale } from "../contexts/LocaleContext";
import { useAuth } from "../contexts/AuthContext";
import { useOptions } from "../contexts/OptionsContext";
import { useTheme } from "../contexts/ThemeContext";
import { PageShell } from "../components/ui";
import {
	DRAFT_KEY, VIEW_KEY,
	emptyForm, clearAfterSubmit, writeJSON, presetRange, clearLegacyKeys, loadPersisted, draftToFormState,
} from "../utils/recordDraft.js";
import { buildCsv, downloadCsv, CSV_COLUMNS } from "../utils/recordCsv.js";
import { exportMatrixPng } from "../utils/recordMatrixPng.js";
import {
	computeSummary,
	computeSeriesWinRate,
	computeRecentForm,
	computeCurrentStreak,
	computeLongestWinStreak,
	computeTrendData,
	computeDeckData,
	computeTagData,
	computeGoesFirstStats,
	computeCardStats,
} from "../utils/recordStats.js";
import RecordCreateTab from "../components/record/RecordCreateTab.jsx";
import RecordFilterBar from "../components/record/RecordFilterBar.jsx";
import RecordHistoryTab from "../components/record/RecordHistoryTab.jsx";
import RecordAnalyticsTab from "../components/record/RecordAnalyticsTab.jsx";
import {
	TagsManageDialog,
	ExportDialog,
	EditRecordDialog,
	RenameDialog,
	DeleteRecordDialog,
	ResetDialog,
} from "../components/record/RecordDialogs.jsx";
import { EXPORT_MODULE_IDS, EXPORT_CARD_THEMES } from "../components/record/exportModules.js";

const mergeDeckName = (rows, deck, series) => {
	if (!deck) return rows;
	const i = rows.findIndex((r) => r.deck === deck && r.series === series);
	if (i === -1) return [{ deck, series: series || "", count: 1 }, ...rows];
	const next = [...rows];
	const [hit] = next.splice(i, 1);
	return [{ ...hit, count: hit.count + 1 }, ...next];
};

const REQUIRED_FIELDS = [
	["playerSeries", "record.form.mySeries"],
	["playerDeckName", "record.form.myDeckName"],
	["opponentSeries", "record.form.opponentSeries"],
	["opponentDeckName", "record.form.opponentDeckName"],
];

const suggestFor = (rows, series) => {
	const scoped = series ? rows.filter((r) => r.series === series) : rows;
	return scoped.map((r) => ({ value: r.deck, count: r.count }));
};

const toLocalYmd = (timestamp) => {
	if (!timestamp) return "";
	const d = new Date(timestamp);
	if (Number.isNaN(d.getTime())) return "";
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const rankUnique = (values) => {
	const counts = new Map();
	for (const v of values) {
		if (!v) continue;
		counts.set(v, (counts.get(v) || 0) + 1);
	}
	return [...counts.entries()]
		.sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]))
		.map(([val]) => val);
};

const Record = () => {
	const { t, locale } = useLocale();
	const { user } = useAuth();
	const { translationMap } = useOptions();
	const { isDark } = useTheme();

	const bootRef = useRef(null);
	if (bootRef.current === null) bootRef.current = loadPersisted();
	const boot = bootRef.current;

	const [rawRecords, setRawRecords] = useState([]);
	const [fetchError, setFetchError] = useState(false);
	const [deckNames, setDeckNames] = useState({ player: [], opponent: [] });
	const [loading, setLoading] = useState(true);
	const [tabValue, setTabValue] = useState(boot.tabValue);
	const [compact, setCompact] = useState(boot.compact);
	const [keepOpponent, setKeepOpponent] = useState(boot.keepOpponent);
	const hasFetchedRef = useRef(false);
	const [datePreset, setDatePreset] = useState(boot.preset);
	const [formState, setFormState] = useState(() => draftToFormState(boot.draft));
	const [resultError, setResultError] = useState(false);
	const [editDialog, setEditDialog] = useState({ open: false, record: null });
	const [editFormState, setEditFormState] = useState({});
	const [deleteDialog, setDeleteDialog] = useState({ open: false, record: null });
	const [resetDialogOpen, setResetDialogOpen] = useState(false);
	const [tagsModalOpen, setTagsModalOpen] = useState(false);
	const [exportDialog, setExportDialog] = useState(() => ({
		open: false,
		step: "select",
		selected: EXPORT_MODULE_IDS.map((m) => m.id),
		cardTheme: "dark",
	}));
	const cardRef = useRef(null);
	const [startDate, setStartDate] = useState(boot.range.start);
	const [endDate, setEndDate] = useState(boot.range.end);
	const [tags, setTags] = useState([]);
	const [renameDialog, setRenameDialog] = useState({ open: false, field: "playerDeckName", oldValue: "", newValue: "" });
	const [toast, setToast] = useState(null);
	const [seriesSort, setSeriesSort] = useState("total");
	const [trendPeriod, setTrendPeriod] = useState("month");
	const [deckFilter, setDeckFilter] = useState(null);
	const [tagFilter, setTagFilter] = useState(null);
	const [visibleCount, setVisibleCount] = useState(20);
	const [searchQuery, setSearchQuery] = useState("");

	const neoTranslations = translationMap?.neostandard;
	const formatSeries = useCallback(
		(raw) => {
			if (!raw) return "";
			if (locale === "zh" && neoTranslations?.[raw]) return neoTranslations[raw];
			return raw;
		},
		[locale, neoTranslations]
	);

	const playerDeckSuggestions = useMemo(
		() => suggestFor(deckNames.player, formState.playerSeries),
		[deckNames.player, formState.playerSeries]
	);
	const opponentDeckSuggestions = useMemo(
		() => suggestFor(deckNames.opponent, formState.opponentSeries),
		[deckNames.opponent, formState.opponentSeries]
	);
	const editPlayerDeckSuggestions = useMemo(
		() => suggestFor(deckNames.player, editFormState.playerSeries),
		[deckNames.player, editFormState.playerSeries]
	);
	const editOpponentDeckSuggestions = useMemo(
		() => suggestFor(deckNames.opponent, editFormState.opponentSeries),
		[deckNames.opponent, editFormState.opponentSeries]
	);
	const myRecentDecks = useMemo(() => {
		const seen = new Set();
		const list = [];
		for (const row of deckNames.player) {
			if (!row.series || !row.deck) continue;
			const key = `${row.series}\x00${row.deck}`;
			if (seen.has(key)) continue;
			seen.add(key);
			list.push({ series: row.series, deck: row.deck, count: row.count });
			if (list.length >= 5) break;
		}
		return list;
	}, [deckNames.player]);

	const renameSuggestionsByField = useMemo(() => ({
		playerDeckName: rankUnique(rawRecords.map((r) => r.playerDeckName)),
		opponentDeckName: rankUnique(rawRecords.map((r) => r.opponentDeckName)),
		playerSeries: rankUnique(rawRecords.map((r) => r.playerSeries)),
		opponentSeries: rankUnique(rawRecords.map((r) => r.opponentSeries)),
	}), [rawRecords]);

	const deckOptions = useMemo(() => {
		const map = new Map();
		for (const rec of rawRecords) {
			const rawSeries = rec.playerSeries || "";
			const rawDeck = rec.playerDeckName || "";
			const key = `${rawSeries}\x00${rawDeck}`;
			const cur = map.get(key);
			if (cur) cur.total++;
			else map.set(key, { rawSeries, rawDeck, total: 1 });
		}
		return [...map.values()].sort((a, b) => b.total - a.total);
	}, [rawRecords]);

	const fieldRefs = {
		playerDeckName: useRef(null),
		playerSeries: useRef(null),
		opponentDeckName: useRef(null),
		opponentSeries: useRef(null),
	};
	const editFieldRefs = {
		playerDeckName: useRef(null),
		playerSeries: useRef(null),
		opponentDeckName: useRef(null),
		opponentSeries: useRef(null),
	};

	const updateFormField = (field, value) => {
		if (field === "result" && value) setResultError(false);
		setFormState((prev) => ({ ...prev, [field]: value }));
	};

	const historyAbortRef = useRef(null);
	useEffect(() => () => historyAbortRef.current?.abort(), []);

	const getHistory = async ({ start = startDate, end = endDate } = {}) => {
		historyAbortRef.current?.abort();
		const controller = new AbortController();
		historyAbortRef.current = controller;
		setFetchError(false);
		try {
			const params = new URLSearchParams();
			if (start) params.set("startDate", new Date(start).toISOString());
			if (end) params.set("endDate", new Date(end).toISOString());
			const qs = params.toString();
			const res = await apiRequest(`/api/matches/history${qs ? `?${qs}` : ""}`, {
				signal: controller.signal,
			});
			const data = await res.json();
			setRawRecords(data);
			hasFetchedRef.current = true;
		} catch (err) {
			if (err?.name === "AbortError") return;
			console.error("Error fetching match records:", err);
			setFetchError(true);
		} finally {
			if (historyAbortRef.current === controller) {
				setLoading(false);
			}
		}
	};

	const fetchDeckNames = async () => {
		try {
			const res = await apiRequest("/api/matches/deck-names");
			setDeckNames(await res.json());
		} catch (err) {
			console.error("获取卡组名历史失败:", err);
		}
	};

	const fetchTags = async () => {
		try {
			const res = await apiRequest("/api/tags");
			setTags(await res.json());
		} catch (err) {
			console.error("获取标签失败:", err);
		}
	};

	useEffect(() => {
		if (boot.isLegacy) {
			writeJSON(DRAFT_KEY, draftRef.current);
			writeJSON(VIEW_KEY, {
				tabValue: boot.tabValue,
				datePreset: boot.preset,
				compact: boot.compact,
				startDate: boot.range.start ? boot.range.start.toISOString() : null,
				endDate: boot.range.end ? boot.range.end.toISOString() : null,
			});
			clearLegacyKeys();
		}

		if (boot.tabValue === 1 || boot.tabValue === 2) getHistory(boot.range);
	}, []); // eslint-disable-line react-hooks/exhaustive-deps

	useEffect(() => { fetchTags(); fetchDeckNames(); }, []); // mount-only

	const draftRef = useRef(formState);
	draftRef.current = formState;

	useEffect(() => {
		const id = setTimeout(() => writeJSON(DRAFT_KEY, formState), 400);
		return () => clearTimeout(id);
	}, [formState]);

	useEffect(() => {
		const flush = () => writeJSON(DRAFT_KEY, draftRef.current);
		const onVisibility = () => { if (document.visibilityState === "hidden") flush(); };
		window.addEventListener("pagehide", flush);
		document.addEventListener("visibilitychange", onVisibility);
		return () => {
			window.removeEventListener("pagehide", flush);
			document.removeEventListener("visibilitychange", onVisibility);
			flush();
		};
	}, []);

	useEffect(() => {
		writeJSON(VIEW_KEY, {
			tabValue,
			datePreset,
			compact,
			keepOpponent,
			startDate: startDate ? startDate.toISOString() : null,
			endDate: endDate ? endDate.toISOString() : null,
		});
	}, [tabValue, datePreset, startDate, endDate, compact, keepOpponent]);

	useEffect(() => {
		if (datePreset === "custom" && hasFetchedRef.current) {
			setVisibleCount(20);
			setLoading(true);
			getHistory({ start: startDate, end: endDate });
		}
	}, [startDate, endDate]); // eslint-disable-line react-hooks/exhaustive-deps

	const applyPreset = (preset) => {
		setDatePreset(preset);
		setVisibleCount(20);
		if (preset === "custom") return;
		const { start, end } = presetRange(preset);
		setStartDate(start);
		setEndDate(end);
		setLoading(true);
		getHistory({ start, end });
	};

	const toastTimerRef = useRef(null);
	const showToast = (message, type = "success", action = null) => {
		if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
		setToast({ message, type, action });
		toastTimerRef.current = setTimeout(() => setToast(null), action ? 6000 : 3000);
	};
	useEffect(() => () => clearTimeout(toastTimerRef.current), []);

	const switchTab = (nextTab) => {
		if ((nextTab === 1 || nextTab === 2) && !hasFetchedRef.current) {
			setLoading(true);
			getHistory({ start: startDate, end: endDate });
		}
		if (nextTab === 1 || nextTab === 2) fetchTags();
		setTabValue(nextTab);
	};

	const handleCreateSubmit = async (e) => {
		e.preventDefault();

		const missing = REQUIRED_FIELDS.find(
			([f]) => !String(formState[f] ?? "").trim()
		);
		if (missing) {
			const [field, labelKey] = missing;
			showToast(t("record.form.requiredMissing", { field: t(labelKey) }), "error");
			fieldRefs[field].current?.unlock();
			return;
		}
		if (!String(formState.result ?? "").trim()) {
			setResultError(true);
			showToast(t("record.form.requiredMissing", { field: t("record.form.resultLabel") }), "error");
			return;
		}
		setResultError(false);

		const userName = user?.username;
		if (!userName) {
			showToast(t("errors.authExpired"), "error");
			return;
		}
		const data = {
			userName,
			playerDeckName: formState.playerDeckName.trim(),
			opponentDeckName: formState.opponentDeckName.trim(),
			playerSeries: formState.playerSeries.trim(),
			opponentSeries: formState.opponentSeries.trim(),
			result: formState.result.trim(),
			goesFirst: formState.goesFirst,
			tags: formState.tags,
		};
		if (formState.notes.trim()) data.notes = formState.notes.trim();
		if (formState.matchDate) {
			data.timestamp = new Date(`${formState.matchDate}T12:00:00`).toISOString();
		}

		try {
			const res = await apiRequest(`/api/matches/create`, {
				method: "POST",
				body: JSON.stringify(data),
			});
			await res.json();
			setDeckNames((prev) => ({
				player: mergeDeckName(prev.player, data.playerDeckName, data.playerSeries),
				opponent: mergeDeckName(prev.opponent, data.opponentDeckName, data.opponentSeries),
			}));
			setFormState((prev) => clearAfterSubmit(prev, { keepOpponent }));
			hasFetchedRef.current = false;
			showToast(t("record.form.saved"), "success", {
				label: t("record.form.viewRecords"),
				onClick: () => switchTab(1),
			});
		} catch (err) {
			console.error("Failed to submit record:", err);
			showToast(t("errors.requestFailed"), "error");
		}
	};

	const handleCreateTag = async (name) => {
		const trimmed = name.trim();
		if (!trimmed) return false;
		try {
			const res = await apiRequest("/api/tags", {
				method: "POST",
				body: JSON.stringify({ name: trimmed }),
			});
			if (res.status === 409) { showToast(t("record.tags.existsError"), "error"); return false; }
			const data = await res.json();
			setTags((prev) => [...prev, data.name].sort());
			return true;
		} catch (err) {
			console.error("创建标签失败:", err);
			showToast(t("record.tags.createError"), "error");
			return false;
		}
	};

	const handleDeleteTag = async (name) => {
		try {
			await apiRequest(`/api/tags/${encodeURIComponent(name)}`, { method: "DELETE" });
			setTags((prev) => prev.filter((tg) => tg !== name));
			setRawRecords((prev) => prev.map((r) => ({ ...r, tags: (r.tags || []).filter((tg) => tg !== name) })));
			if (tagFilter === name) setTagFilter(null);
			showToast(t("record.tags.deleteSuccess"));
			return true;
		} catch (err) {
			console.error("删除标签失败:", err);
			showToast(t("record.tags.deleteError"), "error");
			return false;
		}
	};

	const handleRenameTag = async (oldName, newName) => {
		const trimmed = newName.trim();
		if (!trimmed || trimmed === oldName) return;
		try {
			await apiRequest("/api/tags/rename", {
				method: "PUT",
				body: JSON.stringify({ oldName, newName: trimmed }),
			});
			setTags((prev) => prev.map((tg) => tg === oldName ? trimmed : tg).sort());
			setRawRecords((prev) => prev.map((r) => ({ ...r, tags: (r.tags || []).map((tg) => tg === oldName ? trimmed : tg) })));
			if (tagFilter === oldName) setTagFilter(trimmed);
			showToast(t("record.tags.renameSuccess"));
		} catch (err) {
			if (err?.status === 409) showToast(t("record.tags.existsError"), "error");
			else showToast(t("record.tags.renameError"), "error");
		}
	};

	const handleBatchRename = async () => {
		const { field, oldValue, newValue } = renameDialog;
		if (!oldValue.trim() || !newValue.trim()) return;
		try {
			const res = await apiRequest("/api/matches/rename", {
				method: "PUT",
				body: JSON.stringify({ field, oldValue: oldValue.trim(), newValue: newValue.trim() }),
			});
			const data = await res.json();
			setRenameDialog({ open: false, field: "playerDeckName", oldValue: "", newValue: "" });
			setLoading(true);
			getHistory();
			showToast(t("record.rename.success", { count: data.modifiedCount }));
		} catch (err) {
			console.error("批量重命名失败:", err);
			showToast(t("record.rename.error"), "error");
		}
	};

	const openEdit = useCallback((record) => {
		const matchDate = toLocalYmd(record.timestamp);
		setEditFormState({
			playerDeckName: record.playerDeckName || "",
			opponentDeckName: record.opponentDeckName || "",
			playerSeries: record.playerSeries || "",
			opponentSeries: record.opponentSeries || "",
			result: record.result || "",
			notes: record.notes || "",
			goesFirst: record.goesFirst ?? null,
			tags: record.tags || [],
			matchDate,
			originalMatchDate: matchDate,
		});
		setEditDialog({ open: true, record });
	}, []);

	const openDelete = useCallback((record) => {
		setDeleteDialog({ open: true, record });
	}, []);

	const handleSaveEdit = async () => {
		if (!editDialog.record) return;

		const missing = REQUIRED_FIELDS.find(
			([f]) => !String(editFormState[f] ?? "").trim()
		);
		if (missing) {
			const [field, labelKey] = missing;
			showToast(t("record.form.requiredMissing", { field: t(labelKey) }), "error");
			editFieldRefs[field].current?.unlock();
			return;
		}
		if (!editFormState.result) {
			showToast(t("record.form.requiredMissing", { field: t("record.form.resultLabel") }), "error");
			return;
		}

		const payload = {
			playerDeckName: editFormState.playerDeckName,
			opponentDeckName: editFormState.opponentDeckName,
			playerSeries: editFormState.playerSeries,
			opponentSeries: editFormState.opponentSeries,
			result: editFormState.result,
			notes: editFormState.notes,
			goesFirst: editFormState.goesFirst,
			tags: editFormState.tags,
		};
		if (editFormState.matchDate && editFormState.matchDate !== editFormState.originalMatchDate) {
			payload.timestamp = new Date(`${editFormState.matchDate}T12:00:00`).toISOString();
		}

		try {
			const res = await apiRequest(`/api/matches/update/${editDialog.record._id}`, {
				method: "PUT",
				body: JSON.stringify(payload),
			});
			const updated = await res.json();
			setRawRecords((prev) =>
				prev
					.map((r) => r._id === updated._id ? updated : r)
					.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
			);
			setEditDialog({ open: false, record: null });
			showToast(t("record.edit.success"));
		} catch (err) {
			console.error("编辑记录失败:", err);
			showToast(t("record.edit.error"), "error");
		}
	};

	const deleteRecord = async () => {
		if (!deleteDialog.record) return;
		try {
			await apiRequest(`/api/matches/delete/${deleteDialog.record._id}`, {
				method: "DELETE",
			});
			setRawRecords((prev) => prev.filter((record) => record._id !== deleteDialog.record._id));
			setDeleteDialog({ open: false, record: null });
		} catch (err) {
			console.error("Failed to delete record:", err);
			showToast(t("errors.requestFailed"), "error");
		}
	};

	const resetForm = () => {
		setFormState(emptyForm());
		setResultError(false);
		setResetDialogOpen(false);
		writeJSON(DRAFT_KEY, emptyForm());
	};

	const resetMyInfo = () => {
		updateFormField("playerDeckName", "");
		updateFormField("playerSeries", "");
	};

	const resetOpponentInfo = () => {
		updateFormField("opponentDeckName", "");
		updateFormField("opponentSeries", "");
	};

	const handleSelectMyDeck = ({ series, deck }) => {
		setFormState((prev) => ({ ...prev, playerSeries: series, playerDeckName: deck }));
	};

	// ── Single-source-of-truth filtering & stats ─────────────────────────────
	const filteredRecords = useMemo(() => {
		let result = rawRecords;
		if (deckFilter) {
			result = result.filter(
				(rec) =>
					(rec.playerSeries || "") === deckFilter.series &&
					(rec.playerDeckName || "") === deckFilter.deck
			);
		}
		if (tagFilter) {
			result = result.filter((rec) => (rec.tags || []).includes(tagFilter));
		}
		return result;
	}, [rawRecords, deckFilter, tagFilter]);

	const deferredQuery = useDeferredValue(searchQuery);

	const searchedRecords = useMemo(() => {
		const q = deferredQuery.trim().toLowerCase();
		if (!q) return filteredRecords;
		return filteredRecords.filter((rec) =>
			[
				rec.playerDeckName,
				rec.opponentDeckName,
				rec.playerSeries,
				rec.opponentSeries,
				neoTranslations?.[rec.playerSeries],
				neoTranslations?.[rec.opponentSeries],
				rec.notes,
				...(rec.tags || []),
			].some((v) => v?.toLowerCase().includes(q))
		);
	}, [filteredRecords, deferredQuery, neoTranslations]);

	useEffect(() => { setVisibleCount(20); }, [tagFilter, deckFilter, searchQuery]);

	const summary = useMemo(() => computeSummary(searchedRecords), [searchedRecords]);
	const unknownSeriesLabel = t("record.display.unknownSeries");
	const unknownDeckLabel = t("record.display.unknownDeck");

	const mySeriesWinRate = useMemo(
		() => computeSeriesWinRate(searchedRecords, "playerSeries", unknownSeriesLabel),
		[searchedRecords, unknownSeriesLabel]
	);
	const opponentSeriesWinRate = useMemo(
		() => computeSeriesWinRate(searchedRecords, "opponentSeries", unknownSeriesLabel),
		[searchedRecords, unknownSeriesLabel]
	);
	const recentForm = useMemo(() => computeRecentForm(searchedRecords), [searchedRecords]);
	const currentStreak = useMemo(() => computeCurrentStreak(searchedRecords), [searchedRecords]);
	const longestWinStreak = useMemo(() => computeLongestWinStreak(searchedRecords), [searchedRecords]);
	const trendData = useMemo(
		() => computeTrendData(searchedRecords, trendPeriod),
		[searchedRecords, trendPeriod]
	);
	const deckData = useMemo(
		() => computeDeckData(searchedRecords, unknownSeriesLabel, unknownDeckLabel),
		[searchedRecords, unknownSeriesLabel, unknownDeckLabel]
	);
	const tagData = useMemo(() => computeTagData(searchedRecords), [searchedRecords]);
	const goesFirstStats = useMemo(() => computeGoesFirstStats(searchedRecords), [searchedRecords]);

	const cardStats = useMemo(
		() =>
			computeCardStats({
				records: searchedRecords,
				summary,
				currentStreak,
				longestWinStreak,
				opponentSeriesWinRate,
				deckData,
				tagData,
				trendData,
			}),
		[searchedRecords, summary, currentStreak, longestWinStreak, opponentSeriesWinRate, deckData, tagData, trendData]
	);

	const getDateLabel = () =>
		datePreset === "all" ? t("record.filter.all")
			: datePreset === "7d" ? t("record.filter.last7")
				: datePreset === "30d" ? t("record.filter.last30")
					: startDate && endDate
						? `${startDate.toLocaleDateString()} – ${endDate.toLocaleDateString()}`
						: t("record.filter.custom");

	const activeFilters = useMemo(() => {
		const list = [];
		if (datePreset !== "all") {
			list.push({
				key: "date",
				label: t("record.filter.dateLabel"),
				value: getDateLabel(),
				onClear: () => applyPreset("all"),
			});
		}
		if (tagFilter) {
			list.push({
				key: "tag",
				label: t("record.form.tagsLabel"),
				value: tagFilter,
				onClear: () => setTagFilter(null),
			});
		}
		if (deckFilter) {
			list.push({
				key: "deck",
				label: t("record.stats.deckFilterLabel"),
				value: `${formatSeries(deckFilter.series || "") || unknownSeriesLabel} / ${deckFilter.deck || unknownDeckLabel}`,
				onClear: () => setDeckFilter(null),
			});
		}
		if (searchQuery.trim()) {
			list.push({
				key: "search",
				label: t("record.filter.searchLabel"),
				value: searchQuery.trim(),
				onClear: () => setSearchQuery(""),
			});
		}
		return list;
	}, [datePreset, tagFilter, deckFilter, searchQuery, startDate, endDate, formatSeries, unknownSeriesLabel, unknownDeckLabel, t]); // eslint-disable-line react-hooks/exhaustive-deps

	const clearAllFilters = () => {
		setTagFilter(null);
		setDeckFilter(null);
		setSearchQuery("");
		if (datePreset !== "all") applyPreset("all");
	};

	const handleToggleDeckFilter = (item) => {
		const rawSeries = item.series === unknownSeriesLabel ? "" : item.series;
		const rawDeck = item.deck === unknownDeckLabel ? "" : item.deck;
		setDeckFilter((prev) =>
			prev && prev.series === rawSeries && prev.deck === rawDeck
				? null
				: { series: rawSeries, deck: rawDeck }
		);
	};

	const handleToggleTagFilter = (tagName) => {
		setTagFilter((prev) => (prev === tagName ? null : tagName));
	};

	const handleExportCsv = () => {
		const header = Object.fromEntries(
			CSV_COLUMNS.map((c) => [c.key, t(`record.export.csvHeaders.${c.key}`)])
		);
		const stamp = new Date().toISOString().slice(0, 10);
		downloadCsv(buildCsv(searchedRecords, t, header), `records-${user?.username || "export"}-${stamp}.csv`);
	};

	const handleExportCard = async () => {
		await new Promise((r) => setTimeout(r, 120));
		if (!cardRef.current) return;
		try {
			const { toPng } = await import("html-to-image");
			const pal = EXPORT_CARD_THEMES[exportDialog.cardTheme] || EXPORT_CARD_THEMES.dark;
			const dataUrl = await toPng(cardRef.current, {
				pixelRatio: 2,
				backgroundColor: pal.bg,
				width: cardRef.current.offsetWidth,
				height: cardRef.current.offsetHeight,
			});
			const link = document.createElement("a");
			link.download = `stats-${user?.username || "card"}.png`;
			link.href = dataUrl;
			link.click();
		} catch (err) {
			console.error("导出失败:", err);
			showToast(t("errors.requestFailed"), "error");
		}
	};

	const handleExportMatrix = (matrix, formatRow, formatCol) => {
		exportMatrixPng(matrix, t("record.stats.matchupTitle"), {
			theme: isDark ? "dark" : "light",
			formatRow,
			formatCol,
		});
	};

	const handleOpenExport = () => {
		setExportDialog((d) => ({
			...d,
			open: true,
			step: "select",
			cardTheme: isDark ? "dark" : "light",
		}));
	};

	return (
		<PageShell size="lg">
			{/* ── Toast ───────────────────────────────── */}
			{toast && (
				<div
					className={`fixed top-5 left-1/2 -translate-x-1/2 z-[var(--z-toast)] px-4 py-2.5 rounded-xl shadow-lg text-sm font-bold transition-all flex items-center gap-3 ${
						toast.type === "error" ? "bg-[var(--danger)] text-white" : "bg-[var(--accent)] text-[var(--accent-fg)]"
					}`}>
					<span>{toast.message}</span>
					{toast.action && (
						<button
							type="button"
							onClick={() => { toast.action.onClick(); setToast(null); }}
							className="shrink-0 underline underline-offset-2 hover:opacity-80 transition-opacity">
							{toast.action.label}
						</button>
					)}
				</div>
			)}

			<div className="mb-6">
				<h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text)] leading-none">
					{t("record.title")}
				</h1>
			</div>

			{/* ── 3-Tab Navigation ────────────────────── */}
			<div className="flex bg-[var(--surface-tint)] border border-[var(--border)] rounded-xl p-1 mb-6">
				{[
					{ index: 0, label: t("record.tabs.create") },
					{ index: 1, label: t("record.tabs.query") },
					{ index: 2, label: t("record.tabs.analytics") },
				].map(({ index, label }) => (
					<button
						key={index}
						type="button"
						onClick={() => switchTab(index)}
						className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${
							tabValue === index
								? "bg-[var(--surface-solid)] text-[var(--accent)] shadow-sm"
								: "text-[var(--text-secondary)] hover:text-[var(--text)]"
						}`}>
						{label}
					</button>
				))}
			</div>

			{tabValue === 0 && (
				<RecordCreateTab
					formState={formState}
					onFieldChange={updateFormField}
					onSubmit={handleCreateSubmit}
					onResetMyInfo={resetMyInfo}
					onResetOpponentInfo={resetOpponentInfo}
					onOpenResetDialog={() => setResetDialogOpen(true)}
					fieldRefs={fieldRefs}
					playerDeckSuggestions={playerDeckSuggestions}
					opponentDeckSuggestions={opponentDeckSuggestions}
					myRecentDecks={myRecentDecks}
					onSelectMyDeck={handleSelectMyDeck}
					formatSeries={formatSeries}
					keepOpponent={keepOpponent}
					onToggleKeepOpponent={() => setKeepOpponent((v) => !v)}
					tags={tags}
					onCreateTag={handleCreateTag}
					resultError={resultError}
					t={t}
				/>
			)}

			{(tabValue === 1 || tabValue === 2) && (
				<RecordFilterBar
					datePreset={datePreset}
					onApplyPreset={applyPreset}
					startDate={startDate}
					endDate={endDate}
					onStartDateChange={setStartDate}
					onEndDateChange={setEndDate}
					deckFilter={deckFilter}
					onDeckFilterChange={setDeckFilter}
					deckOptions={deckOptions}
					formatSeries={formatSeries}
					searchQuery={searchQuery}
					onSearchChange={setSearchQuery}
					tags={tags}
					tagFilter={tagFilter}
					onTagFilterChange={setTagFilter}
					activeFilters={activeFilters}
					onClearAllFilters={clearAllFilters}
					matchCount={summary.total}
					searchedRecordsCount={searchedRecords.length}
					onRefresh={() => { setLoading(true); getHistory({ start: startDate, end: endDate }); }}
					onOpenTagsModal={() => setTagsModalOpen(true)}
					onOpenRename={() => setRenameDialog((d) => ({ ...d, open: true }))}
					onOpenExport={handleOpenExport}
					onExportCsv={handleExportCsv}
					t={t}
				/>
			)}

			{tabValue === 1 && (
				<RecordHistoryTab
					loading={loading}
					fetchError={fetchError}
					recordsCount={rawRecords.length}
					searchedRecords={searchedRecords}
					visibleCount={visibleCount}
					onLoadMore={() => setVisibleCount((v) => v + 20)}
					compact={compact}
					onSetCompact={setCompact}
					deferredQuery={deferredQuery}
					formatSeries={formatSeries}
					summary={summary}
					onRefresh={() => { setLoading(true); getHistory({ start: startDate, end: endDate }); }}
					onClearSearchFilters={() => { setDeckFilter(null); setTagFilter(null); setSearchQuery(""); }}
					onSwitchToAnalytics={() => switchTab(2)}
					onEditRecord={openEdit}
					onDeleteRecord={openDelete}
					t={t}
				/>
			)}

			{tabValue === 2 && (
				<RecordAnalyticsTab
					loading={loading}
					fetchError={fetchError}
					recordsCount={rawRecords.length}
					searchedRecords={searchedRecords}
					summary={summary}
					recentForm={recentForm}
					currentStreak={currentStreak}
					longestWinStreak={longestWinStreak}
					trendData={trendData}
					trendPeriod={trendPeriod}
					onChangeTrendPeriod={setTrendPeriod}
					goesFirstStats={goesFirstStats}
					mySeriesWinRate={mySeriesWinRate}
					opponentSeriesWinRate={opponentSeriesWinRate}
					deckData={deckData}
					tagData={tagData}
					seriesSort={seriesSort}
					onChangeSeriesSort={setSeriesSort}
					deckFilter={deckFilter}
					onToggleDeckFilter={handleToggleDeckFilter}
					tagFilter={tagFilter}
					onToggleTagFilter={handleToggleTagFilter}
					formatSeries={formatSeries}
					unknownSeriesLabel={unknownSeriesLabel}
					unknownDeckLabel={unknownDeckLabel}
					onExportMatrix={handleExportMatrix}
					onOpenExport={handleOpenExport}
					onRefresh={() => { setLoading(true); getHistory({ start: startDate, end: endDate }); }}
					onClearSearchFilters={() => { setDeckFilter(null); setTagFilter(null); setSearchQuery(""); }}
					t={t}
				/>
			)}

			{tagsModalOpen && (
				<TagsManageDialog
					tags={tags}
					onCreateTag={handleCreateTag}
					onRenameTag={handleRenameTag}
					onDeleteTag={handleDeleteTag}
					onClose={() => setTagsModalOpen(false)}
					t={t}
				/>
			)}

			{exportDialog.open && (
				<ExportDialog
					step={exportDialog.step}
					selected={exportDialog.selected}
					cardTheme={exportDialog.cardTheme}
					onChangeCardTheme={(cardTheme) => setExportDialog((d) => ({ ...d, cardTheme }))}
					onChangeSelected={(selected) => setExportDialog((d) => ({ ...d, selected }))}
					onStepChange={(step) => setExportDialog((d) => ({ ...d, step }))}
					onClose={() => setExportDialog((d) => ({ ...d, open: false, step: "select" }))}
					onExportCard={handleExportCard}
					cardRef={cardRef}
					cardStats={cardStats}
					username={user?.username}
					dateLabel={getDateLabel()}
					formatSeries={formatSeries}
					t={t}
				/>
			)}

			{editDialog.open && (
				<EditRecordDialog
					formState={editFormState}
					onChangeFormState={setEditFormState}
					fieldRefs={editFieldRefs}
					playerDeckSuggestions={editPlayerDeckSuggestions}
					opponentDeckSuggestions={editOpponentDeckSuggestions}
					tags={tags}
					onCreateTag={handleCreateTag}
					onClose={() => setEditDialog({ open: false, record: null })}
					onSave={handleSaveEdit}
					t={t}
				/>
			)}

			{renameDialog.open && (
				<RenameDialog
					dialogState={renameDialog}
					suggestionsByField={renameSuggestionsByField}
					onChangeDialogState={(patch) => setRenameDialog((d) => ({ ...d, ...patch }))}
					onClose={() => setRenameDialog((d) => ({ ...d, open: false }))}
					onConfirm={handleBatchRename}
					t={t}
				/>
			)}

			{deleteDialog.open && (
				<DeleteRecordDialog
					record={deleteDialog.record}
					onClose={() => setDeleteDialog({ open: false, record: null })}
					onConfirm={deleteRecord}
					t={t}
				/>
			)}

			{resetDialogOpen && (
				<ResetDialog
					onClose={() => setResetDialogOpen(false)}
					onConfirm={resetForm}
					t={t}
				/>
			)}
		</PageShell>
	);
};

export default Record;
