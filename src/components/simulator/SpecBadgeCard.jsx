import React, { useState } from "react";
import PropTypes from "prop-types";
import { ChevronDown, Sparkles, SlidersHorizontal, RotateCcw } from "lucide-react";
import { useLocale } from "../../contexts/LocaleContext";
import { TIER } from "../../utils/wsSimulator/rarityTiers.js";
import ProductBoxArt from "./ProductBoxArt.jsx";

export default function SpecBadgeCard({
	spec,
	productName,
	boxImageUrl,
	overrides,
	onChangeOverrides,
	onResetOverrides,
}) {
	const { t } = useLocale();
	const [advancedOpen, setAdvancedOpen] = useState(false);

	if (!spec) return null;

	const effective = {
		packsPerBox: overrides?.packsPerBox ?? spec.packsPerBox,
		cardsPerPack: overrides?.cardsPerPack ?? spec.cardsPerPack,
		rrPerBox: overrides?.rrPerBox ?? spec.rrPerBox,
		foilPerBox: overrides?.foilPerBox ?? spec.foilPerBox,
		signatureChance: overrides?.signatureChance ?? spec.signatureChance,
		chaseChance: overrides?.chaseChance ?? spec.chaseChance,
	};

	const hasOverrides = Boolean(overrides && Object.keys(overrides).length > 0);

	const formatLabel = t(`simulator.formats.${spec.formatKey}`) || spec.formatKey;

	const setNumField = (key, rawVal, min, max) => {
		const num = Number(rawVal);
		if (!Number.isFinite(num)) return;
		const clamped = Math.max(min, Math.min(max, num));
		onChangeOverrides({ ...(overrides || {}), [key]: clamped });
	};

	const setPctField = (key, rawVal) => {
		const pct = Number(rawVal);
		if (!Number.isFinite(pct)) return;
		const clamped = Math.max(0, Math.min(100, pct)) / 100;
		onChangeOverrides({ ...(overrides || {}), [key]: clamped });
	};

	const sigOneIn = effective.signatureChance > 0 ? Math.max(1, Math.round(1 / effective.signatureChance)) : 0;
	const chaseOneIn = effective.chaseChance > 0 ? Math.max(1, Math.round(1 / effective.chaseChance)) : 0;

	return (
		<div className="border border-[var(--border)] rounded-2xl p-4 sm:p-5 bg-white/75 backdrop-blur-md">
			<div className="flex items-start gap-4">
				{/* Real official Booster Box thumbnail */}
				<div className="relative w-20 h-24 sm:w-24 sm:h-28 shrink-0 rounded-xl overflow-hidden shadow-md bg-gradient-to-b from-slate-100 to-slate-200 border border-[var(--border)] flex items-center justify-center p-1.5">
					<ProductBoxArt
						imageUrl={boxImageUrl}
						productName={productName}
						formatType={spec.formatType}
						variant="thumb"
						className="w-full h-full"
					/>
				</div>

				{/* Auto-detected spec readout */}
				<div className="flex-1 min-w-0">
					<div className="flex flex-wrap items-center gap-2 mb-2">
						<span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase bg-[var(--text)] text-[var(--background)]">
							<Sparkles size={10} />
							{formatLabel}
						</span>
						{spec.releaseDate && (
							<span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--card-background)] text-[var(--text-secondary)] border border-[var(--border)]">
								{spec.releaseDate}
							</span>
						)}
						{spec.source === "override" && (
							<span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--card-background)] text-[var(--text-secondary)] border border-[var(--border)]">
								{t("simulator.specVerified")}
							</span>
						)}
						{hasOverrides && (
							<span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
								{t("simulator.specCustomActive")}
							</span>
						)}
					</div>

					<div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
						<div className="rounded-lg px-2.5 py-1.5 bg-[var(--card-background)] border border-[var(--border)]">
							<p className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
								{t("simulator.specBoxLayout")}
							</p>
							<p className="font-black text-[var(--text)]">
								{effective.packsPerBox} × {effective.cardsPerPack}
							</p>
						</div>
						<div className="rounded-lg px-2.5 py-1.5 bg-[var(--card-background)] border border-[var(--border)]">
							<p className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
								{t("simulator.specPerBoxHits")}
							</p>
							<p className="font-black text-[var(--text)]">
								{effective.rrPerBox > 0 ? `${effective.rrPerBox} RR · ` : ""}
								{effective.foilPerBox} {t("simulator.specFoilShort")}
							</p>
						</div>
						<div className="rounded-lg px-2.5 py-1.5 bg-[var(--card-background)] border border-[var(--border)]">
							<p className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
								{t("simulator.specSigOdds")}
							</p>
							<p className="font-black text-[var(--text)]">
								{sigOneIn > 0
									? t("simulator.specOneIn", { n: sigOneIn })
									: "—"}
							</p>
						</div>
						<div className="rounded-lg px-2.5 py-1.5 bg-[var(--card-background)] border border-[var(--border)]">
							<p className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
								{t("simulator.specChaseOdds")}
							</p>
							<p className="font-black text-[var(--text)]">
								{chaseOneIn > 0
									? t("simulator.specOneIn", { n: chaseOneIn })
									: "—"}
							</p>
						</div>
					</div>

					{/* Pool summary line */}
					<p className="mt-2 text-[11px] text-[var(--text-muted)]">
						{t("simulator.poolBreakdown", {
							total: spec.tierCounts.reduce((a, b) => a + b, 0),
							foil: spec.tierCounts[TIER.FOIL],
							sig: spec.tierCounts[TIER.SIGNATURE],
							chase: spec.tierCounts[TIER.CHASE],
						})}
					</p>
				</div>
			</div>

			{/* Collapsed Advanced Override Accordion */}
			<div className="mt-3 pt-3 border-t border-[var(--border)]">
				<button
					type="button"
					onClick={() => setAdvancedOpen((v) => !v)}
					className="w-full flex items-center justify-between text-left text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors">
					<span className="inline-flex items-center gap-1.5">
						<SlidersHorizontal size={12} />
						{t("simulator.advancedOverride")}
					</span>
					<ChevronDown
						size={13}
						className={`transition-transform duration-200 ${advancedOpen ? "rotate-180" : ""}`}
					/>
				</button>

				{advancedOpen && (
					<div className="mt-3 flex flex-col gap-3">
						<div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
							<label className="flex flex-col gap-1">
								<span className="text-[10px] font-bold text-[var(--text-muted)]">{t("pages.simulator.packsPerBox")}</span>
								<input
									type="number"
									min={1}
									max={40}
									value={effective.packsPerBox}
									onChange={(e) => setNumField("packsPerBox", e.target.value, 1, 40)}
									className="bg-transparent border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-[var(--text)]"
								/>
							</label>
							<label className="flex flex-col gap-1">
								<span className="text-[10px] font-bold text-[var(--text-muted)]">{t("pages.simulator.cardsPerPack")}</span>
								<input
									type="number"
									min={1}
									max={20}
									value={effective.cardsPerPack}
									onChange={(e) => setNumField("cardsPerPack", e.target.value, 1, 20)}
									className="bg-transparent border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-[var(--text)]"
								/>
							</label>
							<label className="flex flex-col gap-1">
								<span className="text-[10px] font-bold text-[var(--text-muted)]">{t("simulator.overrideRr")}</span>
								<input
									type="number"
									min={0}
									max={30}
									value={effective.rrPerBox}
									onChange={(e) => setNumField("rrPerBox", e.target.value, 0, 30)}
									className="bg-transparent border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-[var(--text)]"
								/>
							</label>
							<label className="flex flex-col gap-1">
								<span className="text-[10px] font-bold text-[var(--text-muted)]">{t("simulator.overrideFoil")}</span>
								<input
									type="number"
									min={0}
									max={30}
									value={effective.foilPerBox}
									onChange={(e) => setNumField("foilPerBox", e.target.value, 0, 30)}
									className="bg-transparent border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-[var(--text)]"
								/>
							</label>
							<label className="flex flex-col gap-1">
								<span className="text-[10px] font-bold text-[var(--text-muted)]">{t("simulator.overrideSigPct")}</span>
								<input
									type="number"
									min={0}
									max={100}
									step={1}
									value={Math.round(effective.signatureChance * 100)}
									onChange={(e) => setPctField("signatureChance", e.target.value)}
									className="bg-transparent border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-[var(--text)]"
								/>
							</label>
							<label className="flex flex-col gap-1">
								<span className="text-[10px] font-bold text-[var(--text-muted)]">{t("simulator.overrideChasePct")}</span>
								<input
									type="number"
									min={0}
									max={100}
									step={1}
									value={Math.round(effective.chaseChance * 100)}
									onChange={(e) => setPctField("chaseChance", e.target.value)}
									className="bg-transparent border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-[var(--text)]"
								/>
							</label>
						</div>

						{hasOverrides && (
							<div className="flex justify-end">
								<button
									type="button"
									onClick={onResetOverrides}
									className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
									<RotateCcw size={12} />
									{t("simulator.resetToAuto")}
								</button>
							</div>
						)}
					</div>
				)}
			</div>
		</div>
	);
}

SpecBadgeCard.propTypes = {
	spec: PropTypes.object,
	productName: PropTypes.string,
	boxImageUrl: PropTypes.string,
	overrides: PropTypes.object,
	onChangeOverrides: PropTypes.func.isRequired,
	onResetOverrides: PropTypes.func.isRequired,
};
