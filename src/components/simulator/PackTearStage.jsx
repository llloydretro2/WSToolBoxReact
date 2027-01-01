import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { useLocale } from "../../contexts/LocaleContext";
import { TIER, getTierMeta } from "../../utils/wsSimulator/rarityTiers.js";
import { soundFx } from "../../utils/wsSimulator/soundFx.js";
import { TierBurstOverlay } from "./RarityEffects.jsx";
import ProductBoxArt from "./ProductBoxArt.jsx";

export default function PackTearStage({
	productName,
	boxImageUrl,
	formatType,
	pack,
	packNumber,
	totalPacks,
	onTorn,
}) {
	const { t } = useLocale();
	const trackRef = useRef(null);
	const dragStartXRef = useRef(null);
	const doneRef = useRef(false);
	const timerRef = useRef(null);
	const [progress, setProgress] = useState(0);
	const [torn, setTorn] = useState(false);

	useEffect(() => {
		doneRef.current = false;
		setProgress(0);
		setTorn(false);
		return () => {
			if (timerRef.current) clearTimeout(timerRef.current);
		};
	}, [pack]);

	const meta = getTierMeta(pack.maxTier);

	const completeTear = () => {
		if (doneRef.current) return;
		doneRef.current = true;
		setProgress(1);
		setTorn(true);
		soundFx.playFoilTear(pack.maxTier);
		const delay = pack.maxTier >= TIER.CHASE ? 780 : pack.maxTier >= TIER.SIGNATURE ? 620 : 460;
		timerRef.current = setTimeout(() => {
			onTorn();
		}, delay);
	};

	const handlePointerDown = (e) => {
		if (doneRef.current) return;
		dragStartXRef.current = e.clientX;
		e.currentTarget.setPointerCapture?.(e.pointerId);
	};

	const handlePointerMove = (e) => {
		if (doneRef.current || dragStartXRef.current === null || !trackRef.current) return;
		const width = Math.max(120, trackRef.current.getBoundingClientRect().width - 28);
		const delta = Math.max(0, e.clientX - dragStartXRef.current);
		const pct = Math.min(1, delta / width);
		setProgress(pct);
		if (pct >= 0.72) {
			dragStartXRef.current = null;
			completeTear();
		}
	};

	const handlePointerUp = () => {
		if (dragStartXRef.current === null) return;
		dragStartXRef.current = null;
		if (!doneRef.current) setProgress(0);
	};

	const shakeClass =
		torn && meta.shake === "heavy"
			? "sim-shake-heavy"
			: torn && meta.shake === "med"
			? "sim-shake-med"
			: torn && meta.shake === "light"
			? "sim-shake-light"
			: "";

	const seamGlowOpacity = torn ? 1 : Math.min(0.95, progress * 1.25);

	return (
		<div className={`relative w-full max-w-md mx-auto px-4 flex flex-col items-center ${shakeClass}`}>
			{/* Pack burst VFX when torn */}
			{torn && <TierBurstOverlay tier={pack.maxTier} triggerKey={`pack-${pack.boxIndex}-${pack.packIndex}`} />}

			<p className="text-[11px] font-black tracking-[0.22em] uppercase text-white/70 mb-1">
				{t("simulator.stage.packProgress", { current: packNumber, total: totalPacks })}
			</p>
			<p className="text-sm font-bold text-amber-200/90 mb-6 text-center line-clamp-1">
				{t("simulator.stage.slideToTear")}
			</p>

			{/* Foil Booster Pack */}
			<div className="relative w-64 sm:w-72 select-none mb-7">
				{/* Progressive aura behind pack */}
				<div
					className="absolute -inset-6 rounded-3xl blur-2xl pointer-events-none transition-opacity duration-150"
					style={{
						background: meta.seamGradient,
						opacity: torn ? (pack.maxTier >= TIER.FOIL ? 0.72 : 0.45) : progress * (pack.maxTier >= TIER.DOUBLE_RARE ? 0.55 : 0.25),
					}}
				/>

				{/* Top tearable foil strip */}
				<motion.div
					animate={
						torn
							? { x: 140, y: -90, rotate: 28, opacity: 0 }
							: { x: progress * 24, y: -progress * 10, rotate: progress * 8, opacity: 1 }
					}
					transition={torn ? { duration: 0.42, ease: "easeIn" } : { duration: 0.05 }}
					className="relative z-20 w-full box-border origin-right cursor-grab active:cursor-grabbing touch-none"
					onPointerDown={handlePointerDown}
					onPointerMove={handlePointerMove}
					onPointerUp={handlePointerUp}
					onPointerCancel={handlePointerUp}>
					<div className="sim-crimp-top w-full" />
					<div className="w-full box-border h-9 bg-gradient-to-r from-slate-700 via-slate-500 to-slate-700 flex items-center justify-between px-3 border-x border-white/25 relative overflow-hidden">
						<div className="absolute inset-0 sim-foil-sheen pointer-events-none" />
						<span className="relative z-10 text-[9px] font-black tracking-[0.2em] uppercase text-white/85">
							TEAR
						</span>
						<ChevronRight size={14} className="relative z-10 text-amber-300" />
					</div>
				</motion.div>

				{/* Light leak tear seam */}
				<div
					ref={trackRef}
					onPointerDown={handlePointerDown}
					onPointerMove={handlePointerMove}
					onPointerUp={handlePointerUp}
					onPointerCancel={handlePointerUp}
					className="relative z-30 w-full box-border h-5 -my-1 flex items-center cursor-grab active:cursor-grabbing touch-none">
					{/* Base dashed line */}
					<div className="w-full h-[2px] border-t-2 border-dashed border-white/60" />
					{/* Glowing light beam leaking from tear */}
					<div
						className="absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full pointer-events-none transition-all duration-75"
						style={{
							height: torn ? "22px" : `${4 + progress * 12}px`,
							background: meta.seamGradient,
							opacity: seamGlowOpacity,
							boxShadow: `0 0 ${torn ? 36 : 10 + progress * 22}px ${meta.glow}`,
							filter: "blur(1px)",
						}}
					/>
					{/* Tear slider handle */}
					{!torn && (
						<div
							style={{ left: `calc(${progress * 100}% - ${progress * 28}px)` }}
							className="absolute top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white text-slate-950 shadow-[0_0_16px_rgba(255,255,255,0.85)] flex items-center justify-center pointer-events-none">
							<ChevronRight size={15} strokeWidth={3} />
						</div>
					)}
				</div>

				{/* Pack main body with real official box art */}
				<div className="relative z-10 w-full box-border h-[330px] sm:h-[365px] overflow-hidden border-x border-white/25 bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 shadow-[0_25px_70px_rgba(0,0,0,0.9)] flex flex-col items-center justify-center px-3 pt-4 pb-16">
					<ProductBoxArt
						imageUrl={boxImageUrl}
						productName={productName}
						formatType={formatType}
						variant="pack"
						className="w-full h-full"
					/>
					<div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-slate-950/35 pointer-events-none" />
					<div className="absolute inset-0 sim-foil-sheen pointer-events-none opacity-80" />
					<div className="absolute bottom-4 inset-x-3 text-center pointer-events-none">
						<p className="text-[10px] font-black tracking-[0.25em] uppercase text-amber-300 drop-shadow mb-0.5">
							WEISS SCHWARZ
						</p>
						<p className="text-xs font-black text-white drop-shadow line-clamp-2">
							{productName}
						</p>
					</div>
				</div>

				<div className="sim-crimp-bottom relative z-10 w-full" />
			</div>

			<button
				type="button"
				disabled={torn}
				onClick={completeTear}
				className="text-xs font-bold text-white/75 hover:text-white underline underline-offset-4 transition-colors disabled:opacity-30">
				{t("simulator.stage.tapToTear")}
			</button>
		</div>
	);
}

PackTearStage.propTypes = {
	productName: PropTypes.string.isRequired,
	boxImageUrl: PropTypes.string,
	formatType: PropTypes.string,
	pack: PropTypes.object.isRequired,
	packNumber: PropTypes.number.isRequired,
	totalPacks: PropTypes.number.isRequired,
	onTorn: PropTypes.func.isRequired,
};
