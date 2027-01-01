import React, { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { motion, AnimatePresence } from "framer-motion";
import { TIER, getTierMeta, isClimaxCard } from "../../utils/wsSimulator/rarityTiers.js";

// Climax official art is landscape (7:5); rotating 90° fills a 5:7 portrait frame with zero black bars.
const CLIMAX_ROTATED_IMG_STYLE = {
	position: "absolute",
	width: "140%",
	height: "71.43%",
	top: "14.285%",
	left: "-20%",
	transform: "rotate(90deg)",
	objectFit: "cover",
};

const PARTICLE_COLORS = {
	[TIER.RARE]: ["#f8fafc", "#cbd5e1"],
	[TIER.DOUBLE_RARE]: ["#818cf8", "#c084fc", "#60a5fa", "#e0e7ff"],
	[TIER.FOIL]: ["#fde68a", "#fbbf24", "#f59e0b", "#fffbeb"],
	[TIER.SIGNATURE]: ["#fb923c", "#facc15", "#ffffff", "#fb7185", "#fde047"],
	[TIER.CHASE]: ["#f43f5e", "#facc15", "#34d399", "#38bdf8", "#a855f7", "#ffffff"],
};

function seededPseudo(seed) {
	const x = Math.sin(seed * 9301 + 49297) * 233280;
	return x - Math.floor(x);
}

export function RarityBadge({ rarity, tier, size = "sm" }) {
	const meta = getTierMeta(tier);
	const sizeClass =
		size === "lg"
			? "text-sm sm:text-base px-4 py-1 tracking-widest border-2"
			: size === "md"
			? "text-xs px-2.5 py-0.5 tracking-wider border"
			: "text-[10px] px-1.5 py-0.5 tracking-wide border";

	return (
		<span
			className={`inline-flex items-center justify-center rounded-full font-black uppercase leading-none select-none ${meta.badgeClass} ${sizeClass}`}>
			{rarity || "C"}
		</span>
	);
}

RarityBadge.propTypes = {
	rarity: PropTypes.string,
	tier: PropTypes.number.isRequired,
	size: PropTypes.oneOf(["sm", "md", "lg"]),
};

export function HoloCard({
	card,
	tier,
	onClick,
	className = "",
	showBadge = false,
	aspectClass = "aspect-[5/7]",
	climaxMode = "rotate",
}) {
	const meta = getTierMeta(tier);
	const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
	const [naturalLandscape, setNaturalLandscape] = useState(false);

	useEffect(() => {
		setNaturalLandscape(false);
	}, [card?.image_url]);

	const isLandscape = isClimaxCard(card) || naturalLandscape;
	const resolvedAspect =
		isLandscape && climaxMode === "landscape" ? "aspect-[7/5]" : aspectClass;
	const rotateClimax = isLandscape && climaxMode === "rotate";

	const handleMove = (e) => {
		if (tier < TIER.DOUBLE_RARE) return;
		const rect = e.currentTarget.getBoundingClientRect();
		const px = (e.clientX - rect.left) / Math.max(1, rect.width);
		const py = (e.clientY - rect.top) / Math.max(1, rect.height);
		setTilt({
			rx: (0.5 - py) * (tier >= TIER.SIGNATURE ? 18 : 12),
			ry: (px - 0.5) * (tier >= TIER.SIGNATURE ? 18 : 12),
			gx: px * 100,
			gy: py * 100,
			active: true,
		});
	};

	const handleLeave = () => {
		setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
	};

	const ringStyle =
		tier >= TIER.DOUBLE_RARE
			? {
					boxShadow: `0 0 ${tier >= TIER.CHASE ? 30 : tier >= TIER.SIGNATURE ? 24 : 14}px ${meta.glow}`,
			  }
			: undefined;

	return (
		<div
			onClick={onClick}
			onPointerMove={handleMove}
			onPointerLeave={handleLeave}
			style={{
				transform: tilt.active
					? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.03)`
					: undefined,
				transition: tilt.active ? "transform 80ms linear" : "transform 280ms ease-out",
				...ringStyle,
			}}
			className={`relative rounded-xl overflow-hidden bg-slate-900 select-none ${
				onClick ? "cursor-pointer" : ""
			} ${className}`}>
			<div className={`relative w-full ${resolvedAspect} overflow-hidden`}>
				{card?.image_url ? (
					<img
						src={card.image_url}
						alt={card.name || card.cardno}
						draggable={false}
						onLoad={(e) => {
							if (e.currentTarget.naturalWidth > e.currentTarget.naturalHeight) {
								setNaturalLandscape(true);
							}
						}}
						style={rotateClimax ? CLIMAX_ROTATED_IMG_STYLE : undefined}
						className={rotateClimax ? "" : "w-full h-full object-cover"}
					/>
				) : (
					<div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-white/70 bg-slate-800">
						{card?.name || card?.cardno}
					</div>
				)}

				{/* Holographic overlay for Foil+ */}
				{tier >= TIER.FOIL && (
					<div
						className={`absolute inset-0 pointer-events-none ${
							tier >= TIER.CHASE
								? "sim-holo-prism opacity-70"
								: tier >= TIER.SIGNATURE
								? "sim-holo-gold opacity-65"
								: "sim-holo-gold opacity-40"
						}`}
					/>
				)}

				{/* Pointer specular glare */}
				{tilt.active && tier >= TIER.DOUBLE_RARE && (
					<div
						className="absolute inset-0 pointer-events-none"
						style={{
							background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.48), transparent 55%)`,
						}}
					/>
				)}

				{/* Tier border frame */}
				{tier >= TIER.DOUBLE_RARE && (
					<div
						className="absolute inset-0 rounded-xl pointer-events-none"
						style={{
							border: tier >= TIER.CHASE ? "2px solid #f472b6" : tier >= TIER.SIGNATURE ? "2px solid #fbbf24" : `1.5px solid ${meta.primary}`,
						}}
					/>
				)}

				{showBadge && (
					<div className="absolute top-1.5 right-1.5 pointer-events-none">
						<RarityBadge rarity={card?.rarity} tier={tier} size="sm" />
					</div>
				)}
			</div>
		</div>
	);
}

