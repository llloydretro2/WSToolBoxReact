import React, { useState, useEffect, useMemo, useCallback } from "react";
import PropTypes from "prop-types";
import {
	ArrowLeftRight,
	PackageOpen,
	Sparkles,
	Volume2,
	VolumeX,
	X,
	Zap,
} from "lucide-react";
import { useLocale } from "../contexts/LocaleContext";
import { useOptions } from "../contexts/OptionsContext";
import { PageShell, Panel, Button, Modal, SectionEyebrow, Spinner } from "../components/ui";
import { apiRequest } from "../utils/api.js";
import {
	inferProductSpec,
	isOpenableProduct,
} from "../utils/wsSimulator/productSpecs.js";
import { buildSimulatedBoxes } from "../utils/wsSimulator/packEngine.js";
import { soundFx } from "../utils/wsSimulator/soundFx.js";
import productCatalog from "../utils/wsSimulator/productCatalog.json";
import "../components/simulator/simulator.css";
import ProductShelf from "../components/simulator/ProductShelf.jsx";
import SpecBadgeCard from "../components/simulator/SpecBadgeCard.jsx";
import PackTearStage from "../components/simulator/PackTearStage.jsx";
import CardRevealStage from "../components/simulator/CardRevealStage.jsx";
import PullSummary from "../components/simulator/PullSummary.jsx";
import { HoloCard, RarityBadge } from "../components/simulator/RarityEffects.jsx";
import { classifyRarity, isClimaxCard } from "../utils/wsSimulator/rarityTiers.js";

const MUTE_STORAGE_KEY = "sim:muted";
const MIN_PACKS = 1;
const MAX_PACKS = 30;

function CardDetailModal({ card, onClose, t }) {
	if (!card) return null;
	const tier = card._tier ?? classifyRarity(card.rarity);
	const isCx = isClimaxCard(card);
	const fields = [
		["pages.simulator.cardDetails.cardNumber", card.cardno],
		["pages.simulator.cardDetails.rarity", card.rarity],
		["pages.simulator.cardDetails.color", card.color],
		["pages.simulator.cardDetails.level", card.level],
		["pages.simulator.cardDetails.cost", card.cost],
		["pages.simulator.cardDetails.power", card.power],
		["pages.simulator.cardDetails.soul", card.soul],
		[
			"pages.simulator.cardDetails.trigger",
			Array.isArray(card.trigger) ? card.trigger.join(", ") : card.trigger,
		],
		["pages.simulator.cardDetails.feature", card.feature],
		["pages.simulator.cardDetails.effect", card.effect],
	].filter(([, v]) => v !== undefined && v !== null && v !== "");

	return (
		<Modal
			open={Boolean(card)}
			onClose={onClose}
			size="lg"
			panelClassName={`sim-root ${isCx ? "max-w-xl" : "max-w-lg"} overflow-hidden`}>
			<div className="flex flex-col sm:flex-row gap-4 p-5">
				<div className={`${isCx ? "w-56 sm:w-64" : "w-36"} mx-auto sm:mx-0 shrink-0`}>
					<HoloCard card={card} tier={tier} climaxMode="landscape" />
				</div>
				<div className="flex-1 min-w-0 overflow-y-auto max-h-80">
					<div className="flex items-start justify-between gap-2 mb-1">
						<p className="text-base font-black text-[var(--text)] leading-tight">
							{card.name}
						</p>
						{card.rarity && <RarityBadge rarity={card.rarity} tier={tier} size="sm" />}
					</div>
					{card.zh_name && (
						<p className="text-sm text-[var(--text-secondary)] mb-2">
							{card.zh_name}
						</p>
					)}
					<div className="flex flex-col gap-0.5">
						{fields.map(([key, val]) => (
							<div key={key} className="flex gap-1.5 text-xs">
								<span className="font-bold text-[var(--text-muted)] shrink-0">
									{t(key)}
								</span>
								<span className="text-[var(--text)] break-words whitespace-pre-line">
									{String(val)}
								</span>
							</div>
						))}
					</div>
				</div>
			</div>
			<div className="px-5 pb-4 flex justify-end">
				<Button variant="primary" size="sm" onClick={onClose}>
					{t("close")}
				</Button>
			</div>
		</Modal>
	);
}

CardDetailModal.propTypes = {
	card: PropTypes.object,
	onClose: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};

