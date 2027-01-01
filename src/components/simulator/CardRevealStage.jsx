import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, FastForward, Layers } from "lucide-react";
import { useLocale } from "../../contexts/LocaleContext";
import wsCardBack from "../../assets/ws_cardback.webp";
import { TIER, getTierMeta, isClimaxCard } from "../../utils/wsSimulator/rarityTiers.js";
import { soundFx } from "../../utils/wsSimulator/soundFx.js";
import { HoloCard, RarityBadge, TierBurstOverlay } from "./RarityEffects.jsx";

export default function CardRevealStage({
	pack,
	packNumber,
	totalPacks,
	hasNextPack,
	onFinishPack,
	onSkipAll,
	onInspectCard,
}) {
	const { t } = useLocale();
	const [index, setIndex] = useState(0);
	const [flipped, setFlipped] = useState(false);

	const totalCards = pack.cards.length;
	const currentCard = pack.cards[index] ?? null;
	const meta = getTierMeta(currentCard?._tier ?? TIER.COMMON);
	const isCurrentClimax = isClimaxCard(currentCard);
	const showLandscapeStage = flipped && isCurrentClimax;

	// Automatically flip the first card slightly after entering?
	// No — let the user tap/swipe to flip card 1 for authentic pack feel, or tap fast!
	useEffect(() => {
		setIndex(0);
		setFlipped(false);
	}, [pack]);

	const handleRevealOrAdvance = () => {
		if (!currentCard) return;
		if (!flipped) {
			setFlipped(true);
			soundFx.playCardFlip(currentCard._tier);
			return;
		}
		if (index + 1 < totalCards) {
			const nextIdx = index + 1;
			setIndex(nextIdx);
			setFlipped(true);
			soundFx.playCardFlip(pack.cards[nextIdx]._tier);
		} else {
			onFinishPack();
		}
	};

	const handleRevealRest = () => {
		const highest = pack.cards.slice(index).reduce((m, c) => Math.max(m, c._tier), TIER.COMMON);
		soundFx.playCardFlip(highest);
		onFinishPack();
	};

	const handleDragEnd = (_event, info) => {
		if (Math.abs(info.offset.x) > 55 || info.offset.y < -55) {
			handleRevealOrAdvance();
		}
	};

	const shakeClass =
		flipped && meta.shake === "heavy"
			? "sim-shake-heavy"
			: flipped && meta.shake === "med"
			? "sim-shake-med"
			: flipped && meta.shake === "light"
			? "sim-shake-light"
			: "";

	const revealedSoFar = flipped ? pack.cards.slice(0, index + 1) : pack.cards.slice(0, index);
	const isLastCard = index === totalCards - 1;

	return (
		<div className={`relative w-full max-w-2xl mx-auto px-4 flex flex-col items-center ${shakeClass}`}>
			{/* Explosive burst on reveal */}
			{flipped && currentCard && (
				<TierBurstOverlay
					tier={currentCard._tier}
					triggerKey={`card-${pack.boxIndex}-${pack.packIndex}-${index}`}
				/>
			)}

			{/* Progress Header */}
			<div className="w-full flex items-center justify-between text-xs font-bold text-white/75 mb-3">
				<span>
					{t("simulator.stage.packProgress", { current: packNumber, total: totalPacks })}
				</span>
				<span className="font-black text-white">
					{index + 1} / {totalCards}
				</span>
			</div>

			{/* High rarity banner */}
			<div className="h-9 flex items-center justify-center mb-2">
				<AnimatePresence mode="wait">
					{flipped && currentCard && currentCard._tier >= TIER.DOUBLE_RARE && (
						<motion.div
							key={`${currentCard._uid}-banner`}
							initial={{ scale: 0.4, opacity: 0, y: 8 }}
							animate={{ scale: 1, opacity: 1, y: 0 }}
							exit={{ opacity: 0, scale: 0.9 }}
							transition={{ type: "spring", stiffness: 260, damping: 16 }}
							className="flex items-center gap-2">
							<RarityBadge rarity={currentCard.rarity} tier={currentCard._tier} size="lg" />
							<span className="text-xs sm:text-sm font-black tracking-widest uppercase text-white drop-shadow">
								{t(meta.labelKey)}
							</span>
						</motion.div>
					)}
				</AnimatePresence>
			</div>

			{/* Interactive Card Stack */}
			<div
				className={`relative sim-perspective mb-5 transition-all duration-300 ${
					showLandscapeStage
						? "w-[310px] sm:w-[380px] h-[221px] sm:h-[271px]"
						: "w-60 sm:w-64 h-[336px] sm:h-[358px]"
				}`}>
				{/* Stacked backing depth cards (hidden on flipped landscape CX) */}
				{!showLandscapeStage && totalCards - index > 2 && (
					<div className="absolute inset-0 translate-y-2.5 scale-[0.94] rounded-xl overflow-hidden opacity-45 pointer-events-none">
						<img src={wsCardBack} alt="" className="w-full h-full object-cover" />
					</div>
				)}
				{!showLandscapeStage && totalCards - index > 1 && (
					<div className="absolute inset-0 translate-y-1 scale-[0.97] rounded-xl overflow-hidden opacity-75 pointer-events-none">
						<img src={wsCardBack} alt="" className="w-full h-full object-cover" />
					</div>
				)}

				<AnimatePresence mode="wait">
					{currentCard && (
						<motion.div
							key={currentCard._uid}
							drag
							dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
							dragElastic={0.45}
							onDragEnd={handleDragEnd}
							onClick={handleRevealOrAdvance}
							initial={{ x: 0, y: 16, opacity: 0, scale: 0.92 }}
							animate={{ x: 0, y: 0, opacity: 1, scale: flipped && currentCard._tier >= TIER.SIGNATURE ? 1.06 : 1 }}
							exit={{ x: -240, rotate: -14, opacity: 0 }}
							transition={{ duration: 0.24, ease: "easeOut" }}
							className="relative w-full h-full cursor-pointer touch-none">
							<motion.div
								animate={{ rotateY: flipped ? 180 : 0 }}
								transition={{
									duration: currentCard._tier >= TIER.CHASE ? 0.52 : currentCard._tier >= TIER.SIGNATURE ? 0.44 : 0.3,
									ease: "easeOut",
								}}
								className="relative w-full h-full sim-preserve-3d">
								{/* Face Down (Card Back) */}
								<div className="absolute inset-0 sim-backface-hidden rounded-xl overflow-hidden shadow-2xl border border-white/25">
									<img
										src={wsCardBack}
										alt=""
										draggable={false}
										className="w-full h-full object-cover"
									/>
									{!flipped && (
										<div className="absolute bottom-3 inset-x-3 py-1 rounded-full bg-slate-950/75 border border-white/20 text-center text-[10px] font-black tracking-widest uppercase text-amber-200">
											{t("simulator.stage.tapToFlip")}
										</div>
									)}
								</div>

								{/* Face Up (Card Front with Holo) */}
								<div
									className="absolute inset-0 sim-backface-hidden rounded-xl overflow-hidden shadow-2xl"
									style={{ transform: "rotateY(180deg)" }}>
									<HoloCard
										card={currentCard}
										tier={currentCard._tier}
										className="w-full h-full"
										showBadge
										aspectClass="h-full w-full"
										climaxMode="landscape"
									/>
								</div>
							</motion.div>
						</motion.div>
					)}
				</AnimatePresence>
			</div>

			{/* Revealed card name & detail link */}
			<div className="h-11 text-center mb-3 flex flex-col items-center justify-center">
				{flipped && currentCard ? (
					<>
						<p className="text-sm sm:text-base font-black text-white line-clamp-1">
							{currentCard.name}
						</p>
						<button
							type="button"
							onClick={() => onInspectCard(currentCard)}
							className="text-[11px] font-bold text-amber-300/90 hover:text-amber-200 underline underline-offset-2">
							{currentCard.cardno} · {t("simulator.stage.viewDetail")}
						</button>
					</>
				) : (
					<p className="text-xs font-bold text-white/60">
						{t("simulator.stage.swipeOrTapCard")}
					</p>
				)}
			</div>

			{/* Action Controls */}
			<div className="flex flex-wrap items-center justify-center gap-2.5 mb-5">
				<button
					type="button"
					onClick={handleRevealOrAdvance}
					className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 text-sm font-black shadow-lg hover:brightness-110 active:scale-95 transition-all">
					<span>
						{!flipped
							? t("simulator.stage.flipCard")
							: isLastCard
							? hasNextPack
								? t("simulator.stage.nextPack")
								: t("simulator.stage.finishSummary")
							: t("simulator.stage.nextCard")}
					</span>
					<ChevronRight size={16} strokeWidth={3} />
				</button>

				{!isLastCard && (
					<button
						type="button"
						onClick={handleRevealRest}
						className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/25 text-white/85 text-xs font-bold hover:bg-white/10 transition-colors">
						<Layers size={14} />
						{t("simulator.stage.revealPack")}
					</button>
				)}

				<button
					type="button"
					onClick={onSkipAll}
					className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/15 text-white/65 text-xs font-bold hover:text-white hover:bg-white/10 transition-colors">
					<FastForward size={14} />
					{t("simulator.stage.skipAll")}
				</button>
			</div>

			{/* Mini thumbnail strip of cards revealed so far in this pack */}
			{revealedSoFar.length > 0 && (
				<div className="flex items-center justify-center gap-1.5 flex-wrap max-w-full">
					{revealedSoFar.map((card) => {
						const cMeta = getTierMeta(card._tier);
						return (
							<button
								key={card._uid}
								type="button"
								onClick={() => onInspectCard(card)}
								className="relative w-10 h-14 rounded-md overflow-hidden border bg-slate-900 hover:scale-110 transition-transform"
								style={{
									borderColor: card._tier >= TIER.DOUBLE_RARE ? cMeta.primary : "rgba(255,255,255,0.2)",
								}}>
								<HoloCard
									card={card}
									tier={card._tier}
									climaxMode="rotate"
									className="w-full h-full"
								/>
							</button>
						);
					})}
				</div>
			)}
		</div>
	);
}

CardRevealStage.propTypes = {
	pack: PropTypes.object.isRequired,
	packNumber: PropTypes.number.isRequired,
	totalPacks: PropTypes.number.isRequired,
	hasNextPack: PropTypes.bool.isRequired,
	onFinishPack: PropTypes.func.isRequired,
	onSkipAll: PropTypes.func.isRequired,
	onInspectCard: PropTypes.func.isRequired,
};
