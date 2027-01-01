import { useState, Suspense, lazy } from "react";
import PropTypes from "prop-types";
import {
	Trophy, X as XIcon, Swords, User, RotateCcw, TrendingUp,
	LayoutGrid, Layers, ArrowLeftRight, Tag, Rows3, Download,
} from "lucide-react";
import TagsPanel from "./TagsPanel.jsx";
import ActiveFilters from "./ActiveFilters.jsx";
import RecordCard from "./RecordCard.jsx";

// react-day-picker 只在「自定义」日期区间下才用得上，懒加载把它移出 Record 的首次加载。
const DateRangePicker = lazy(() => import("./DateRangePicker.jsx"));

const RecordQueryTab = ({
	datePreset,
	onApplyPreset,
	startDate,
	endDate,
	onStartDateChange,
	onEndDateChange,
	compact,
	onToggleCompact,
	onOpenRename,
	onRefresh,
	searchQuery,
	deferredQuery,
	onSearchChange,
	tags,
	onCreateTag,
	onRenameTag,
	onDeleteTag,
	loading,
	fetchError,
	recordsCount,
	searchedRecords,
	visibleCount,
	onLoadMore,
	tagFilter,
	onTagFilterChange,
	onClearSearchFilters,
	activeFilters,
	onClearAllFilters,
	summary,
	onOpenAnalysis,
	onOpenExport,
	onExportCsv,
	onEditRecord,
	onDeleteRecord,
	t,
}) => {
	const [tagsPanel, setTagsPanel] = useState(false);

	return (
		<div>
			{/* ── Filter bar ─────────────────────────────── */}
			<div className="mb-5">
				<div className="flex items-center gap-2 flex-wrap">
					{[
						{ key: "all",    label: t("record.filter.all") },
						{ key: "7d",     label: t("record.filter.last7") },
						{ key: "30d",    label: t("record.filter.last30") },
						{ key: "custom", label: t("record.filter.custom") },
					].map(({ key, label }) => (
						<button
							key={key}
							onClick={() => onApplyPreset(key)}
							className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors ${
								datePreset === key
									? "bg-[var(--accent)] text-[var(--accent-fg)]"
									: "border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-tint)]"
							}`}>
							{label}
						</button>
					))}
					<div className="ml-auto flex items-center gap-1.5">
						<button
							onClick={onToggleCompact}
							title={t("record.display.compactView")}
							className={`p-1.5 rounded-full border transition-colors ${
								compact
									? "bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]"
									: "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-tint)]"
							}`}>
							<Rows3 size={14} />
						</button>
						<button
							onClick={() => setTagsPanel((v) => !v)}
							title={t("record.tags.panelButton")}
							className={`p-1.5 rounded-full border transition-colors ${
								tagsPanel
									? "bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]"
									: "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-tint)]"
							}`}>
							<Tag size={14} />
						</button>
						<button
							onClick={onOpenRename}
							title={t("record.rename.button")}
							className="p-1.5 rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--card-background)] transition-colors">
							<ArrowLeftRight size={14} />
						</button>
						<button
							onClick={onRefresh}
							title={t("record.form.refreshButton")}
							className="p-1.5 rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--card-background)] transition-colors">
							<RotateCcw size={14} />
						</button>
					</div>
				</div>

				{datePreset === "custom" && (
					<div className="mt-3">
						<Suspense fallback={<div className="h-[38px] rounded-xl border border-[var(--border)]" />}>
							<DateRangePicker
								startDate={startDate}
								endDate={endDate}
								onStartChange={onStartDateChange}
								onEndChange={onEndDateChange}
								t={t}
							/>
						</Suspense>
					</div>
				)}

				{/* ── Search input ─────────────────────────── */}
				<div className="relative mt-3">
					<input
						value={searchQuery}
						onChange={(e) => onSearchChange(e.target.value)}
						placeholder={t("record.search.placeholder")}
						className="w-full bg-transparent border border-[var(--border)] rounded-xl px-4 py-2 pr-8 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--text-muted)] transition-colors"
					/>
					{searchQuery && (
						<button
							onClick={() => onSearchChange("")}
							className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
							<XIcon size={13} />
						</button>
					)}
				</div>

				{/* ── Tags panel ───────────────────────────── */}
				{tagsPanel && (
					<TagsPanel
						tags={tags}
						onCreateTag={onCreateTag}
						onRenameTag={onRenameTag}
						onDeleteTag={onDeleteTag}
						t={t}
					/>
				)}
			</div>

			{loading ? (
				<div className="flex justify-center py-12">
					<div className="w-8 h-8 rounded-full border-2 border-[var(--border)] border-t-[var(--text-muted)] animate-spin" />
				</div>
			) : fetchError ? (
				<div className="text-center py-12 px-4 border border-[var(--border)] rounded-2xl bg-[var(--card-background)]">
					<p className="text-base font-bold text-[var(--text)] mb-3">{t("record.display.loadError")}</p>
					<button
						onClick={onRefresh}
						className="text-sm font-bold px-4 py-2 rounded-xl border border-[var(--border)] text-[var(--text)] hover:bg-[var(--card-background)] transition-colors">
						{t("record.display.retry")}
					</button>
				</div>
			) : recordsCount === 0 ? (
				<div className="text-center py-12 px-4 border border-[var(--border)] rounded-2xl bg-[var(--card-background)]">
					<p className="text-base font-bold text-[var(--text)] mb-1">{t("record.display.noRecords")}</p>
					<p className="text-sm text-[var(--text-secondary)]">{t("record.display.startFirst")}</p>
				</div>
			) : searchedRecords.length === 0 ? (
				<div className="text-center py-12 px-4 border border-[var(--border)] rounded-2xl bg-[var(--card-background)]">
					<p className="text-base font-bold text-[var(--text)] mb-1">{t("record.display.noFilterResults")}</p>
					<button onClick={onClearSearchFilters} className="text-sm text-[var(--text-muted)] hover:text-[var(--text)] transition-colors mt-1">
						{t("record.display.clearFilter")}
					</button>
				</div>
			) : (
				<div className="flex flex-col gap-3">
					{/* ── Tag filter pills ───────────────────── */}
					{tags.length > 0 && (
						<div className="flex flex-wrap gap-1.5">
							{tags.map((tag) => (
								<button
									key={tag}
									onClick={() => onTagFilterChange(tagFilter === tag ? null : tag)}
									className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors ${
										tagFilter === tag
											? "bg-[var(--accent)] text-[var(--accent-fg)]"
											: "border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-tint)]"
									}`}>
									{tag}
								</button>
							))}
						</div>
					)}

					{/* ── 生效筛选摘要（取代原来只作指示器的卡组 chip）───── */}
					<ActiveFilters
						items={activeFilters}
						totalLabel={t("record.filter.matchCount", { count: summary.total })}
						clearAllLabel={t("record.filter.clearAll")}
						onClearAll={onClearAllFilters}
					/>

					{/* ── Summary bar ────────────────────────── */}
					<div className="grid grid-cols-4 gap-px bg-[var(--border)] rounded-2xl overflow-hidden border border-[var(--border)] mb-5">
						{[
							{ value: summary.total, label: t("record.stats.totalLabel"), color: "text-[var(--text)]" },
							{ value: summary.wins, label: t("record.stats.winsLabel"), color: "text-[var(--success)]" },
							{ value: summary.losses, label: t("record.stats.lossesLabel"), color: "text-[var(--error)]" },
							{ value: `${summary.winRate}%`, label: t("record.stats.winRateLabel"), color: "text-[var(--text-muted)]" },
						].map(({ value, label, color }) => (
							<div key={label} className="bg-[var(--surface)] backdrop-blur-md py-3 flex flex-col items-center gap-0.5">
								<span className={`text-xl font-black ${color}`}>{value}</span>
								<span className="text-[10px] font-bold uppercase tracking-wide text-[var(--text-muted)]">{label}</span>
							</div>
						))}
					</div>

					{/* ── Analysis actions ──────────────────────── */}
					<div className="mb-5">
						<div className="flex items-center gap-3 mb-3">
							<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
								{t("record.stats.analysisLabel")}
							</span>
							<div className="flex-1 border-t border-[var(--border)]" />
						</div>
						<div className="grid grid-cols-3 gap-2">
							{[
								{ tab: 0, Icon: TrendingUp, label: t("record.stats.tabForm") },
								{ tab: 1, Icon: User,       label: t("record.stats.tabMySeries") },
								{ tab: 2, Icon: Swords,     label: t("record.stats.tabOpponentSeries") },
								{ tab: 3, Icon: LayoutGrid, label: t("record.stats.tabMatchup") },
								{ tab: 4, Icon: Trophy,     label: t("record.stats.tabTags") },
								{ tab: 5, Icon: Layers,     label: t("record.stats.tabDeck") },
							].map(({ tab, Icon, label }) => (
								<button
									key={tab}
									onClick={() => onOpenAnalysis(tab)}
									className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] backdrop-blur-sm text-center hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] hover:-translate-y-0.5 hover:shadow-sm transition-all duration-150">
									<Icon size={15} className="text-[var(--accent)]" />
									<span className="text-[10px] font-bold text-[var(--text-secondary)] leading-tight">{label}</span>
								</button>
							))}
						</div>
						<div className="mt-2 grid grid-cols-2 gap-2">
							<button
								onClick={onOpenExport}
								className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] backdrop-blur-sm text-[11px] font-bold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] hover:-translate-y-0.5 hover:shadow-sm transition-all duration-150">
								<Layers size={13} />
								{t("record.export.button")}
							</button>
							<button
								onClick={onExportCsv}
								disabled={searchedRecords.length === 0}
								className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] backdrop-blur-sm text-[11px] font-bold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] hover:-translate-y-0.5 hover:shadow-sm transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0">
								<Download size={13} />
								{t("record.export.csvButton")}
							</button>
						</div>
					</div>

					<div className={compact ? "flex flex-col gap-1.5" : "flex flex-col gap-3"}>
						{searchedRecords.slice(0, visibleCount).map((record) => (
							<RecordCard
								key={record._id}
								record={record}
								t={t}
								compact={compact}
								query={deferredQuery}
								onEdit={onEditRecord}
								onDelete={onDeleteRecord}
							/>
						))}
					</div>
					{searchedRecords.length > visibleCount && (
						<button
							onClick={onLoadMore}
							className="w-full py-2.5 rounded-xl border border-[var(--border)] text-sm font-bold text-[var(--text-muted)] hover:bg-[var(--card-background)] transition-colors">
							{t("record.display.loadMore", { current: visibleCount, total: searchedRecords.length })}
						</button>
					)}
				</div>
			)}
		</div>
	);
};

