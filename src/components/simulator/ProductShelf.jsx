import React, { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useLocale } from "../../contexts/LocaleContext";
import { Panel, SegmentedControl, SectionEyebrow } from "../ui";
import ProductBoxArt from "./ProductBoxArt.jsx";

const PAGE_SIZE = 16;

function inferQuickCategory(name, catalogEntry) {
	if (catalogEntry?.cat) return catalogEntry.cat;
	if (/プレミアムブースター|Premium Booster/i.test(name)) return "premium";
	if (/エクストラブースター|Extra Booster/i.test(name)) return "extra";
	return "booster";
}

export default function ProductShelf({
	lang,
	onLangChange,
	products,
	catalogByLang,
	translationMap,
	selectedProduct,
	onSelectProduct,
}) {
	const { t } = useLocale();
	const [query, setQuery] = useState("");
	const [catFilter, setCatFilter] = useState("all"); // all | booster | extra | premium
	const [sortBy, setSortBy] = useState("newest"); // newest | name
	const [page, setPage] = useState(1);

	// Reset paging when filters/lang change
	useEffect(() => {
		setPage(1);
	}, [lang, query, catFilter, sortBy]);

	// Build JP->ZH searchable aliases from OptionsContext translationMap
	const jpAliases = useMemo(() => {
		const map = translationMap?.neostandard || {};
		return Object.entries(map).map(([jp, zh]) => ({
			jpLow: String(jp || "").toLowerCase(),
			zhLow: String(zh || "").toLowerCase(),
		}));
	}, [translationMap?.neostandard]);

	const items = useMemo(() => {
		const q = query.trim().toLowerCase();
		// If searching in Chinese/alias on JP tab, collect matching JP series keys
		let matchedJpHints = [];
		if (q && lang === "jp" && jpAliases.length > 0) {
			matchedJpHints = jpAliases
				.filter((a) => a.zhLow.includes(q) || a.jpLow.includes(q))
				.map((a) => a.jpLow)
				.filter((k) => k.length >= 2);
		}

		const enriched = products
			.map((name) => {
				const entry = catalogByLang?.[name] || null;
				const cat = inferQuickCategory(name, entry);
				const date = entry?.date || "";
				const img = entry?.img || "";
				return { name, cat, date, img };
			})
			.filter((item) => {
				if (catFilter !== "all" && item.cat !== catFilter) return false;
				if (!q) return true;
				const low = item.name.toLowerCase();
				if (low.includes(q)) return true;
				if (matchedJpHints.length > 0) {
					return matchedJpHints.some((hint) => low.includes(hint));
				}
				return false;
			});

		enriched.sort((a, b) => {
			if (sortBy === "newest") {
				if (a.date && b.date && a.date !== b.date) return b.date.localeCompare(a.date);
				if (a.date && !b.date) return -1;
				if (!a.date && b.date) return 1;
				// Items with real cover images float ahead of undated emblem-only items
				if (a.img && !b.img) return -1;
				if (!a.img && b.img) return 1;
			}
			return a.name.localeCompare(b.name);
		});

		return enriched;
	}, [products, catalogByLang, lang, jpAliases, query, catFilter, sortBy]);

	const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
	const safePage = Math.min(page, totalPages);
	const pageItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

	const catBadgeLabel = (cat) => {
		if (cat === "premium") return t("simulator.shelf.catPremium");
		if (cat === "extra") return t("simulator.shelf.catExtra");
		return t("simulator.shelf.catBooster");
	};

	const catBadgeStyle = (cat) => {
		if (cat === "premium") return "bg-amber-400/95 text-slate-950 border-amber-300/60";
		if (cat === "extra") return "bg-indigo-500/95 text-white border-indigo-400/60";
		return "bg-emerald-600/95 text-white border-emerald-400/60";
	};

	return (
		<Panel variant="surface" padding="md">
			{/* Top row: Title + JP/EN/CN switcher */}
			<div className="flex flex-wrap items-center justify-between gap-3 mb-4">
				<div>
					<SectionEyebrow className="block">
						{t("simulator.shelf.title")}
					</SectionEyebrow>
					<p className="text-xs text-[var(--text-muted)]">
						{t("simulator.shelf.showingCount", { count: items.length, total: products.length })}
					</p>
				</div>
				<SegmentedControl
					size="md"
					value={lang}
					onChange={onLangChange}
					options={["jp", "en", "cn"].map((l) => ({ value: l, label: l.toUpperCase() }))}
					ariaLabel={t("simulator.shelf.title")}
				/>
			</div>

			{/* Search + Filters + Sort */}
			<div className="flex flex-col gap-3 mb-4">
				<div className="relative">
					<Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
					<input
						type="text"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						placeholder={t("simulator.shelf.searchPlaceholder")}
						className="w-full bg-[var(--surface-solid)] border border-[var(--border)] rounded-xl pl-10 pr-9 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
					/>
					{query && (
						<button
							type="button"
							onClick={() => setQuery("")}
							className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]">
							<X size={15} />
						</button>
					)}
				</div>

				<div className="flex flex-wrap items-center justify-between gap-2">
					{/* Category pills */}
					<div className="flex flex-wrap gap-1.5">
						{[
							{ key: "all", label: t("simulator.shelf.catAll") },
							{ key: "booster", label: t("simulator.shelf.catBooster") },
							{ key: "extra", label: t("simulator.shelf.catExtra") },
							{ key: "premium", label: t("simulator.shelf.catPremium") },
						].map((pill) => (
							<button
								key={pill.key}
								type="button"
								onClick={() => setCatFilter(pill.key)}
								className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
									catFilter === pill.key
										? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
										: "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
								}`}>
								{pill.label}
							</button>
						))}
					</div>

					{/* Sort toggle */}
					<SegmentedControl
						size="sm"
						value={sortBy}
						onChange={setSortBy}
						options={[
							{ value: "newest", label: t("simulator.shelf.sortNewest") },
							{ value: "name", label: t("simulator.shelf.sortName") },
						]}
					/>
				</div>
			</div>

			{/* Product Grid */}
			{pageItems.length === 0 ? (
				<div className="py-12 text-center border border-dashed border-[var(--border)] rounded-xl">
					<p className="text-sm font-bold text-[var(--text-secondary)] mb-1">
						{t("simulator.shelf.empty")}
					</p>
					{query && (
						<button
							type="button"
							onClick={() => {
								setQuery("");
								setCatFilter("all");
							}}
							className="mt-2 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text)] underline">
							{t("simulator.shelf.clearSearch")}
						</button>
					)}
				</div>
			) : (
				<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
					{pageItems.map((item) => {
						const active = item.name === selectedProduct;
						const ym = item.date ? item.date.slice(0, 7) : "";
						return (
							<button
								key={item.name}
								type="button"
								onClick={() => onSelectProduct(item.name)}
								className={`group text-left flex flex-col rounded-xl overflow-hidden border transition-all bg-[var(--surface-solid)] hover:-translate-y-1 hover:shadow-lg ${
									active
										? "border-[var(--accent)] ring-2 ring-[var(--accent-soft)] shadow-md"
										: "border-[var(--border)] hover:border-[var(--border-strong)]"
								}`}>
								{/* Official Box Art Pedestal */}
								<div className="relative w-full aspect-[4/3] box-border bg-[var(--surface-tint)] flex items-center justify-center p-2.5 overflow-hidden">
									<ProductBoxArt
										imageUrl={item.img}
										productName={item.name}
										formatType={item.cat}
										variant="thumb"
										className="w-full h-full group-hover:scale-105 transition-transform duration-200"
									/>
									<div className="absolute top-1.5 inset-x-1.5 flex items-center justify-between gap-1 pointer-events-none max-w-full">
										<span
											className={`text-[9px] font-black px-1.5 py-0.5 rounded-full border shrink-0 ${catBadgeStyle(item.cat)}`}>
											{catBadgeLabel(item.cat)}
										</span>
										{ym && (
											<span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-slate-900/75 text-white shrink-0 whitespace-nowrap">
												{ym}
											</span>
										)}
									</div>
								</div>
								<div className="p-2.5 flex-1 flex items-center">
									<p className="text-xs font-bold text-[var(--text)] leading-snug line-clamp-2">
										{item.name}
									</p>
								</div>
							</button>
						);
					})}
				</div>
			)}

			{/* Pagination */}
			{totalPages > 1 && (
				<div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-center gap-3">
					<button
						type="button"
						disabled={safePage <= 1}
						onClick={() => setPage((p) => Math.max(1, p - 1))}
						className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--text)] hover:bg-[var(--surface-tint)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors">
						<ChevronLeft size={14} />
						{t("enCardList.prev")}
					</button>
					<span className="text-xs font-bold text-[var(--text-secondary)]">
						{safePage} / {totalPages}
					</span>
					<button
						type="button"
						disabled={safePage >= totalPages}
						onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
						className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-bold text-[var(--text)] hover:bg-[var(--surface-tint)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors">
						{t("enCardList.next")}
						<ChevronRight size={14} />
					</button>
				</div>
			)}
		</Panel>
	);
}

ProductShelf.propTypes = {
	lang: PropTypes.string.isRequired,
	onLangChange: PropTypes.func.isRequired,
	products: PropTypes.arrayOf(PropTypes.string).isRequired,
	catalogByLang: PropTypes.object,
	translationMap: PropTypes.object,
	selectedProduct: PropTypes.string,
	onSelectProduct: PropTypes.func.isRequired,
};