export default function Simulator() {
	const { t } = useLocale();
	const { productList, enProductList, cnProductList, translationMap } = useOptions();

	const [lang, setLang] = useState("jp");
	const [selectedProduct, setSelectedProduct] = useState(null);
	const [shelfOpen, setShelfOpen] = useState(true);
	const [cards, setCards] = useState([]);
	const [isLoading, setIsLoading] = useState(false);

	const [packCount, setPackCount] = useState(1);
	const [specOverrides, setSpecOverrides] = useState(null);

	const [muted, setMuted] = useState(() => {
		try {
			return localStorage.getItem(MUTE_STORAGE_KEY) === "1";
		} catch {
			return false;
		}
	});

	// Simulation & Interactive Stage state (pure pack-by-pack flow)
	const [result, setResult] = useState(null);
	const [stage, setStage] = useState("idle"); // "idle" | "tear" | "reveal"
	const [currentPackIdx, setCurrentPackIdx] = useState(0);
	const [selectedCard, setSelectedCard] = useState(null);

	useEffect(() => {
		soundFx.setMuted(muted);
		try {
			localStorage.setItem(MUTE_STORAGE_KEY, muted ? "1" : "0");
		} catch {
			// Ignore storage errors
		}
	}, [muted]);

	useEffect(() => {
		const onKey = (e) => {
			if (e.key !== "Escape") return;
			if (!selectedCard && stage !== "idle") {
				setStage("idle");
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [selectedCard, stage]);

	const handleLangChange = (nextLang) => {
		if (nextLang === lang) return;
		setLang(nextLang);
		setSelectedProduct(null);
		setShelfOpen(true);
		setCards([]);
		setResult(null);
		setSpecOverrides(null);
		setStage("idle");
	};

	const handleSelectProduct = (productName) => {
		setSelectedProduct(productName);
		setShelfOpen(false);
		setSpecOverrides(null);
		setResult(null);
		setStage("idle");
	};

	// Load product card pool
	useEffect(() => {
		if (!selectedProduct) {
			setCards([]);
			return;
		}
		setIsLoading(true);
		const baseEp =
			lang === "en"
				? "/api/cards/en/by-product"
				: lang === "cn"
				? "/api/cards/cn/by-product"
				: "/api/cards/jp/by-product";
		apiRequest(`${baseEp}?product_name=${encodeURIComponent(selectedProduct)}`)
			.then((r) => r.json())
			.then((d) => setCards(d.data || []))
			.catch(() => setCards([]))
			.finally(() => setIsLoading(false));
	}, [selectedProduct, lang]);

	const products = useMemo(() => {
		const raw =
			lang === "en"
				? enProductList.product_name
				: lang === "cn"
				? cnProductList.product_name
				: productList.product_name;
		return (raw || []).filter(isOpenableProduct).slice().sort();
	}, [lang, productList.product_name, enProductList.product_name, cnProductList.product_name]);

	const catalogByLang = productCatalog[lang] || {};
	const catalogEntry = selectedProduct ? catalogByLang[selectedProduct] || null : null;

	const spec = useMemo(() => {
		if (!selectedProduct || cards.length === 0) return null;
		return inferProductSpec({ lang, productName: selectedProduct, cards, catalogEntry });
	}, [lang, selectedProduct, cards, catalogEntry]);

	const effectivePacksPerBox = specOverrides?.packsPerBox ?? spec?.packsPerBox ?? 12;
	const effectiveCardsPerPack = specOverrides?.cardsPerPack ?? spec?.cardsPerPack ?? 8;
	const clampedPackCount = Math.max(MIN_PACKS, Math.min(MAX_PACKS, packCount));
	const totalPlannedCards = clampedPackCount * effectiveCardsPerPack;

	const setSafePackCount = (val) => {
		const num = parseInt(val, 10);
		if (!Number.isFinite(num)) return;
		setPackCount(Math.max(MIN_PACKS, Math.min(MAX_PACKS, num)));
	};

	const generateSimulation = useCallback(() => {
		if (!spec || cards.length === 0) return null;
		return buildSimulatedBoxes({
			cards,
			spec,
			mode: "pack",
			count: clampedPackCount,
			overrides: specOverrides,
		});
	}, [cards, spec, clampedPackCount, specOverrides]);

	const startInteractive = () => {
		const sim = generateSimulation();
		if (!sim) return;
		setResult(sim);
		setCurrentPackIdx(0);
		setStage("tear");
	};

	const startInstant = () => {
		const sim = generateSimulation();
		if (!sim) return;
		setResult(sim);
		setStage("idle");
		soundFx.playSummaryFanfare(sim.maxTier);
	};

	const exitStageToSummary = useCallback(() => {
		setStage("idle");
		if (result) {
			soundFx.playSummaryFanfare(result.maxTier);
		}
	}, [result]);

	const currentPack = result?.allPacks?.[currentPackIdx] ?? null;

	const handleFinishPack = () => {
		if (!result) return;
		if (currentPackIdx + 1 < result.allPacks.length) {
			setCurrentPackIdx((i) => i + 1);
			setStage("tear");
		} else {
			exitStageToSummary();
		}
	};

	const hasNextPack = Boolean(result && currentPackIdx + 1 < result.allPacks.length);
	const canOpen = Boolean(selectedProduct && !isLoading && cards.length > 0 && spec);

	const quickCounts = useMemo(() => {
		const base = [1, 5, 10];
		if (!base.includes(effectivePacksPerBox) && effectivePacksPerBox <= MAX_PACKS) {
			return [
				...base.map((n) => ({ count: n, label: `${n}` })),
				{ count: effectivePacksPerBox, label: t("simulator.quickBoxPacks", { n: effectivePacksPerBox }) },
			];
		}
		return base.map((n) => ({ count: n, label: `${n}` }));
	}, [effectivePacksPerBox, t]);

	return (
		<PageShell size="lg" className="sim-root pb-12">
			{/* Header */}
			<div className="flex items-start justify-between gap-4 mb-6">
				<div>
					<h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text)] leading-none mb-2">
						{t("pages.simulator.title")}
					</h1>
					<p className="text-sm text-[var(--text-secondary)]">
						{t("simulator.subtitleNew")}
					</p>
				</div>
				<button
					type="button"
					onClick={() => setMuted((m) => !m)}
					title={muted ? t("simulator.soundOff") : t("simulator.soundOn")}
					className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] backdrop-blur-md text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
					{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
					<span className="hidden sm:inline">
						{muted ? t("simulator.soundOff") : t("simulator.soundOn")}
					</span>
				</button>
			</div>

			{/* Selected Product Summary Bar (when shelf collapsed) */}
			{selectedProduct && !shelfOpen && (
				<Panel variant="surface" padding="sm" className="mb-4 flex items-center justify-between gap-3">
					<div className="min-w-0">
						<SectionEyebrow className="block">
							{lang.toUpperCase()} · {t("simulator.shelf.selectedLabel")}
						</SectionEyebrow>
						<p className="text-sm sm:text-base font-black text-[var(--text)] truncate">
							{selectedProduct}
						</p>
					</div>
					<Button
						variant="secondary"
						size="sm"
						onClick={() => setShelfOpen(true)}
						className="shrink-0">
						<ArrowLeftRight size={13} />
						{t("simulator.shelf.changeSet")}
					</Button>
				</Panel>
			)}

			{/* Visual Product Shelf Browser */}
			{(shelfOpen || !selectedProduct) && (
				<div className="mb-5">
					<ProductShelf
						lang={lang}
						onLangChange={handleLangChange}
						products={products}
						catalogByLang={catalogByLang}
						translationMap={translationMap}
						selectedProduct={selectedProduct}
						onSelectProduct={handleSelectProduct}
					/>
				</div>
			)}

			{/* Selected Set Loading State */}
			{selectedProduct && isLoading && (
				<Panel variant="surface" padding="lg" className="mb-4 flex items-center justify-center gap-3 text-sm font-bold text-[var(--text-secondary)]">
					<Spinner size="sm" />
					{t("common.loading")}
				</Panel>
			)}

			{/* Auto-detected Spec Card + Pack Count Launch Panel */}
			{selectedProduct && !isLoading && spec && (
				<>
					<div className="mb-4">
						<SpecBadgeCard
							spec={spec}
							productName={selectedProduct}
							boxImageUrl={spec.boxImageUrl}
							overrides={specOverrides}
							onChangeOverrides={setSpecOverrides}
							onResetOverrides={() => setSpecOverrides(null)}
						/>
					</div>

					<Panel variant="surface" padding="md" className="mb-6">
						<div className="flex flex-wrap items-end justify-between gap-4 mb-5">
							<div className="flex flex-col gap-2">
								<SectionEyebrow className="inline-flex items-center gap-1.5">
									<PackageOpen size={12} />
									{t("simulator.packCountLabel")}
								</SectionEyebrow>
								<div className="flex flex-wrap items-center gap-2.5">
									<div className="flex items-center border border-[var(--border)] rounded-xl overflow-hidden bg-[var(--surface-solid)]">
										<button
											type="button"
											onClick={() => setPackCount((c) => Math.max(MIN_PACKS, c - 1))}
											className="w-9 h-9 flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-tint)] font-bold text-lg">
											−
										</button>
										<input
											type="number"
											min={MIN_PACKS}
											max={MAX_PACKS}
											value={clampedPackCount}
											onChange={(e) => setSafePackCount(e.target.value)}
											className="w-14 h-9 text-center text-sm font-black text-[var(--text)] bg-transparent border-x border-[var(--border)] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
										/>
										<button
											type="button"
											onClick={() => setPackCount((c) => Math.min(MAX_PACKS, c + 1))}
											className="w-9 h-9 flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-tint)] font-bold text-lg">
											+
										</button>
									</div>

									<div className="flex flex-wrap gap-1.5">
										{quickCounts.map((chip) => (
											<button
												key={chip.label}
												type="button"
												onClick={() => setPackCount(chip.count)}
												className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
													clampedPackCount === chip.count
														? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
														: "border-[var(--border)] bg-[var(--surface-solid)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
												}`}>
												{chip.label}
											</button>
										))}
									</div>
								</div>
							</div>

							<p className="text-xs font-bold text-[var(--text-secondary)] pb-2">
								{t("simulator.simSummary")
									.replace("{{packs}}", clampedPackCount)
									.replace("{{cards}}", totalPlannedCards)}
							</p>
						</div>

						<div className="flex flex-col sm:flex-row gap-3">
							<button
								type="button"
								disabled={!canOpen}
								onClick={startInteractive}
								className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl border border-amber-400/30 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-amber-300 text-sm font-black tracking-wide shadow-lg hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-40 disabled:cursor-not-allowed">
								<Sparkles size={16} />
								{t("simulator.startInteractive")}
							</button>
							<Button
								variant="secondary"
								size="lg"
								disabled={!canOpen}
								onClick={startInstant}
								className="py-3.5 px-6">
								<Zap size={16} />
								{t("simulator.startInstant")}
							</Button>
						</div>
					</Panel>
				</>
			)}

			{/* Results Summary */}
			{stage === "idle" && result && (
				<PullSummary
					result={result}
					onSelectCard={setSelectedCard}
					onOpenAgain={startInteractive}
					onReset={() => setResult(null)}
				/>
			)}

			{/* Dark Theater Stage Overlay */}
			{stage !== "idle" && result && (
				<div className="sim-root fixed inset-0 z-[var(--z-stage)] bg-slate-950/95 backdrop-blur-md flex flex-col overflow-y-auto">
					<div className="sticky top-0 z-40 flex items-center justify-between px-4 sm:px-6 py-3 bg-slate-950/80 backdrop-blur border-b border-white/10">
						<p className="text-xs font-black text-white/85 truncate max-w-[60vw]">
							{selectedProduct}
						</p>
						<div className="flex items-center gap-2 shrink-0">
							<button
								type="button"
								onClick={() => setMuted((m) => !m)}
								className="w-9 h-9 rounded-full border border-white/20 text-white/80 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors">
								{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
							</button>
							<button
								type="button"
								onClick={exitStageToSummary}
								title={t("simulator.stage.exitStage")}
								className="inline-flex items-center gap-1 px-3 h-9 rounded-full border border-white/20 text-white/85 hover:text-white hover:bg-white/10 text-xs font-bold transition-colors">
								<X size={15} />
								<span className="hidden sm:inline">{t("simulator.stage.exitStage")}</span>
							</button>
						</div>
					</div>

					<div className="flex-1 flex items-center justify-center py-6 sm:py-10">
						{stage === "tear" && currentPack && (
							<PackTearStage
								productName={selectedProduct}
								boxImageUrl={spec?.boxImageUrl || ""}
								formatType={spec?.formatType || "booster"}
								pack={currentPack}
								packNumber={currentPackIdx + 1}
								totalPacks={result.allPacks.length}
								onTorn={() => setStage("reveal")}
							/>
						)}

						{stage === "reveal" && currentPack && (
							<CardRevealStage
								pack={currentPack}
								packNumber={currentPackIdx + 1}
								totalPacks={result.allPacks.length}
								hasNextPack={hasNextPack}
								onFinishPack={handleFinishPack}
								onSkipAll={exitStageToSummary}
								onInspectCard={setSelectedCard}
							/>
						)}
					</div>
				</div>
			)}

			<CardDetailModal card={selectedCard} onClose={() => setSelectedCard(null)} t={t} />
		</PageShell>
	);
}
