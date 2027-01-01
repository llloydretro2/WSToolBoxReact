import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { X } from "lucide-react";
import { useLocale } from "../../contexts/LocaleContext";
import LazyImage from "../LazyImage.jsx";
import { TRIGGER_ICON_MAP } from "./constants.js";

export default function CardDetailModal({
	card,
	onClose,
	onRelatedCardClick,
	bilingual,
	colorOptions,
	sideOptions,
	cardTypeLocalePrefix,
	effectLabelKey,
}) {
	const { t, locale } = useLocale();
	const hasEn = bilingual && Boolean(card.en_name || card.en_effect || card.en_feature || card.en_flavor);
	const [showEn, setShowEn] = useState(locale === "en");

	useEffect(() => {
		setShowEn(locale === "en");
	}, [card.cardno, locale]);

	useEffect(() => {
		const handler = (e) => { if (e.key === "Escape") onClose(); };
		window.addEventListener("keydown", handler);
		return () => window.removeEventListener("keydown", handler);
	}, [onClose]);

	const colorMeta = colorOptions.find((c) => c.value === card.color);
	const sideLabel =
		sideOptions.find((o) => o.value === card.side)?.label ??
		(card.side === "w" ? "Weiß" : card.side === "s" ? "Schwarz" : card.side);

	return (
		<div
			className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center bg-black/50 backdrop-blur-sm p-4 pt-16 overflow-y-auto"
			onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
			<div className="w-full max-w-xl bg-[var(--surface-elevated)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden mb-8">
				{/* Header */}
				<div className="px-5 py-4 bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-between">
					<div className="min-w-0 flex-1">
						<p className="font-bold text-base truncate">{card.name}</p>
						{bilingual && card.zh_name && (
							<p className="text-xs opacity-85 truncate">{card.zh_name}</p>
						)}
						{hasEn && showEn && card.en_name && (
							<p className="text-xs opacity-80 truncate">{card.en_name}</p>
						)}
						<p className="text-xs opacity-75">{card.cardno}</p>
					</div>
					<div className="ml-3 shrink-0 flex items-center gap-2">
						{hasEn && (
							<button
								type="button"
								onClick={() => setShowEn((v) => !v)}
								className={`px-2 py-1 rounded-full text-[10px] font-bold transition-colors border ${
									showEn
										? "bg-[var(--accent-fg)] text-[var(--accent)] border-transparent"
										: "border-[var(--accent-fg)]/45 opacity-90 hover:opacity-100"
								}`}>
								{showEn ? t("enCardList.hideOfficialEn") : t("enCardList.showOfficialEn")}
							</button>
						)}
						<button onClick={onClose} className="opacity-75 hover:opacity-100 transition-opacity">
							<X size={18} />
						</button>
					</div>
				</div>

				<div className="p-5 flex flex-col gap-4">
					{/* Image + stats */}
					<div className="flex gap-4">
						<div className="shrink-0 w-36">
							<LazyImage
								src={card.image_url}
								alt={card.name}
								style={{
									height: "200px",
									minHeight: "200px",
									borderRadius: "8px",
									objectFit: "contain",
									backgroundColor: "transparent",
								}}
							/>
						</div>
						<div className="flex-1 flex flex-col gap-2 min-w-0">
							{/* Badges */}
							<div className="flex flex-wrap gap-1.5">
								{colorMeta && (
									<span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${colorMeta.pill}`}>
										{t(`pages.cardList.colors.${colorMeta.value}`) || colorMeta.label}
									</span>
								)}
								{card.side && (
									<span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--card-background)] text-[var(--text-muted)]">
										{sideLabel}
									</span>
								)}
								{card.rarity && (
									<span className="text-[10px] font-bold px-2 py-0.5 rounded-full border border-[var(--border)] text-[var(--text-secondary)]">
										{card.rarity}
									</span>
								)}
								{card.card_type && (
									<span className="text-[10px] font-bold px-2 py-0.5 rounded-full border border-[var(--border)] text-[var(--text-secondary)]">
										{t(`${cardTypeLocalePrefix}.${card.card_type}`) || card.card_type}
									</span>
								)}
							</div>
							{/* Stat grid */}
							<div className="grid grid-cols-2 gap-1.5">
								{[
									{ label: t("enCardList.statLevel"), value: card.level },
									{ label: t("enCardList.statCost"),  value: card.cost },
									{ label: t("enCardList.statPower"), value: card.power != null ? card.power.toLocaleString() : "—" },
									{ label: t("enCardList.statSoul"),  value: card.soul },
								].map(({ label, value }) => (
									<div key={label} className="border border-[var(--border)] rounded-lg p-2 bg-[var(--surface-tint)]">
										<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)]">{label}</p>
										<p className="text-sm font-bold text-[var(--text)]">{value ?? "—"}</p>
									</div>
								))}
							</div>
							{card.trigger?.length > 0 && (
								<div className="flex items-center gap-1.5">
									<span className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)]">
										{t("enCardList.labelTrigger")}
									</span>
									<div className="flex items-center gap-1.5">
										{card.trigger.map((trig) =>
											TRIGGER_ICON_MAP[trig] ? (
												<img key={trig} src={TRIGGER_ICON_MAP[trig]} alt={trig} title={trig} className="w-5 h-5 object-contain" />
											) : (
												<span key={trig} className="text-xs font-medium text-[var(--text)] capitalize">{trig}</span>
											)
										)}
									</div>
								</div>
							)}
							{card.feature && (
								<div>
									<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-0.5">
										{t("enCardList.labelTraits")}
									</p>
									<p className="text-xs text-[var(--text)]">{card.feature}</p>
									{bilingual && (card.zh_trait || card.zh_feature) && (
										<p className="text-xs text-[var(--text-muted)]">{card.zh_trait || card.zh_feature}</p>
									)}
									{hasEn && showEn && card.en_feature && (
										<p className="text-xs text-[var(--text-secondary)] mt-0.5">{card.en_feature}</p>
									)}
								</div>
							)}
						</div>
					</div>

					{/* Expansion / series */}
					{(bilingual
						? card.series_number || card.series || card.product_name
						: card.product_name) && (
						<div>
							<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-0.5">
								{t("enCardList.labelExpansion")}
							</p>
							{bilingual && (card.series_number || card.series) && (
								<p className="text-xs text-[var(--text-secondary)]">
									{[card.series_number, card.series].filter(Boolean).join(" · ")}
								</p>
							)}
							{card.product_name && (
								<p className="text-sm text-[var(--text)]">{card.product_name}</p>
							)}
						</div>
					)}

					{/* Effect */}
					{card.effect && (
						<div className="border border-[var(--border)] rounded-xl p-3">
							<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-2">
								{t(effectLabelKey)}
							</p>
							<p className="text-xs text-[var(--text)] whitespace-pre-line leading-relaxed">{card.effect}</p>
							{bilingual && card.zh_effect && (
								<p className="text-xs text-[var(--text-secondary)] whitespace-pre-line leading-relaxed mt-2 pt-2 border-t border-[var(--border)]">
									{card.zh_effect}
								</p>
							)}
							{hasEn && showEn && card.en_effect && (
								<div className="mt-2 pt-2 border-t border-[var(--border)]">
									<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-1">
										{t("enCardList.officialEn")}
									</p>
									<p className="text-xs text-[var(--text-secondary)] whitespace-pre-line leading-relaxed">
										{card.en_effect}
									</p>
								</div>
							)}
						</div>
					)}

					{/* Flavor */}
					{card.flavor && (
						<div className="border border-[var(--border)] rounded-xl p-3 bg-[var(--surface-tint)]">
							<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-1">
								{t("enCardList.labelFlavor")}
							</p>
							<p className="text-xs italic text-[var(--text-secondary)]">{card.flavor}</p>
							{bilingual && card.zh_flavor && (
								<p className="text-xs italic text-[var(--text-muted)] mt-1">{card.zh_flavor}</p>
							)}
							{hasEn && showEn && card.en_flavor && (
								<p className="text-xs italic text-[var(--text-secondary)] mt-1 pt-1 border-t border-[var(--border)]">
									{card.en_flavor}
								</p>
							)}
						</div>
					)}

					{/* Related cards */}
					{card.related_cards?.length > 0 && (
						<div>
							<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-2">
								{t("enCardList.labelRelatedCards")}
							</p>
							<div className="grid grid-cols-2 gap-2">
								{card.related_cards.map((rc) => (
									<button
										key={rc.cardno}
										onClick={() => onRelatedCardClick(rc)}
										className="flex items-center gap-2 p-2 border border-[var(--border)] rounded-lg hover:bg-[var(--surface-tint)] transition-colors text-left w-full">
										{rc.image_url && (
											<img src={rc.image_url} alt={rc.name} className="w-10 h-14 object-contain rounded shrink-0" />
										)}
										<div className="min-w-0">
											<p className="text-xs font-medium text-[var(--text)] truncate leading-tight">{rc.name}</p>
											{bilingual && rc.zh_name && (
												<p className="text-[10px] text-[var(--text-muted)] truncate">{rc.zh_name}</p>
											)}
											<p className="text-[10px] text-[var(--text-muted)] mt-0.5">{rc.cardno}</p>
										</div>
									</button>
								))}
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

CardDetailModal.propTypes = {
	card: PropTypes.object.isRequired,
	onClose: PropTypes.func.isRequired,
	onRelatedCardClick: PropTypes.func,
	bilingual: PropTypes.bool,
	colorOptions: PropTypes.arrayOf(PropTypes.object).isRequired,
	sideOptions: PropTypes.arrayOf(PropTypes.object).isRequired,
	cardTypeLocalePrefix: PropTypes.string.isRequired,
	effectLabelKey: PropTypes.string.isRequired,
};
