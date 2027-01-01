import React, { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { ChevronDown, RotateCcw, Sparkles } from "lucide-react";
import { useLocale } from "../../contexts/LocaleContext";
import { TIER, getTierMeta } from "../../utils/wsSimulator/rarityTiers.js";
import { HoloCard, RarityBadge } from "./RarityEffects.jsx";

export default function PullSummary({ result, onSelectCard, onOpenAgain, onReset }) {
	const { t } = useLocale();
	const [viewMode, setViewMode] = useState("rarity");
	const [packDetailOpen, setPackDetailOpen] = useState(false);

	const spotlightCards = useMemo(() => {
		if (!result) return [];
		if (result.hits.length > 0) return result.hits;
		return result.allCards.filter((c) => c._tier >= TIER.DOUBLE_RARE).sort((a, b) => b._tier - a._tier);
	}, [result]);

	const tierStats = useMemo(() => {
		const counts = [0, 0, 0, 0, 0, 0];
		for (const c of result?.allCards || []) {
			counts[c._tier]++;
		}
		return counts;
	}, [result]);

	const byRarityGroups = useMemo(() => {
		const map = {};
		for (const c of result?.allCards || []) {
			const r = c.rarity || "—";
			if (!map[r]) map[r] = { rarity: r, tier: c._tier, cards: [] };
			map[r].cards.push(c);
			if (c._tier > map[r].tier) map[r].tier = c._tier;
		}
		return Object.values(map).sort((a, b) => {
			if (b.tier !== a.tier) return b.tier - a.tier;
			return a.rarity.localeCompare(b.rarity);
		});
	}, [result]);

	if (!result) return null;

	return (
		<div className="flex flex-col gap-5">
			{/* Hits Spotlight Hero */}
			<div className="rounded-2xl overflow-hidden shadow-xl border border-amber-300/40 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white p-5 sm:p-6">
				<div className="flex flex-wrap items-center justify-between gap-3 mb-4">
					<div>
						<p className="text-[10px] font-black tracking-[0.25em] uppercase text-amber-300 flex items-center gap-1.5 mb-1">
							<Sparkles size={12} />
							{t("simulator.summary.hitsSpotlight")}
						</p>
						<p className="text-xs text-white/75">
							{t("simulator.summary.statsLine", {
								packs: result.allPacks.length,
								cards: result.allCards.length,
							})}
						</p>
					</div>
					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={onOpenAgain}
							className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 text-xs font-black hover:brightness-110 active:scale-95 transition-all">
							<RotateCcw size={13} />
							{t("simulator.summary.openAgain")}
						</button>
						<button
							type="button"
							onClick={onReset}
							className="px-3.5 py-2 rounded-xl border border-white/25 text-white/80 text-xs font-bold hover:bg-white/10 transition-colors">
							{t("pages.simulator.clearResults")}
						</button>
					</div>
				</div>

				{/* Tier Breakdown Pills */}
				<div className="flex flex-wrap gap-2 mb-5">
					{[TIER.CHASE, TIER.SIGNATURE, TIER.FOIL, TIER.DOUBLE_RARE, TIER.RARE].map((tier) => {
						if (tierStats[tier] === 0) return null;
						const meta = getTierMeta(tier);
						return (
							<div
								key={tier}
								className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold">
								<span
									className="w-2 h-2 rounded-full"
									style={{ backgroundColor: meta.primary }}
								/>
								<span>{t(meta.labelKey)}</span>
								<span className="font-black text-amber-300">×{tierStats[tier]}</span>
							</div>
						);
					})}
				</div>

				{spotlightCards.length > 0 ? (
					<div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
						{spotlightCards.map((card) => (
							<div key={card._uid} className="flex flex-col gap-1.5">
								<HoloCard
									card={card}
									tier={card._tier}
									onClick={() => onSelectCard(card)}
									showBadge
								/>
								<p className="text-[10px] font-bold text-white/85 text-center truncate">
									{card.name}
								</p>
							</div>
						))}
					</div>
				) : (
					<p className="text-sm text-white/60 text-center py-6">
						{t("simulator.summary.noHits")}
					</p>
				)}
			</div>

			{/* Full Pulls Switcher */}
			<div className="border border-[var(--border)] rounded-2xl p-5 bg-white/75 backdrop-blur-md">
				<div className="flex items-center justify-between gap-3 mb-4">
					<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
						{t("pages.simulator.rarityDisplay")}
					</span>
					<div className="inline-flex border border-[var(--border)] rounded-lg overflow-hidden">
						{[
							{ key: "rarity", label: t("simulator.summary.byRarity") },
							{ key: "pack", label: t("simulator.summary.byPack") },
						].map((tab) => (
							<button
								key={tab.key}
								type="button"
								onClick={() => setViewMode(tab.key)}
								className={`px-3 py-1 text-[10px] font-bold border-r border-[var(--border)] last:border-r-0 transition-colors ${
									viewMode === tab.key
										? "bg-[var(--text)] text-[var(--background)]"
										: "text-[var(--text)] hover:bg-[var(--card-background)]"
								}`}>
								{tab.label}
							</button>
						))}
					</div>
				</div>

				{viewMode === "rarity" ? (
					<div className="flex flex-col gap-5">
						{byRarityGroups.map(({ rarity, tier, cards }) => {
							const grouped = Object.values(
								cards.reduce((acc, c) => {
									if (!acc[c.cardno]) acc[c.cardno] = { card: c, count: 0 };
									acc[c.cardno].count++;
									return acc;
								}, {})
							);
							return (
								<div key={rarity}>
									<div className="flex items-center gap-2 mb-2.5">
										<RarityBadge rarity={rarity} tier={tier} size="md" />
										<span className="text-xs font-bold text-[var(--text-muted)]">
											×{cards.length}
										</span>
									</div>
									<div className="flex flex-wrap gap-2">
										{grouped.map(({ card, count }) => (
											<div
												key={card.cardno}
												onClick={() => onSelectCard(card)}
												className="relative w-20 sm:w-24 cursor-pointer rounded-lg overflow-hidden shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all">
												<HoloCard card={card} tier={card._tier} />
												{count > 1 && (
													<div className="absolute bottom-1 right-1 px-1.5 h-5 rounded-full bg-slate-950/85 text-white text-[10px] font-black flex items-center justify-center border border-white/25">
														×{count}
													</div>
												)}
											</div>
										))}
									</div>
								</div>
							);
						})}
					</div>
				) : (
					<div>
						<button
							type="button"
							onClick={() => setPackDetailOpen((v) => !v)}
							className="w-full flex items-center justify-between py-2 mb-2 text-xs font-bold text-[var(--text-secondary)]">
							<span>
								{t("pages.simulator.detailedResults")}
								{t("simulator.packCountSuffix").replace("{{count}}", result.allPacks.length)}
							</span>
							<ChevronDown
								size={14}
								className={`transition-transform duration-200 ${packDetailOpen ? "rotate-180" : ""}`}
							/>
						</button>
						<div className="flex flex-col gap-3">
							{(packDetailOpen ? result.allPacks : result.allPacks.slice(0, 6)).map((pack, idx) => {
								const meta = getTierMeta(pack.maxTier);
								return (
									<div
										key={`${pack.boxIndex}-${pack.packIndex}`}
										className="border border-[var(--border)] rounded-xl p-3 bg-white/70">
										<div className="flex items-center justify-between mb-2">
											<p className="text-xs font-black text-[var(--text)]">
												{t("pages.simulator.packNumber", { number: idx + 1 })}
											</p>
											{pack.maxTier >= TIER.DOUBLE_RARE && (
												<RarityBadge rarity={pack.maxRarity} tier={pack.maxTier} size="sm" />
											)}
											{pack.maxTier < TIER.DOUBLE_RARE && (
												<span className="w-2 h-2 rounded-full" style={{ backgroundColor: meta.primary }} />
											)}
										</div>
										<div className="flex flex-wrap gap-1.5">
											{pack.cards.map((card) => (
												<div
													key={card._uid}
													onClick={() => onSelectCard(card)}
													className="w-16 cursor-pointer rounded-lg overflow-hidden hover:scale-105 transition-transform">
													<HoloCard card={card} tier={card._tier} />
												</div>
											))}
										</div>
									</div>
								);
							})}
							{!packDetailOpen && result.allPacks.length > 6 && (
								<button
									type="button"
									onClick={() => setPackDetailOpen(true)}
									className="text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text)] py-2">
									{t("simulator.summary.showAllPacks", { count: result.allPacks.length })}
								</button>
							)}
						</div>
					</div>
				)}
			</div>
		</div>
	);
}

PullSummary.propTypes = {
	result: PropTypes.object,
	onSelectCard: PropTypes.func.isRequired,
	onOpenAgain: PropTypes.func.isRequired,
	onReset: PropTypes.func.isRequired,
};
