import { useState, useMemo, useEffect, useRef, useCallback, useDeferredValue } from "react";
import { apiRequest } from "../utils/api.js";
import { useLocale } from "../contexts/LocaleContext";
import { useAuth } from "../contexts/AuthContext";
import {
	DRAFT_KEY, VIEW_KEY, CLEAR_ON_SUBMIT, EMPTY_FORM,
	emptyForm, writeJSON, presetRange, clearLegacyKeys, loadPersisted, draftToFormState,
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
	computeMatchupMatrix,
	computeDeckData,
	computeTagData,
	computeGoesFirstStats,
	computeCardStats,
} from "../utils/recordStats.js";
import AnalysisDialog from "../components/record/AnalysisDialog.jsx";
import RecordCreateTab from "../components/record/RecordCreateTab.jsx";
import RecordQueryTab from "../components/record/RecordQueryTab.jsx";
import {
	ExportDialog,
	EditRecordDialog,
	RenameDialog,
	DeleteRecordDialog,
	ResetDialog,
} from "../components/record/RecordDialogs.jsx";
import { EXPORT_CARD_BG } from "../components/record/StatsCard.jsx";
import { EXPORT_MODULE_IDS } from "../components/record/exportModules.js";

// 把一条新录入的卡组名并进本地历史：已存在就 count+1 并前移，不存在就插到最前。
// 保持「常用的排前面」这个排序语义，与后端 /deck-names 一致。
const mergeDeckName = (rows, deck, series) => {
	if (!deck) return rows;
	const i = rows.findIndex((r) => r.deck === deck && r.series === series);
	if (i === -1) return [{ deck, series: series || "", count: 1 }, ...rows];
	const next = [...rows];
	const [hit] = next.splice(i, 1);
	return [{ ...hit, count: hit.count + 1 }, ...next];
};

// 四个必填字段 → 对应的 locale key。
// 卡组名 / 系列锁定成胶囊后 input 会离开 DOM，浏览器原生 required 校验随之失效，
// 所以提交时必须手动兜底一遍，否则空字段能静默提交。
const REQUIRED_FIELDS = [
	["playerDeckName",   "record.form.myDeckName"],
	["playerSeries",     "record.form.mySeries"],
	["opponentDeckName", "record.form.opponentDeckName"],
	["opponentSeries",   "record.form.opponentSeries"],
];

const suggestFor = (rows, series) => {
	const scoped = series ? rows.filter((r) => r.series === series) : rows;
	return scoped.map((r) => ({ value: r.deck, count: r.count }));
};

