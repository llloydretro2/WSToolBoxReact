import PropTypes from "prop-types";
import { ArrowRight, LayoutGrid, Rows3 } from "lucide-react";
import { Panel, SegmentedControl, Spinner, EmptyState, Button } from "../ui";
import RecordCard from "./RecordCard.jsx";

export default function RecordHistoryTab({
	loading,
	fetchError,
	recordsCount,
	searchedRecords,
	visibleCount,
	onLoadMore,
	compact,
	onSetCompact,
	deferredQuery,
	formatSeries,
	summary,
	onRefresh,
	onClearSearchFilters,
	onSwitchToAnalytics,
	onEditRecord,
	onDeleteRecord,
	t,
}) {
	if (loading) {
		return <Spinner className="py-14" />;
	}
	if (fetchError) {
		return (
			<EmptyState
				title={t("record.display.loadError")}
				action={
					<Button variant="secondary" size="sm" onClick={onRefresh}>
						{t("record.display.retry")}
					</Button>
				}
			/>
		);
	}
	if (recordsCount === 0) {
		return (
			<EmptyState
				title={t("record.display.noRecords")}
				description={t("record.display.startFirst")}
			/>
		);
	}
	if (searchedRecords.length === 0) {
		return (
			<EmptyState
				title={t("record.display.noFilterResults")}
				action={
					<Button variant="secondary" size="sm" onClick={onClearSearchFilters}>
						{t("record.display.clearFilter")}
					</Button>
				}
			/>
		);
	}

	const summaryCells = [
		{ value: summary.total, label: t("record.stats.totalLabel"), color: "text-[var(--text)]" },
		{ value: summary.wins, label: t("record.stats.winsLabel"), color: "text-[var(--success)]" },
		{ value: summary.losses, label: t("record.stats.lossesLabel"), color: "text-[var(--error)]" },
		{ value: summary.draws, label: t("record.stats.drawsLabel"), color: "text-[var(--draw)]" },
		{ value: `${summary.winRate}%`, label: t("record.stats.winRateLabel"), color: "text-[var(--accent)]" },
	];

	return (
		<div className="flex flex-col gap-4">
			{/* Compact Summary Strip */}
			<Panel padding="none" className="overflow-hidden">
				<div className="grid grid-cols-5 divide-x divide-[var(--border)]">
					{summaryCells.map(({ value, label, color }) => (
						<div key={label} className="py-3 px-1 flex flex-col items-center gap-0.5">
							<span className={`text-lg sm:text-xl font-black leading-tight ${color}`}>{value}</span>
							<span className="text-[10px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
								{label}
							</span>
						</div>
					))}
				</div>
				<button
					type="button"
					onClick={onSwitchToAnalytics}
					className="w-full py-2 px-4 border-t border-[var(--border)] bg-[var(--surface-tint)]/60 hover:bg-[var(--surface-tint)] flex items-center justify-center gap-1.5 text-[11px] font-bold text-[var(--accent)] transition-colors">
					<span>{t("record.display.viewAnalytics")}</span>
					<ArrowRight size={13} />
				</button>
			</Panel>

			{/* List Toolbar */}
			<div className="flex items-center justify-between gap-2">
				<span className="text-xs font-bold text-[var(--text-secondary)]">
					{t("record.filter.matchCount", { count: searchedRecords.length })}
				</span>
				<SegmentedControl
					size="sm"
					ariaLabel={t("record.display.viewMode")}
					value={compact ? "compact" : "card"}
					onChange={(v) => onSetCompact(v === "compact")}
					options={[
						{
							value: "card",
							label: (
								<span className="inline-flex items-center gap-1">
									<LayoutGrid size={11} />
									{t("record.display.cardView")}
								</span>
							),
						},
						{
							value: "compact",
							label: (
								<span className="inline-flex items-center gap-1">
									<Rows3 size={11} />
									{t("record.display.compactView")}
								</span>
							),
						},
					]}
				/>
			</div>

			{/* Record List */}
			<div className={compact ? "flex flex-col gap-1.5" : "flex flex-col gap-3"}>
				{searchedRecords.slice(0, visibleCount).map((record) => (
					<RecordCard
						key={record._id}
						record={record}
						t={t}
						compact={compact}
						query={deferredQuery}
						formatSeries={formatSeries}
						onEdit={onEditRecord}
						onDelete={onDeleteRecord}
					/>
				))}
			</div>

			{searchedRecords.length > visibleCount && (
				<button
					type="button"
					onClick={onLoadMore}
					className="w-full py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-tint)] transition-colors">
					{t("record.display.loadMore", { current: visibleCount, total: searchedRecords.length })}
				</button>
			)}
		</div>
	);
}

RecordHistoryTab.propTypes = {
	loading: PropTypes.bool.isRequired,
	fetchError: PropTypes.bool.isRequired,
	recordsCount: PropTypes.number.isRequired,
	searchedRecords: PropTypes.arrayOf(PropTypes.object).isRequired,
	visibleCount: PropTypes.number.isRequired,
	onLoadMore: PropTypes.func.isRequired,
	compact: PropTypes.bool.isRequired,
	onSetCompact: PropTypes.func.isRequired,
	deferredQuery: PropTypes.string.isRequired,
	formatSeries: PropTypes.func.isRequired,
	summary: PropTypes.shape({
		total: PropTypes.number.isRequired,
		wins: PropTypes.number.isRequired,
		losses: PropTypes.number.isRequired,
		draws: PropTypes.number.isRequired,
		winRate: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
	}).isRequired,
	onRefresh: PropTypes.func.isRequired,
	onClearSearchFilters: PropTypes.func.isRequired,
	onSwitchToAnalytics: PropTypes.func.isRequired,
	onEditRecord: PropTypes.func.isRequired,
	onDeleteRecord: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};
