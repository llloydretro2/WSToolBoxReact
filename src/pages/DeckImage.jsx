import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
	Download,
	Share2,
	Copy,
	Check,
	Sparkles,
	Trash2,
	AlertTriangle,
	Image as ImageIcon,
	FileText,
} from "lucide-react";
import { useLocale } from "../contexts/LocaleContext";
import {
	PageShell,
	Panel,
	Button,
	SegmentedControl,
	SectionEyebrow,
	Spinner,
	EmptyState,
} from "../components/ui";
import { SAMPLE_DECK_CODE, parseDeckCode } from "../utils/wsDeckImage/parseDeckCode.js";
import { sortDeckItems, computeDeckStats } from "../utils/wsDeckImage/deckStats.js";
import { fetchDeckCards } from "../utils/wsDeckImage/fetchDeckCards.js";
import {
	renderDeckCanvas,
	canvasToBlob,
	downloadDeckImage,
	canNativeShareFiles,
	shareDeckImage,
} from "../utils/wsDeckImage/renderDeckCanvas.js";

const COPY_RESET_MS = 2200;

export default function DeckImage() {
	const { t } = useLocale();

	const [rawText, setRawText] = useState("");
	const [lang, setLang] = useState("jp");
	const [langManual, setLangManual] = useState(false);

	// Loaded card records
	const [loadedItems, setLoadedItems] = useState([]);
	const [missingCardnos, setMissingCardnos] = useState([]);
	const [loadedLang, setLoadedLang] = useState("jp");
	const [fetchError, setFetchError] = useState("");

	// Poster visual options
	const [title, setTitle] = useState("");
	const [subtitle, setSubtitle] = useState("");
	const [theme, setTheme] = useState("obsidian");
	const [layout, setLayout] = useState("compact");
	const [columns, setColumns] = useState("auto");
	const [sortMode, setSortMode] = useState("standard");
	const [separateClimax, setSeparateClimax] = useState(true);
	const [showCardNo, setShowCardNo] = useState(false);

	// Render & export state
	const [fetching, setFetching] = useState(false);
	const [rendering, setRendering] = useState(false);
	const [progress, setProgress] = useState({ loaded: 0, total: 0 });
	const [previewUrl, setPreviewUrl] = useState("");
	const [copied, setCopied] = useState(false);
	const [exportError, setExportError] = useState("");

	const canvasRef = useRef(null);
	const renderSeqRef = useRef(0);
	const previewUrlRef = useRef("");

	const parsed = useMemo(() => parseDeckCode(rawText), [rawText]);

	// Auto-detect deck language when user hasn't manually overridden it
	useEffect(() => {
		if (!langManual && parsed.entries.length > 0) {
			setLang(parsed.detectedLang);
		}
	}, [langManual, parsed.detectedLang, parsed.entries.length]);

	const sortedItems = useMemo(
		() => sortDeckItems(loadedItems, sortMode),
		[loadedItems, sortMode]
	);

	const stats = useMemo(() => computeDeckStats(sortedItems), [sortedItems]);

	const shareSupported = useMemo(() => canNativeShareFiles(), []);
	const clipboardSupported = useMemo(
		() =>
			typeof navigator !== "undefined" &&
			Boolean(navigator.clipboard?.write) &&
			typeof window !== "undefined" &&
			typeof window.ClipboardItem === "function",
		[]
	);

	// Cleanup object URL on unmount
	useEffect(() => {
		return () => {
			if (previewUrlRef.current) {
				URL.revokeObjectURL(previewUrlRef.current);
				previewUrlRef.current = "";
			}
		};
	}, []);

	const updatePreviewFromCanvas = useCallback(async (canvas) => {
		const blob = await canvasToBlob(canvas, "png");
		const nextUrl = URL.createObjectURL(blob);
		if (previewUrlRef.current) {
			URL.revokeObjectURL(previewUrlRef.current);
		}
		previewUrlRef.current = nextUrl;
		setPreviewUrl(nextUrl);
	}, []);

	// Re-render poster whenever loaded cards or visual options change
	useEffect(() => {
		if (sortedItems.length === 0 || !canvasRef.current) return;
		const seq = ++renderSeqRef.current;
		setRendering(true);
		setExportError("");

		renderDeckCanvas(canvasRef.current, {
			items: sortedItems,
			stats,
			title,
			subtitle,
			lang: loadedLang,
			theme,
			layout,
			columns,
			separateClimax,
			showCardNo,
			onProgress: (loaded, total) => {
				if (seq === renderSeqRef.current) {
					setProgress({ loaded, total });
				}
			},
		})
			.then(async () => {
				if (seq !== renderSeqRef.current || !canvasRef.current) return;
				await updatePreviewFromCanvas(canvasRef.current);
			})
			.catch((err) => {
				if (seq === renderSeqRef.current) {
					setExportError(err?.message || t("deckImage.exportFailed"));
				}
			})
			.finally(() => {
				if (seq === renderSeqRef.current) {
					setRendering(false);
				}
			});
	}, [
		sortedItems,
		stats,
		title,
		subtitle,
		loadedLang,
		theme,
		layout,
		columns,
		separateClimax,
		showCardNo,
		updatePreviewFromCanvas,
		t,
	]);

	const handleGenerate = async () => {
		if (parsed.entries.length === 0) return;
		setFetching(true);
		setFetchError("");
		setExportError("");
		setMissingCardnos([]);
		setProgress({ loaded: 0, total: 0 });

		try {
			const cardnos = parsed.entries.map((e) => e.cardno);
			const cardMap = await fetchDeckCards(cardnos, lang);
			const items = [];
			const missing = [];

			for (const entry of parsed.entries) {
				const card = cardMap.get(entry.cardno.toUpperCase()) || null;
				if (!card) missing.push(entry.cardno);
				items.push({ ...entry, card });
			}

			setLoadedLang(lang);
			setMissingCardnos(missing);
			setLoadedItems(items);

			const nextStats = computeDeckStats(items);
			if (!title.trim() && nextStats.suggestedTitle) {
				setTitle(nextStats.suggestedTitle);
			}
		} catch (err) {
			setFetchError(err?.message || t("deckImage.fetchFailed"));
		} finally {
			setFetching(false);
		}
	};

	const handleFillSample = () => {
		setLangManual(false);
		setLang("jp");
		setRawText(SAMPLE_DECK_CODE);
		setFetchError("");
	};

	const handleClear = () => {
		setRawText("");
		setLangManual(false);
		setLoadedItems([]);
		setMissingCardnos([]);
		setFetchError("");
		setExportError("");
		setTitle("");
		setSubtitle("");
		if (previewUrlRef.current) {
			URL.revokeObjectURL(previewUrlRef.current);
			previewUrlRef.current = "";
		}
		setPreviewUrl("");
	};

	const filenameBase = title.trim() || stats.suggestedTitle || "ws-deck";

	const handleDownload = async (format) => {
		if (!canvasRef.current || !previewUrl) return;
		setExportError("");
		try {
			await downloadDeckImage(canvasRef.current, filenameBase, format);
		} catch (err) {
			setExportError(err?.message || t("deckImage.exportFailed"));
		}
	};

	const handleShare = async () => {
		if (!canvasRef.current || !previewUrl) return;
		setExportError("");
		try {
			await shareDeckImage(canvasRef.current, filenameBase, filenameBase);
		} catch (err) {
			if (err?.name !== "AbortError") {
				setExportError(err?.message || t("deckImage.exportFailed"));
			}
		}
	};

	const handleCopy = async () => {
		if (!canvasRef.current || !previewUrl || !clipboardSupported) return;
		setExportError("");
		try {
			const blob = await canvasToBlob(canvasRef.current, "png");
			await navigator.clipboard.write([
				new window.ClipboardItem({ "image/png": blob }),
			]);
			setCopied(true);
			setTimeout(() => setCopied(false), COPY_RESET_MS);
		} catch (err) {
			setExportError(err?.message || t("deckImage.copyFailed"));
		}
	};

	const isBusy = fetching || rendering;
	const progressPct =
		progress.total > 0 ? Math.round((progress.loaded / progress.total) * 100) : 0;

	return (
		<PageShell size="xl">
			{/* Header */}
			<div className="mb-6">
				<h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text)] leading-none mb-2">
					{t("deckImage.title")}
				</h1>
				<p className="text-sm text-[var(--text-secondary)]">
					{t("deckImage.subtitle")}
				</p>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-5 items-start">
				{/* ── Left Column: Deck Input & Customization ─────────────────────── */}
				<div className="flex flex-col gap-4">
					<Panel variant="surface" padding="md" className="flex flex-col gap-3">
						<div className="flex items-center justify-between gap-2">
							<SectionEyebrow>{t("deckImage.inputLabel")}</SectionEyebrow>
							<SegmentedControl
								size="sm"
								value={lang}
								onChange={(next) => {
									setLang(next);
									setLangManual(true);
								}}
								options={[
									{ value: "jp", label: "JP" },
									{ value: "en", label: "EN" },
									{ value: "cn", label: "CN" },
								]}
								ariaLabel={t("deckImage.langLabel")}
							/>
						</div>

						<textarea
							value={rawText}
							onChange={(e) => setRawText(e.target.value)}
							rows={9}
							spellCheck={false}
							placeholder={t("deckImage.placeholder")}
							className="w-full rounded-xl border border-solid border-[var(--border)] bg-[var(--surface-solid)]
							           px-3 py-2.5 text-sm font-mono text-[var(--text)] placeholder:text-[var(--text-muted)]
							           focus:outline-none focus:border-[var(--accent)] transition-colors resize-y"
						/>

						{/* Quick actions + live count */}
						<div className="flex flex-wrap items-center justify-between gap-2">
							<div className="flex items-center gap-1.5">
								<Button variant="ghost" size="sm" onClick={handleFillSample}>
									<FileText size={13} />
									{t("deckImage.fillSample")}
								</Button>
								{rawText && (
									<Button variant="ghost" size="sm" onClick={handleClear}>
										<Trash2 size={13} />
										{t("deckImage.clear")}
									</Button>
								)}
							</div>
							{parsed.entries.length > 0 && (
								<span
									className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
										parsed.totalCount === 50
											? "bg-[var(--success-tint)] text-[var(--success-strong)] border-[var(--success)]/35"
											: "bg-[var(--surface-tint)] text-[var(--text-secondary)] border-[var(--border)]"
									}`}>
									{t("deckImage.parsedSummary", {
										total: parsed.totalCount,
										unique: parsed.uniqueCount,
									})}
								</span>
							)}
						</div>

						{parsed.invalidLines.length > 0 && (
							<div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-600">
								{t("deckImage.invalidLines", { count: parsed.invalidLines.length })}
							</div>
						)}

						<Button
							variant="primary"
							size="lg"
							onClick={handleGenerate}
							disabled={parsed.entries.length === 0 || fetching}
							className="w-full">
							{fetching ? (
								<>
									<Spinner size="sm" />
									{t("deckImage.fetching")}
								</>
							) : (
								<>
									<Sparkles size={16} />
									{t("deckImage.generate")}
								</>
							)}
						</Button>

						{fetchError && (
							<div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-tint)] px-3 py-2 text-xs text-[var(--danger-strong)]">
								{fetchError}
							</div>
						)}

						{missingCardnos.length > 0 && (
							<div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-600 flex items-start gap-2">
								<AlertTriangle size={14} className="shrink-0 mt-0.5" />
								<div className="min-w-0">
									<p className="font-bold mb-0.5">
										{t("deckImage.missingCards", { count: missingCardnos.length })}
									</p>
									<p className="font-mono text-[11px] break-words opacity-90">
										{missingCardnos.join(", ")}
									</p>
								</div>
							</div>
						)}
					</Panel>

					{/* Poster Customization */}
					<Panel variant="surface" padding="md" className="flex flex-col gap-3.5">
						<SectionEyebrow>{t("deckImage.optionsTitle")}</SectionEyebrow>

						<div className="grid grid-cols-1 gap-2.5">
							<label className="flex flex-col gap-1">
								<span className="text-[11px] font-bold text-[var(--text-secondary)]">
									{t("deckImage.deckTitleLabel")}
								</span>
								<input
									type="text"
									value={title}
									onChange={(e) => setTitle(e.target.value)}
									placeholder={stats.suggestedTitle || t("deckImage.deckTitlePlaceholder")}
									className="w-full rounded-lg border border-solid border-[var(--border)] bg-[var(--surface-solid)]
									           px-3 py-1.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]
									           focus:outline-none focus:border-[var(--accent)] transition-colors"
								/>
							</label>
							<label className="flex flex-col gap-1">
								<span className="text-[11px] font-bold text-[var(--text-secondary)]">
									{t("deckImage.subtitleLabel")}
								</span>
								<input
									type="text"
									value={subtitle}
									onChange={(e) => setSubtitle(e.target.value)}
									placeholder={t("deckImage.subtitlePlaceholder")}
									className="w-full rounded-lg border border-solid border-[var(--border)] bg-[var(--surface-solid)]
									           px-3 py-1.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]
									           focus:outline-none focus:border-[var(--accent)] transition-colors"
								/>
							</label>
						</div>

						{/* Theme */}
						<div className="flex items-center justify-between gap-2">
							<span className="text-xs font-bold text-[var(--text-secondary)]">
								{t("deckImage.themeLabel")}
							</span>
							<SegmentedControl
								size="sm"
								value={theme}
								onChange={setTheme}
								options={[
									{ value: "obsidian", label: t("deckImage.themes.obsidian") },
									{ value: "gallery", label: t("deckImage.themes.gallery") },
									{ value: "prism", label: t("deckImage.themes.prism") },
								]}
							/>
						</div>

						{/* Layout */}
						<div className="flex items-center justify-between gap-2">
							<span className="text-xs font-bold text-[var(--text-secondary)]">
								{t("deckImage.layoutLabel")}
							</span>
							<SegmentedControl
								size="sm"
								value={layout}
								onChange={setLayout}
								options={[
									{ value: "compact", label: t("deckImage.layouts.compact") },
									{ value: "spread", label: t("deckImage.layouts.spread") },
								]}
							/>
						</div>

						{/* Columns (compact mode) */}
						{layout === "compact" && (
							<div className="flex items-center justify-between gap-2">
								<span className="text-xs font-bold text-[var(--text-secondary)]">
									{t("deckImage.columnsLabel")}
								</span>
								<SegmentedControl
									size="sm"
									value={String(columns)}
									onChange={(v) => setColumns(v === "auto" ? "auto" : Number(v))}
									options={[
										{ value: "auto", label: t("deckImage.columnsAuto") },
										{ value: "5", label: "5" },
										{ value: "6", label: "6" },
										{ value: "8", label: "8" },
										{ value: "10", label: "10" },
									]}
								/>
							</div>
						)}

						{/* Sort */}
						<div className="flex items-center justify-between gap-2">
							<span className="text-xs font-bold text-[var(--text-secondary)]">
								{t("deckImage.sortLabel")}
							</span>
							<SegmentedControl
								size="sm"
								value={sortMode}
								onChange={setSortMode}
								options={[
									{ value: "standard", label: t("deckImage.sorts.standard") },
									{ value: "input", label: t("deckImage.sorts.input") },
								]}
							/>
						</div>

						{/* Toggle chips */}
						<div className="flex flex-wrap gap-2 pt-1">
							<button
								type="button"
								onClick={() => setSeparateClimax((v) => !v)}
								className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
									separateClimax
										? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
										: "border-[var(--border)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
								}`}>
								{t("deckImage.separateClimax")}
							</button>
							<button
								type="button"
								onClick={() => setShowCardNo((v) => !v)}
								className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
									showCardNo
										? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
										: "border-[var(--border)] bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
								}`}>
								{t("deckImage.showCardNo")}
							</button>
						</div>
					</Panel>
				</div>

				{/* ── Right Column: Live Poster Preview & Export ──────────────────── */}
				<div className="flex flex-col gap-3 min-w-0">
					{/* Hidden high-resolution rendering canvas */}
					<canvas ref={canvasRef} className="hidden" aria-hidden="true" />

					{/* Export toolbar */}
					<Panel variant="surface" padding="sm" className="flex flex-wrap items-center gap-2">
						<Button
							variant="primary"
							size="sm"
							onClick={() => handleDownload("png")}
							disabled={!previewUrl || isBusy}>
							<Download size={14} />
							{t("deckImage.savePng")}
						</Button>
						<Button
							variant="secondary"
							size="sm"
							onClick={() => handleDownload("jpg")}
							disabled={!previewUrl || isBusy}>
							<Download size={14} />
							{t("deckImage.saveJpg")}
						</Button>
						{shareSupported && (
							<Button
								variant="secondary"
								size="sm"
								onClick={handleShare}
								disabled={!previewUrl || isBusy}>
								<Share2 size={14} />
								{t("deckImage.share")}
							</Button>
						)}
						{clipboardSupported && (
							<Button
								variant="ghost"
								size="sm"
								onClick={handleCopy}
								disabled={!previewUrl || isBusy}>
								{copied ? <Check size={14} /> : <Copy size={14} />}
								{copied ? t("deckImage.copied") : t("deckImage.copyImage")}
							</Button>
						)}
						{previewUrl && !isBusy && (
							<span className="text-[11px] text-[var(--text-muted)] ml-auto hidden sm:inline">
								{t("deckImage.longPressHint")}
							</span>
						)}
					</Panel>

					{exportError && (
						<div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-tint)] px-3 py-2 text-xs text-[var(--danger-strong)]">
							{exportError}
						</div>
					)}

					{/* Poster preview frame */}
					<Panel variant="surface" padding="sm" className="relative min-h-[340px] flex items-center justify-center">
						{!previewUrl && !isBusy && (
							<EmptyState
								icon={ImageIcon}
								title={t("deckImage.emptyTitle")}
								description={t("deckImage.emptyDesc")}
								action={
									<Button variant="secondary" size="sm" onClick={handleFillSample}>
										<FileText size={14} />
										{t("deckImage.fillSample")}
									</Button>
								}
								className="w-full py-16 border-0 bg-transparent"
							/>
						)}

						{previewUrl && (
							<img
								src={previewUrl}
								alt={filenameBase}
								className={`w-full h-auto rounded-xl shadow-lg block transition-opacity duration-200 ${
									isBusy ? "opacity-55" : "opacity-100"
								}`}
							/>
						)}

						{isBusy && (
							<div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[var(--surface)]/75 backdrop-blur-sm rounded-2xl">
								<Spinner size="md" />
								<p className="text-sm font-bold text-[var(--text)]">
									{fetching
										? t("deckImage.fetching")
										: t("deckImage.rendering", {
												loaded: progress.loaded,
												total: progress.total,
										  })}
								</p>
								{rendering && progress.total > 0 && (
									<div className="w-48 h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
										<div
											className="h-full bg-[var(--accent)] rounded-full transition-[width] duration-150"
											style={{ width: `${progressPct}%` }}
										/>
									</div>
								)}
							</div>
						)}
					</Panel>

					{previewUrl && !isBusy && (
						<p className="text-[11px] text-[var(--text-muted)] text-center sm:hidden">
							{t("deckImage.longPressHint")}
						</p>
					)}
				</div>
			</div>
		</PageShell>
	);
}