const Record = () => {
	const { t } = useLocale();
	const { user } = useAuth();

	// 存档只读一次，供下面各 state 的惰性初始化共用
	const bootRef = useRef(null);
	if (bootRef.current === null) bootRef.current = loadPersisted();
	const boot = bootRef.current;

	const [rawRecords, setRawRecords] = useState([]);
	const [fetchError, setFetchError] = useState(false);
	// 卡组名历史（补全用）。必须声明在下面 playerDeckSuggestions 等 useMemo 之前——
	// useMemo 的工厂在渲染期就执行，引用尚未初始化的 const 会抛 TDZ ReferenceError。
	const [deckNames, setDeckNames] = useState({ player: [], opponent: [] });
	const [loading, setLoading] = useState(true);
	const [tabValue, setTabValue] = useState(boot.tabValue);
	const [compact, setCompact] = useState(boot.compact);
	const hasFetchedRef = useRef(false);
	const [datePreset, setDatePreset] = useState(boot.preset);
	const [formState, setFormState] = useState(() => draftToFormState(boot.draft));
	const [editDialog, setEditDialog] = useState({ open: false, record: null });
	const [editFormState, setEditFormState] = useState({});
	const [deleteDialog, setDeleteDialog] = useState({ open: false, record: null });
	const [resetDialogOpen, setResetDialogOpen] = useState(false);
	const [exportDialog, setExportDialog] = useState(() => ({
		open: false,
		step: "select",
		selected: EXPORT_MODULE_IDS.map((m) => m.id),
	}));
	const cardRef = useRef(null);
	const [startDate, setStartDate] = useState(boot.range.start);
	const [endDate, setEndDate] = useState(boot.range.end);
	const [tags, setTags] = useState([]);
	const [renameDialog, setRenameDialog] = useState({ open: false, field: "playerDeckName", oldValue: "", newValue: "" });
	const [toast, setToast] = useState(null);
	const [analysisDialogOpen, setAnalysisDialogOpen] = useState(false);
	const [analysisTab, setAnalysisTab] = useState(0);
	const [seriesSort, setSeriesSort] = useState("total");
	const [trendPeriod, setTrendPeriod] = useState("month");
	const [deckFilter, setDeckFilter] = useState(null);
	const [tagFilter, setTagFilter] = useState(null);
	const [visibleCount, setVisibleCount] = useState(20);
	const [searchQuery, setSearchQuery] = useState("");

	// 选了系列就只推荐该系列下用过的卡组；未选系列时给全量。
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

	// 必填校验失败时用这些 ref 把对应字段拆回输入态并聚焦（见 REQUIRED_FIELDS 注释）
	const fieldRefs = {
		playerDeckName:   useRef(null),
		playerSeries:     useRef(null),
		opponentDeckName: useRef(null),
		opponentSeries:   useRef(null),
	};

	// 编辑对话框用独立的一套 ref（两处字段会同时存在于 DOM 中）
	const editFieldRefs = {
		playerDeckName:   useRef(null),
		playerSeries:     useRef(null),
		opponentDeckName: useRef(null),
		opponentSeries:   useRef(null),
	};

	const updateFormField = (field, value) => {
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
			if (end)   params.set("endDate",   new Date(end).toISOString());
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

	// 卡组名历史，供创建表单的输入补全。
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

	// 挂载后的一次性收尾：旧格式迁移 + 首次拉取历史
	useEffect(() => {
		if (boot.isLegacy) {
			writeJSON(DRAFT_KEY, draftRef.current);
			writeJSON(VIEW_KEY, {
				tabValue: boot.tabValue,
				datePreset: boot.preset,
				startDate: boot.range.start ? boot.range.start.toISOString() : null,
				endDate:   boot.range.end   ? boot.range.end.toISOString()   : null,
			});
			clearLegacyKeys();
		}

		if (boot.tabValue === 1) getHistory(boot.range);
	}, []); // eslint-disable-line react-hooks/exhaustive-deps

	// 挂载时加载标签库与卡组名历史（创建表单 Tab 0 也需要）
	useEffect(() => { fetchTags(); fetchDeckNames(); }, []); // mount-only

	// ── 草稿写入 ──────────────────────────────────────────────────────────────
	// debounce 400ms，避免逐字符写盘；draftRef 供离开页面时的兜底 flush 读取最新值。
	const draftRef = useRef(formState);
	draftRef.current = formState;

	useEffect(() => {
		const id = setTimeout(() => writeJSON(DRAFT_KEY, formState), 400);
		return () => clearTimeout(id);
	}, [formState]);

	// 离开页面时兜底：debounce 可能还没到期。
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

	// 视图状态（页签 + 日期筛选）与表单草稿分开存，互不影响
	useEffect(() => {
		writeJSON(VIEW_KEY, {
			tabValue,
			datePreset,
			compact,
			startDate: startDate ? startDate.toISOString() : null,
			endDate:   endDate   ? endDate.toISOString()   : null,
		});
	}, [tabValue, datePreset, startDate, endDate, compact]);

	// 自定义日期变更时自动向服务器重新请求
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

	const handleCreateSubmit = async (e) => {
		e.preventDefault();

		// 手动必填校验：胶囊态下 input 不在 DOM 里，原生 required 不会触发。
		const missing = REQUIRED_FIELDS.find(
			([f]) => !String(formState[f] ?? "").trim()
		);
		if (missing) {
			const [field, labelKey] = missing;
			showToast(t("record.form.requiredMissing", { field: t(labelKey) }), "error");
			fieldRefs[field].current?.unlock();
			return;
		}

		const userName = user?.username;
		if (!userName) {
			console.error("未登录或无法获取用户名，提交记录失败");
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

		try {
			const res = await apiRequest(`/api/matches/create`, {
				method: "POST",
				body: JSON.stringify(data),
			});
			await res.json();
			setDeckNames((prev) => ({
				player:   mergeDeckName(prev.player,   data.playerDeckName,   data.playerSeries),
				opponent: mergeDeckName(prev.opponent, data.opponentDeckName, data.opponentSeries),
			}));
			setFormState((prev) => {
				const next = { ...prev };
				CLEAR_ON_SUBMIT.forEach((f) => { next[f] = EMPTY_FORM[f]; });
				return next;
			});
			hasFetchedRef.current = false;
			showToast(t("record.form.saved"), "success", {
				label: t("record.form.viewRecords"),
				onClick: () => { setTabValue(1); setLoading(true); getHistory({ start: startDate, end: endDate }); },
			});
		} catch (err) {
			console.error("Failed to submit record:", err);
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

	// RecordCard 是 memo 组件，这两个回调必须保持引用稳定，否则 memo 会被击穿
	const openEdit = useCallback((record) => {
		setEditFormState({
			playerDeckName:   record.playerDeckName   || "",
			opponentDeckName: record.opponentDeckName || "",
			playerSeries:     record.playerSeries     || "",
			opponentSeries:   record.opponentSeries   || "",
			result:           record.result           || "",
			notes:            record.notes            || "",
			goesFirst:        record.goesFirst        ?? null,
			tags:             record.tags             || [],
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
		try {
			const res = await apiRequest(`/api/matches/update/${editDialog.record._id}`, {
				method: "PUT",
				body: JSON.stringify(editFormState),
			});
			const updated = await res.json();
			setRawRecords((prev) => prev.map((r) => r._id === updated._id ? updated : r));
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
		}
	};

	const resetForm = () => {
		setFormState(emptyForm());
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

	// ── 筛选与统计（严格基于 searchedRecords 单一数据源）──────────────────────────
	const records = rawRecords;

	const filteredRecords = useMemo(() => {
		let result = records;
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
	}, [records, deckFilter, tagFilter]);

	const deferredQuery = useDeferredValue(searchQuery);

	const searchedRecords = useMemo(() => {
		const q = deferredQuery.trim().toLowerCase();
		if (!q) return filteredRecords;
		return filteredRecords.filter((rec) =>
			[rec.playerDeckName, rec.opponentDeckName,
			 rec.playerSeries, rec.opponentSeries, rec.notes,
			 ...(rec.tags || [])].some((v) => v?.toLowerCase().includes(q))
		);
	}, [filteredRecords, deferredQuery]);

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
	const matchupMatrix = useMemo(
		() => computeMatchupMatrix(searchedRecords, unknownSeriesLabel),
		[searchedRecords, unknownSeriesLabel]
	);
	const deckData = useMemo(
		() => computeDeckData(searchedRecords, unknownSeriesLabel, unknownDeckLabel),
		[searchedRecords, unknownSeriesLabel, unknownDeckLabel]
	);
	const tournamentData = useMemo(() => computeTagData(searchedRecords), [searchedRecords]);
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
				tagData: tournamentData,
				trendData,
			}),
		[searchedRecords, summary, currentStreak, longestWinStreak, opponentSeriesWinRate, deckData, tournamentData, trendData]
	);

	const getDateLabel = () =>
		datePreset === "all"    ? t("record.filter.all")
		: datePreset === "7d"  ? t("record.filter.last7")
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
				value: `${deckFilter.series} / ${deckFilter.deck}`,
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
	}, [datePreset, tagFilter, deckFilter, searchQuery, startDate, endDate, t]); // eslint-disable-line react-hooks/exhaustive-deps

	const clearAllFilters = () => {
		setTagFilter(null);
		setDeckFilter(null);
		setSearchQuery("");
		if (datePreset !== "all") applyPreset("all");
	};

	const handleExportCsv = () => {
		const header = Object.fromEntries(
			CSV_COLUMNS.map((c) => [c.key, t(`record.export.csvHeaders.${c.key}`)])
		);
		const stamp = new Date().toISOString().slice(0, 10);
		downloadCsv(buildCsv(searchedRecords, t, header), `records-${user?.username || "export"}-${stamp}.csv`);
	};

	const handleExportCard = async () => {
		await new Promise((r) => setTimeout(r, 100));
		if (!cardRef.current) return;
		try {
			// 动态 import：html-to-image 只在点「保存」这一下用得到
			const { toPng } = await import("html-to-image");
			const dataUrl = await toPng(cardRef.current, {
				pixelRatio: 2,
				backgroundColor: EXPORT_CARD_BG,
				width:  cardRef.current.offsetWidth,
				height: cardRef.current.offsetHeight,
			});
			const link = document.createElement("a");
			link.download = `stats-${user?.username || "card"}.png`;
			link.href = dataUrl;
			link.click();
		} catch (err) {
			console.error("导出失败:", err);
		}
	};

	const exportMatrixPNG = () => exportMatrixPng(matchupMatrix, t("record.stats.matchupTitle"));

	return (
		<div className="max-w-5xl mx-auto px-4 sm:px-6 pb-8 sm:py-10">
			{/* ── Toast ───────────────────────────────── */}
			{toast && (
				<div className={`fixed top-5 left-1/2 -translate-x-1/2 z-[var(--z-toast)] px-4 py-2.5 rounded-xl shadow-lg text-sm font-bold transition-all flex items-center gap-3 ${
					toast.type === "error" ? "bg-[var(--danger)] text-white" : "bg-[var(--accent)] text-[var(--accent-fg)]"
				}`}>
					<span>{toast.message}</span>
					{toast.action && (
						<button
							onClick={() => { toast.action.onClick(); setToast(null); }}
							className="shrink-0 underline underline-offset-2 hover:opacity-80 transition-opacity">
							{toast.action.label}
						</button>
					)}
				</div>
			)}

			<div className="mb-8">
				<h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text)] leading-none">
					{t("record.title")}
				</h1>
			</div>

			<div className="flex bg-[var(--surface-tint)] border border-[var(--border)] rounded-xl p-1 mb-6">
				{[
					{ index: 0, label: t("record.tabs.create") },
					{ index: 1, label: t("record.tabs.query") },
				].map(({ index, label }) => (
					<button
						key={index}
						onClick={() => {
							if (index === 1 && !hasFetchedRef.current) getHistory();
							if (index === 1) fetchTags();
							setTabValue(index);
						}}
						className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-200
							${tabValue === index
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
					tags={tags}
					t={t}
				/>
			)}

			{tabValue === 1 && (
				<RecordQueryTab
					datePreset={datePreset}
					onApplyPreset={applyPreset}
					startDate={startDate}
					endDate={endDate}
					onStartDateChange={setStartDate}
					onEndDateChange={setEndDate}
					compact={compact}
					onToggleCompact={() => setCompact((v) => !v)}
					onOpenRename={() => setRenameDialog((d) => ({ ...d, open: true }))}
					onRefresh={() => { setLoading(true); getHistory({ start: startDate, end: endDate }); }}
					searchQuery={searchQuery}
					deferredQuery={deferredQuery}
					onSearchChange={setSearchQuery}
					tags={tags}
					onCreateTag={handleCreateTag}
					onRenameTag={handleRenameTag}
					onDeleteTag={handleDeleteTag}
					loading={loading}
					fetchError={fetchError}
					recordsCount={records.length}
					searchedRecords={searchedRecords}
					visibleCount={visibleCount}
					onLoadMore={() => setVisibleCount((v) => v + 20)}
					tagFilter={tagFilter}
					onTagFilterChange={setTagFilter}
					onClearSearchFilters={() => { setDeckFilter(null); setTagFilter(null); setSearchQuery(""); }}
					activeFilters={activeFilters}
					onClearAllFilters={clearAllFilters}
					summary={summary}
					onOpenAnalysis={(tab) => { setAnalysisTab(tab); setAnalysisDialogOpen(true); }}
					onOpenExport={() => setExportDialog((d) => ({ ...d, open: true }))}
					onExportCsv={handleExportCsv}
					onEditRecord={openEdit}
					onDeleteRecord={openDelete}
					t={t}
				/>
			)}

			{analysisDialogOpen && (
				<AnalysisDialog
					onClose={() => setAnalysisDialogOpen(false)}
					analysisTab={analysisTab}
					setAnalysisTab={setAnalysisTab}
					seriesSort={seriesSort}
					setSeriesSort={setSeriesSort}
					trendPeriod={trendPeriod}
					setTrendPeriod={setTrendPeriod}
					summary={summary}
					recentForm={recentForm}
					currentStreak={currentStreak}
					longestWinStreak={longestWinStreak}
					trendData={trendData}
					goesFirstStats={goesFirstStats}
					mySeriesWinRate={mySeriesWinRate}
					opponentSeriesWinRate={opponentSeriesWinRate}
					tagData={tournamentData}
					deckData={deckData}
					matchupMatrix={matchupMatrix}
					onSelectDeck={(item) => {
						setDeckFilter({ series: item.series, deck: item.deck });
						setAnalysisDialogOpen(false);
					}}
					onExportMatrix={exportMatrixPNG}
					t={t}
				/>
			)}

			{exportDialog.open && (
				<ExportDialog
					step={exportDialog.step}
					selected={exportDialog.selected}
					onChangeSelected={(selected) => setExportDialog((d) => ({ ...d, selected }))}
					onStepChange={(step) => setExportDialog((d) => ({ ...d, step }))}
					onClose={() => setExportDialog((d) => ({ ...d, open: false, step: "select" }))}
					onExportCard={handleExportCard}
					cardRef={cardRef}
					cardStats={cardStats}
					username={user?.username}
					dateLabel={getDateLabel()}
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
					onClose={() => setEditDialog({ open: false, record: null })}
					onSave={handleSaveEdit}
					t={t}
				/>
			)}

			{renameDialog.open && (
				<RenameDialog
					dialogState={renameDialog}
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
		</div>
	);
};

export default Record;
