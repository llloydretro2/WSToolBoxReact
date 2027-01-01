import { useState, useRef, Suspense, lazy } from "react";
import PropTypes from "prop-types";
import {
	Search, X as XIcon, RotateCcw, SlidersHorizontal, Tag,
	ArrowLeftRight, Download, Layers,
} from "lucide-react";
import { Panel } from "../ui";
import ActiveFilters from "./ActiveFilters.jsx";
import PortalDropdown from "./PortalDropdown.jsx";

const DateRangePicker = lazy(() => import("./DateRangePicker.jsx"));

const DECK_SEP = "\x00";

export default function RecordFilterBar({
	datePreset,
	onApplyPreset,
	startDate,
	endDate,
	onStartDateChange,
	onEndDateChange,
	deckFilter,
	onDeckFilterChange,
	deckOptions,
	formatSeries,
	searchQuery,
	onSearchChange,
	tags,
	tagFilter,
	onTagFilterChange,
	activeFilters,
	onClearAllFilters,
	matchCount,
	searchedRecordsCount,
	onRefresh,
	onOpenTagsModal,
	onOpenRename,
	onOpenExport,
	onExportCsv,
	t,
}) {
	const [menuOpen, setMenuOpen] = useState(false);
	const menuBtnRef = useRef(null);

	const deckSelectValue = deckFilter ? `${deckFilter.series}${DECK_SEP}${deckFilter.deck}` : "";

	const handleDeckSelect = (e) => {
		const raw = e.target.value;
		if (!raw) {
			onDeckFilterChange(null);
			return;
		}
		const idx = raw.indexOf(DECK_SEP);
		onDeckFilterChange({
			series: raw.slice(0, idx),
			deck: raw.slice(idx + 1),
		});
	};

	const menuItems = [
		{ key: "tags", Icon: Tag, label: t("record.tags.panelButton"), onClick: onOpenTagsModal },
		{ key: "rename", Icon: ArrowLeftRight, label: t("record.rename.button"), onClick: onOpenRename },
		{ key: "exportCard", Icon: Layers, label: t("record.export.button"), onClick: onOpenExport, disabled: searchedRecordsCount === 0 },
		{ key: "exportCsv", Icon: Download, label: t("record.export.csvButton"), onClick: onExportCsv, disabled: searchedRecordsCount === 0 },
	];

	return (
		<div className="mb-5 flex flex-col gap-2.5">
			<Panel padding="sm" className="flex flex-col gap-2.5">
				{/* Row 1: date presets + deck quick filter + actions */}
				<div className="flex items-center gap-2 flex-wrap">
					<div className="flex items-center gap-1.5 flex-wrap">
						{[
							{ key: "all", label: t("record.filter.all") },
							{ key: "7d", label: t("record.filter.last7") },
							{ key: "30d", label: t("record.filter.last30") },
							{ key: "custom", label: t("record.filter.custom") },
						].map(({ key, label }) => (
							<button
								key={key}
								type="button"
								onClick={() => onApplyPreset(key)}
								className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors ${
									datePreset === key
										? "bg-[var(--accent)] text-[var(--accent-fg)]"
										: "border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
								}`}>
								{label}
							</button>
						))}
					</div>

					{deckOptions.length > 0 && (
						<select
							value={deckSelectValue}
							onChange={handleDeckSelect}
							aria-label={t("record.stats.deckFilterLabel")}
							className="h-[30px] max-w-[200px] sm:max-w-[240px] rounded-full border border-[var(--border)] bg-[var(--surface-solid)] px-3 text-[11px] font-bold text-[var(--text)] focus:outline-none focus:border-[var(--accent)] transition-colors">
							<option value="">{t("record.filter.allDecks")}</option>
							{deckOptions.map((d) => {
								const val = `${d.rawSeries}${DECK_SEP}${d.rawDeck}`;
								return (
									<option key={val} value={val}>
										{`${formatSeries(d.rawSeries || "") || t("record.display.unknownSeries")} / ${d.rawDeck || t("record.display.unknownDeck")} (${d.total})`}
									</option>
								);
							})}
						</select>
					)}

					<div className="ml-auto flex items-center gap-1.5">
						<button
							type="button"
							onClick={onRefresh}
							title={t("record.form.refreshButton")}
							aria-label={t("record.form.refreshButton")}
							className="p-1.5 rounded-full border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)] transition-colors">
							<RotateCcw size={14} />
						</button>
						<button
							ref={menuBtnRef}
							type="button"
							onClick={() => setMenuOpen((v) => !v)}
							className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-bold transition-colors ${
								menuOpen
									? "bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]"
									: "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
							}`}>
							<SlidersHorizontal size={13} />
							<span className="hidden sm:inline">{t("record.filter.manageExport")}</span>
						</button>
						<PortalDropdown
							anchorRef={menuBtnRef}
							open={menuOpen}
							onClose={() => setMenuOpen(false)}
							matchWidth={false}>
							<div className="min-w-[176px] py-1">
								{menuItems.map(({ key, Icon, label, onClick, disabled }) => (
									<button
										key={key}
										type="button"
										disabled={disabled}
										onClick={() => {
											setMenuOpen(false);
											onClick();
										}}
										className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-xs font-bold text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
										<Icon size={14} className="shrink-0 text-[var(--accent)]" />
										<span className="truncate">{label}</span>
									</button>
								))}
							</div>
						</PortalDropdown>
					</div>
				</div>

				{/* Custom date range picker */}
				{datePreset === "custom" && (
					<Suspense fallback={<div className="h-[38px] rounded-xl border border-[var(--border)]" />}>
						<DateRangePicker
							startDate={startDate}
							endDate={endDate}
							onStartChange={onStartDateChange}
							onEndChange={onEndDateChange}
							t={t}
						/>
					</Suspense>
				)}

				{/* Row 2: search input */}
				<div className="relative">
					<Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
					<input
						value={searchQuery}
						onChange={(e) => onSearchChange(e.target.value)}
						placeholder={t("record.search.placeholder")}
						className="w-full bg-[var(--surface-solid)]/60 border border-[var(--border)] rounded-xl pl-9 pr-8 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
					/>
					{searchQuery && (
						<button
							type="button"
							onClick={() => onSearchChange("")}
							aria-label={t("record.form.clearField")}
							className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
							<XIcon size={13} />
						</button>
					)}
				</div>

				{/* Optional tag filter pills */}
				{tags.length > 0 && (
					<div className="flex flex-wrap gap-1.5">
						{tags.map((tag) => (
							<button
								key={tag}
								type="button"
								onClick={() => onTagFilterChange(tagFilter === tag ? null : tag)}
								className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
									tagFilter === tag
										? "bg-[var(--accent)] text-[var(--accent-fg)]"
										: "border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
								}`}>
								{tag}
							</button>
						))}
					</div>
				)}
			</Panel>

			<ActiveFilters
				items={activeFilters}
				totalLabel={t("record.filter.matchCount", { count: matchCount })}
				clearAllLabel={t("record.filter.clearAll")}
				onClearAll={onClearAllFilters}
			/>
		</div>
	);
}

RecordFilterBar.propTypes = {
	datePreset: PropTypes.string.isRequired,
	onApplyPreset: PropTypes.func.isRequired,
	startDate: PropTypes.instanceOf(Date),
	endDate: PropTypes.instanceOf(Date),
	onStartDateChange: PropTypes.func.isRequired,
	onEndDateChange: PropTypes.func.isRequired,
	deckFilter: PropTypes.shape({ series: PropTypes.string, deck: PropTypes.string }),
	onDeckFilterChange: PropTypes.func.isRequired,
	deckOptions: PropTypes.arrayOf(PropTypes.shape({
		rawSeries: PropTypes.string,
		rawDeck: PropTypes.string,
		total: PropTypes.number,
	})).isRequired,
	formatSeries: PropTypes.func.isRequired,
	searchQuery: PropTypes.string.isRequired,
	onSearchChange: PropTypes.func.isRequired,
	tags: PropTypes.arrayOf(PropTypes.string).isRequired,
	tagFilter: PropTypes.string,
	onTagFilterChange: PropTypes.func.isRequired,
	activeFilters: PropTypes.arrayOf(PropTypes.object).isRequired,
	onClearAllFilters: PropTypes.func.isRequired,
	matchCount: PropTypes.number.isRequired,
	searchedRecordsCount: PropTypes.number.isRequired,
	onRefresh: PropTypes.func.isRequired,
	onOpenTagsModal: PropTypes.func.isRequired,
	onOpenRename: PropTypes.func.isRequired,
	onOpenExport: PropTypes.func.isRequired,
	onExportCsv: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};