RecordQueryTab.propTypes = {
	datePreset: PropTypes.string.isRequired,
	onApplyPreset: PropTypes.func.isRequired,
	startDate: PropTypes.instanceOf(Date),
	endDate: PropTypes.instanceOf(Date),
	onStartDateChange: PropTypes.func.isRequired,
	onEndDateChange: PropTypes.func.isRequired,
	compact: PropTypes.bool.isRequired,
	onToggleCompact: PropTypes.func.isRequired,
	onOpenRename: PropTypes.func.isRequired,
	onRefresh: PropTypes.func.isRequired,
	searchQuery: PropTypes.string.isRequired,
	deferredQuery: PropTypes.string.isRequired,
	onSearchChange: PropTypes.func.isRequired,
	tags: PropTypes.arrayOf(PropTypes.string).isRequired,
	onCreateTag: PropTypes.func.isRequired,
	onRenameTag: PropTypes.func.isRequired,
	onDeleteTag: PropTypes.func.isRequired,
	loading: PropTypes.bool.isRequired,
	fetchError: PropTypes.bool.isRequired,
	recordsCount: PropTypes.number.isRequired,
	searchedRecords: PropTypes.arrayOf(PropTypes.object).isRequired,
	visibleCount: PropTypes.number.isRequired,
	onLoadMore: PropTypes.func.isRequired,
	tagFilter: PropTypes.string,
	onTagFilterChange: PropTypes.func.isRequired,
	onClearSearchFilters: PropTypes.func.isRequired,
	activeFilters: PropTypes.arrayOf(PropTypes.object).isRequired,
	onClearAllFilters: PropTypes.func.isRequired,
	summary: PropTypes.shape({
		total: PropTypes.number.isRequired,
		wins: PropTypes.number.isRequired,
		losses: PropTypes.number.isRequired,
		winRate: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
	}).isRequired,
	onOpenAnalysis: PropTypes.func.isRequired,
	onOpenExport: PropTypes.func.isRequired,
	onExportCsv: PropTypes.func.isRequired,
	onEditRecord: PropTypes.func.isRequired,
	onDeleteRecord: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};

export default RecordQueryTab;