HoloCard.propTypes = {
	card: PropTypes.object.isRequired,
	tier: PropTypes.number.isRequired,
	onClick: PropTypes.func,
	className: PropTypes.string,
	showBadge: PropTypes.bool,
	aspectClass: PropTypes.string,
	climaxMode: PropTypes.oneOf(["rotate", "landscape"]),
};

export function TierBurstOverlay({ tier, triggerKey }) {
	const meta = getTierMeta(tier);
	const particles = useMemo(() => {
		const count = meta.particleCount;
		const colors = PARTICLE_COLORS[tier] || PARTICLE_COLORS[TIER.RARE];
		return Array.from({ length: count }, (_, i) => {
			const angle = (Math.PI * 2 * i) / Math.max(1, count) + (seededPseudo(i + 1) - 0.5) * 0.35;
			const dist = (tier >= TIER.CHASE ? 260 : tier >= TIER.SIGNATURE ? 200 : 140) * (0.45 + seededPseudo(i + 11) * 0.75);
			const size = (tier >= TIER.CHASE ? 10 : 7) * (0.55 + seededPseudo(i + 23) * 0.9);
			return {
				id: i,
				tx: Math.cos(angle) * dist,
				ty: Math.sin(angle) * dist,
				size,
				color: colors[i % colors.length],
				delay: seededPseudo(i + 37) * 0.08,
				duration: 0.55 + seededPseudo(i + 53) * 0.45,
			};
		});
	}, [tier, meta.particleCount]);

	return (
		<AnimatePresence>
			{tier >= TIER.RARE && (
				<motion.div
					key={`${triggerKey}-${tier}`}
					initial={{ opacity: 1 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-center z-20">
					{/* Rotating sunburst beams for Foil+ */}
					{tier >= TIER.FOIL && (
						<motion.div
							initial={{ opacity: 0, scale: 0.4 }}
							animate={{ opacity: tier >= TIER.CHASE ? 0.55 : tier >= TIER.SIGNATURE ? 0.4 : 0.25, scale: 1.8 }}
							transition={{ duration: 0.55, ease: "easeOut" }}
							className={`absolute w-[620px] h-[620px] rounded-full ${
								tier >= TIER.CHASE ? "sim-sunburst-rainbow" : "sim-sunburst"
							}`}
							style={{
								maskImage: "radial-gradient(circle, black 10%, transparent 65%)",
								WebkitMaskImage: "radial-gradient(circle, black 10%, transparent 65%)",
							}}
						/>
					)}

					{/* White flash burst on Signature / Chase */}
					{tier >= TIER.SIGNATURE && (
						<div
							className="absolute inset-0"
							style={{
								background:
									tier >= TIER.CHASE
										? "radial-gradient(circle, rgba(255,255,255,0.92), rgba(236,72,153,0.45) 45%, transparent 75%)"
										: "radial-gradient(circle, rgba(255,251,235,0.85), rgba(245,158,11,0.35) 45%, transparent 75%)",
								animation: `sim-flash-burst ${tier >= TIER.CHASE ? "0.7s" : "0.48s"} ease-out forwards`,
							}}
						/>
					)}

					{/* Expanding shockwave ring */}
					{tier >= TIER.DOUBLE_RARE && (
						<motion.div
							initial={{ scale: 0.2, opacity: 0.9 }}
							animate={{ scale: tier >= TIER.CHASE ? 3.2 : 2.3, opacity: 0 }}
							transition={{ duration: 0.65, ease: "easeOut" }}
							className="absolute w-36 h-36 rounded-full"
							style={{
								border: `3px solid ${meta.primary}`,
								boxShadow: `0 0 28px ${meta.glow}`,
							}}
						/>
					)}

					{/* Radial particles */}
					{particles.map((p) => (
						<motion.span
							key={p.id}
							initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
							animate={{ x: p.tx, y: p.ty, scale: 0, opacity: 0 }}
							transition={{ duration: p.duration, delay: p.delay, ease: "easeOut" }}
							style={{
								position: "absolute",
								width: p.size,
								height: p.size,
								borderRadius: p.id % 3 === 0 ? "2px" : "9999px",
								backgroundColor: p.color,
								boxShadow: `0 0 8px ${p.color}`,
							}}
						/>
					))}
				</motion.div>
			)}
		</AnimatePresence>
	);
}

TierBurstOverlay.propTypes = {
	tier: PropTypes.number.isRequired,
	triggerKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
};
