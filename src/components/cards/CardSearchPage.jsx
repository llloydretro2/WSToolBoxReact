import React, { useMemo } from "react";
import PropTypes from "prop-types";
import { Search, ChevronDown, ChevronUp, SlidersHorizontal, RotateCcw } from "lucide-react";
import { useLocale } from "../../contexts/LocaleContext";
import { useCardSearch } from "../../hooks/useCardSearch.js";
import CardImage from "./CardImage.jsx";
import PaginationBar from "./PaginationBar.jsx";
import CardDetailModal from "./CardDetailModal.jsx";
import { FilterCombobox, TriggerCombobox, NeoCombobox, RangeSelect } from "./FilterControls.jsx";

export default function CardSearchPage({
	titleKey,
	subtitleKey,
	endpoint,
	optionsSource,
	neostandardMap,
	neostandardTranslations,
	optionsLoading,
	bilingual,
	soulParam,
	colorOptions,
	sideOptions,
	cardTypes,
	cardTypeLocalePrefix,
	effectLabelKey,
	footerNoteKey,
}) {
	const { t } = useLocale();
	const neostandardKeys = useMemo(() => Object.keys(neostandardMap).sort(), [neostandardMap]);

	const {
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
	} = useCardSearch({ endpoint, optionsSource, neostandardMap, soulParam });

	const labelClass = (active) =>
		`text-[10px] font-black tracking-widest uppercase mb-1 flex items-center gap-1.5 transition-colors ${
			active ? "text-[var(--accent)]" : "text-[var(--text-secondary)]"
		}`;
	const dotClass = (active) =>
		`w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0 ${!active ? "invisible" : ""}`;

	return (
		<div className="max-w-5xl mx-auto px-4 sm:px-6 pb-8 sm:py-10">
			{/* Title */}
			<div className="mb-6">
				<h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text)] leading-none mb-1">
					{t(titleKey)}
				</h1>
				<p className="text-sm text-[var(--text-secondary)]">{t(subtitleKey)}</p>
			</div>

			{/* ── Filter panel ────────────────────────────────────────────── */}
			<div className="border border-[var(--border)] rounded-2xl overflow-hidden bg-[var(--surface)] backdrop-blur-md mb-5">
				<button
					onClick={() => setFiltersOpen((o) => !o)}
					className="w-full px-5 py-3.5 flex items-center justify-between text-left">
					<div className="flex items-center gap-2">
						<SlidersHorizontal size={14} className="text-[var(--accent)]" />
						<span className="text-[11px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
							{t("enCardList.filters")}
						</span>
						{activeCount > 0 && (
							<span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent)] text-[var(--accent-fg)]">
								{activeCount}
							</span>
						)}
					</div>
					<ChevronDown
						size={14}
						className={`text-[var(--text-muted)] transition-transform duration-200 ${filtersOpen ? "rotate-180" : ""}`}
					/>
				</button>

				<div className={`grid transition-all duration-300 ease-in-out ${filtersOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
					<div className="overflow-hidden">
						<div className="px-5 pb-5 border-t border-[var(--border)] pt-4 flex flex-col gap-3">
							{/* Search */}
							<div>
								<label className={labelClass(draft.search)}>
									<span className={dotClass(draft.search)} />
									{t("enCardList.search")}
								</label>
								<div className="relative">
									<Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
									<input
										value={draft.search}
										onChange={(e) => setDraft((p) => ({ ...p, search: e.target.value }))}
										onKeyDown={(e) => e.key === "Enter" && handleSearch()}
										placeholder={t("enCardList.searchPlaceholder")}
										className="w-full bg-transparent border border-[var(--border)] rounded-lg pl-8 pr-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
									/>
								</div>
							</div>

							{/* Neostandard + Series Number */}
							<div className="grid grid-cols-2 gap-3">
								<div>
									<label className={labelClass(draftNeostandard)}>
										<span className={dotClass(draftNeostandard)} />
										{t("enCardList.series")}
									</label>
									{bilingual ? (
										<NeoCombobox
											value={draftNeostandard}
											onChange={setDraftNeostandard}
											jpMap={neostandardMap}
											cnMap={neostandardTranslations}
										/>
									) : (
										<FilterCombobox
											value={draftNeostandard}
											onChange={(v) => setDraftNeostandard(v ?? "")}
											options={neostandardKeys}
											placeholder={t("enCardList.seriesPlaceholder")}
										/>
									)}
								</div>
								<div>
									<label className={labelClass(draft.series_number)}>
										<span className={dotClass(draft.series_number)} />
										{t("enCardList.seriesNumber")}
									</label>
									<FilterCombobox
										value={draft.series_number}
										onChange={(v) => setDraft((p) => ({ ...p, series_number: v ?? "" }))}
										options={seriesOptions}
										placeholder={t("enCardList.seriesCodePlaceholder")}
									/>
								</div>
							</div>

							{/* Product */}
							<div>
								<label className={labelClass(draft.product_name)}>
									<span className={dotClass(draft.product_name)} />
									{t("enCardList.product")}
								</label>
								<FilterCombobox
									value={draft.product_name}
									onChange={(v) => setDraft((p) => ({ ...p, product_name: v ?? "" }))}
									options={productOptions}
									placeholder={t("enCardList.productPlaceholder")}
								/>
							</div>

							{/* Trigger + Rarity */}
							<div className="grid grid-cols-2 gap-3">
								<div>
									<label className={labelClass(draft.trigger)}>
										<span className={dotClass(draft.trigger)} />
										{t("enCardList.trigger")}
									</label>
									<TriggerCombobox
										value={draft.trigger}
										onChange={(v) => setDraft((p) => ({ ...p, trigger: v ?? "" }))}
										options={triggerOptions}
									/>
								</div>
								<div>
									<label className={labelClass(draft.rarity)}>
										<span className={dotClass(draft.rarity)} />
										{t("enCardList.rarity")}
									</label>
									<FilterCombobox
										value={draft.rarity}
										onChange={(v) => setDraft((p) => ({ ...p, rarity: v ?? "" }))}
										options={rarityOptions}
										placeholder={t("enCardList.rarityPlaceholder")}
									/>
								</div>
							</div>

							{/* Card Type + Soul + Color + Side */}
							<div className="flex flex-wrap items-start gap-x-6 gap-y-3">
								<div>
									<p className={`${labelClass(draft.card_type)} mb-1.5`}>
										<span className={dotClass(draft.card_type)} />
										{t("enCardList.cardType")}
									</p>
									<div className="flex gap-1.5">
										{cardTypes.map((type) => (
											<button
												key={type}
												onClick={() => setDraft((p) => ({ ...p, card_type: p.card_type === type ? "" : type }))}
												className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-all ${
													draft.card_type === type
														? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
														: "border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
												}`}>
												{t(`${cardTypeLocalePrefix}.${type}`) || type}
											</button>
										))}
									</div>
								</div>
								<div>
									<p className={`${labelClass(draftSoul)} mb-1.5`}>
										<span className={dotClass(draftSoul)} />
										{t("enCardList.soul")}
									</p>
									<button
										onClick={() => setDraftSoul((s) => !s)}
										className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-all ${
											draftSoul
												? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
												: "border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
										}`}>
										{t("enCardList.hasSoul")}
									</button>
								</div>
								<div>
									<p className={`${labelClass(draft.color)} mb-1.5`}>
										<span className={dotClass(draft.color)} />
										{t("enCardList.color")}
									</p>
									<div className="flex gap-2">
										{colorOptions.map(({ value, label, dot }) => (
											<button
												key={value}
												title={t(`pages.cardList.colors.${value}`) || label}
												onClick={() => setDraft((p) => ({ ...p, color: p.color === value ? "" : value }))}
												className={`w-7 h-7 rounded-full border-2 border-solid border-[var(--border)] flex items-center justify-center transition-all ${
													draft.color === value
														? `${dot} scale-110 shadow-sm text-black`
														: "bg-[var(--surface-solid)] text-[var(--text)] opacity-70 hover:opacity-100 hover:scale-105"
												}`}>
												<span className="text-[9px] font-black">
													{(t(`pages.cardList.colors.${value}`) || label)[0]}
												</span>
											</button>
										))}
									</div>
								</div>
								<div>
									<p className={`${labelClass(draft.side)} mb-1.5`}>
										<span className={dotClass(draft.side)} />
										{t("enCardList.side")}
									</p>
									<div className="inline-flex border border-[var(--border)] rounded-lg overflow-hidden">
										{sideOptions.map(({ value, label }) => (
											<button
												key={value}
												onClick={() => setDraft((p) => ({ ...p, side: value }))}
												className={`px-3 py-1.5 text-xs font-bold border-r border-[var(--border)] last:border-r-0 transition-colors ${
													draft.side === value
														? "bg-[var(--accent)] text-[var(--accent-fg)]"
														: "bg-transparent text-[var(--text)] hover:bg-[var(--surface-tint)]"
												}`}>
												{label}
											</button>
										))}
									</div>
								</div>
							</div>

							{/* Level / Cost / Power ranges */}
							{[
								{
									label: t("enCardList.statLevel"),
									content: validLevels.length > 0 ? (
										<RangeSelect value={levelRange} options={validLevels} onChange={setLevelRange} />
									) : null,
									isModified: levelRange[0] > 0 || levelRange[1] < maxLevel,
									onReset: () => setLevelRange([0, maxLevel]),
								},
								{
									label: t("enCardList.statCost"),
									content: validCosts.length > 0 ? (
										<RangeSelect value={costRange} options={validCosts} onChange={setCostRange} />
									) : null,
									isModified: costRange[0] > 0 || costRange[1] < maxCost,
									onReset: () => setCostRange([0, maxCost]),
								},
								{
									label: t("enCardList.statPower"),
									content: validPowers.length > 0 && powerRange !== null ? (
										<RangeSelect
											value={powerRange}
											options={validPowers}
											onChange={setPowerRange}
											formatOption={(v) => v.toLocaleString()}
										/>
									) : null,
									isModified:
										powerRange &&
										validPowers.length > 0 &&
										(powerRange[0] > validPowers[0] || powerRange[1] < validPowers[validPowers.length - 1]),
									onReset: () => setPowerRange([validPowers[0], validPowers[validPowers.length - 1]]),
								},
							].map(({ label, content, isModified, onReset }) => (
								<div key={label} className="flex items-center gap-4">
									<p className={`text-[10px] font-black tracking-wide uppercase w-12 shrink-0 flex items-center gap-1 transition-colors ${
										isModified ? "text-[var(--text-muted)]" : "text-[var(--text-secondary)]"
									}`}>
										<span className={dotClass(isModified)} />
										{label}
									</p>
									<div className="flex-1">
										{content ?? (
											<p className="text-xs text-[var(--text-muted)]">{t("enCardList.rangeLoading")}</p>
										)}
									</div>
									<button
										onClick={onReset}
										className={`text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors shrink-0 ${
											isModified ? "" : "opacity-0 pointer-events-none"
										}`}>
										<RotateCcw size={12} />
									</button>
								</div>
							))}

							{/* Buttons */}
							<div className="flex items-center justify-center gap-3 pt-2 border-t border-[var(--border)]">
								<button
									onClick={handleSearch}
									disabled={optionsLoading}
									className="px-8 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold hover:bg-[var(--accent-hover)] active:scale-95 transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed">
									{t("enCardList.searchButton")}
								</button>
								<button
									onClick={handleReset}
									className="px-8 py-2 rounded-xl bg-[var(--danger-tint)] text-[var(--danger-strong)] border border-[var(--danger)]/35 text-sm font-bold hover:bg-[var(--danger)] hover:text-white active:scale-95 transition-all shadow-sm">
									{t("enCardList.resetButton")}
								</button>
							</div>
						</div>
					</div>
				</div>
			</div>

			{/* Results bar */}
			{hasSearched && (
				<div className="flex items-center justify-between mb-4 px-1">
					<span className="text-sm text-[var(--text-secondary)]">
						{loading
							? t("enCardList.loading")
							: t("enCardList.results", { total, page, totalPages: totalPages || 1 })}
					</span>
				</div>
			)}

			{/* Card grid */}
			{loading ? (
				<div className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-3">
					{Array.from({ length: 15 }).map((_, i) => (
						<div key={i} className="flex flex-col overflow-hidden rounded-xl border border-[var(--border)] shadow-sm">
							<div className="w-full bg-[var(--surface-tint)] animate-pulse" style={{ aspectRatio: "5/7" }} />
							<div className="px-2 py-1.5 bg-[var(--surface-solid)] flex flex-col gap-1">
								<div className="h-2.5 rounded bg-[var(--surface-tint)] animate-pulse w-3/4" />
								<div className="h-2 rounded bg-[var(--surface-tint)] animate-pulse w-1/3" />
							</div>
						</div>
					))}
				</div>
			) : fetchError ? (
				<div className="text-center py-16 border border-[var(--border)] rounded-2xl bg-[var(--surface)] backdrop-blur-md">
					<p className="text-base font-bold text-[var(--text)] mb-1">{t("enCardList.errorTitle")}</p>
					<p className="text-sm text-[var(--text-secondary)]">{t("enCardList.errorHint")}</p>
				</div>
			) : hasSearched && cards.length === 0 ? (
				<div className="text-center py-16 border border-[var(--border)] rounded-2xl bg-[var(--surface)] backdrop-blur-md">
					<p className="text-base font-bold text-[var(--text)] mb-1">{t("enCardList.noResults")}</p>
					<p className="text-sm text-[var(--text-secondary)]">{t("enCardList.noResultsHint")}</p>
				</div>
			) : hasSearched ? (
				<div className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-3">
					{cardGroups.map(({ key, variants }) => {
						const idx = variantIdx[key] ?? 0;
						const card = variants[idx];
						return (
							<div
								key={key}
								onClick={() => setSelectedCard(card)}
								className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border)] shadow-md hover:shadow-xl hover:border-[var(--border-strong)] hover:-translate-y-1 transition-all duration-200 cursor-pointer">
								<CardImage src={card.image_url} alt={card.name} className="w-full" />
								<div className="px-2 py-1.5 bg-[var(--surface-solid)] flex flex-col gap-0.5">
									<p className="text-[10px] font-bold text-[var(--text)] leading-tight line-clamp-1">{card.name}</p>
									{bilingual && card.zh_name && (
										<p className="text-[9px] text-[var(--text-muted)] leading-tight line-clamp-1">{card.zh_name}</p>
									)}
									{variants.length > 1 ? (
										<div className="flex flex-wrap gap-0.5 mt-0.5">
											{variants.map((v, i) => (
												<button
													key={v.cardno ?? i}
													onClick={(e) => {
														e.stopPropagation();
														selectVariant(key, i);
													}}
													className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full transition-colors ${
														i === idx
															? "bg-[var(--accent)] text-[var(--accent-fg)]"
															: "bg-[var(--surface-tint)] text-[var(--text-muted)] hover:bg-[var(--border)]"
													}`}>
													{v.rarity ?? "?"}
												</button>
											))}
										</div>
									) : (
										card.rarity && (
											<span className="text-[9px] text-[var(--text-muted)]">{card.rarity}</span>
										)
									)}
								</div>
							</div>
						);
					})}
				</div>
			) : null}

			{/* Pagination */}
			{hasSearched && totalPages > 1 && !loading && (
				<PaginationBar page={page} totalPages={totalPages} onPageChange={handlePageChange} />
			)}

			{/* Optional footer attribution */}
			{footerNoteKey && (
				<p className="mt-6 text-center text-[11px] text-[var(--text-muted)]">
					{t(footerNoteKey)}
				</p>
			)}

			{/* Scroll to top */}
			{hasSearched && cards.length > 0 && !loading && (
				<button
					onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
					className="fixed bottom-6 right-6 z-[var(--z-nav)] w-10 h-10 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] shadow-lg flex items-center justify-center hover:bg-[var(--accent-hover)] hover:scale-110 active:scale-95 transition-all">
					<ChevronUp size={18} />
				</button>
			)}

			{/* Card detail modal */}
			{selectedCard && (
				<CardDetailModal
					card={selectedCard}
					onClose={() => setSelectedCard(null)}
					onRelatedCardClick={handleRelatedCardClick}
					bilingual={bilingual}
					colorOptions={colorOptions}
					sideOptions={sideOptions}
					cardTypeLocalePrefix={cardTypeLocalePrefix}
					effectLabelKey={effectLabelKey}
				/>
			)}
		</div>
	);
}

CardSearchPage.propTypes = {
	titleKey: PropTypes.string.isRequired,
	subtitleKey: PropTypes.string.isRequired,
	endpoint: PropTypes.string.isRequired,
	optionsSource: PropTypes.object.isRequired,
	neostandardMap: PropTypes.object.isRequired,
	neostandardTranslations: PropTypes.object,
	optionsLoading: PropTypes.bool,
	bilingual: PropTypes.bool,
	soulParam: PropTypes.string.isRequired,
	colorOptions: PropTypes.arrayOf(PropTypes.object).isRequired,
	sideOptions: PropTypes.arrayOf(PropTypes.object).isRequired,
	cardTypes: PropTypes.arrayOf(PropTypes.string).isRequired,
	cardTypeLocalePrefix: PropTypes.string.isRequired,
	effectLabelKey: PropTypes.string.isRequired,
	footerNoteKey: PropTypes.string,
};
