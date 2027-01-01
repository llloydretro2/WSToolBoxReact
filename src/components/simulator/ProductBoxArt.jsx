import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Package } from "lucide-react";

const FORMAT_TAG = {
	booster: "BOOSTER",
	extra: "EXTRA",
	premium: "PREMIUM",
};

export default function ProductBoxArt({
	imageUrl,
	productName,
	formatType = "booster",
	variant = "thumb",
	className = "",
}) {
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		setFailed(false);
	}, [imageUrl]);

	const showImage = Boolean(imageUrl) && !failed;
	const tag = FORMAT_TAG[formatType] || "BOOSTER";

	if (showImage) {
		return (
			<img
				src={imageUrl}
				alt={productName || ""}
				draggable={false}
				loading="lazy"
				referrerPolicy="no-referrer"
				onError={() => setFailed(true)}
				className={`object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.35)] select-none ${className}`}
			/>
		);
	}

	// Metallic collector emblem fallback (never uses a single card face)
	const paddingClass =
		variant === "box"
			? "p-5"
			: variant === "pack"
			? "p-4"
			: "p-2.5";

	return (
		<div
			className={`relative flex flex-col items-center justify-center text-center rounded-xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 border border-amber-300/35 ${paddingClass} ${className}`}>
			<div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.18),transparent_65%)] pointer-events-none" />
			<div className="relative z-10 flex flex-col items-center gap-1.5">
				<span className="text-[8px] sm:text-[9px] font-black tracking-[0.26em] uppercase text-amber-300/90">
					WEISS SCHWARZ
				</span>
				<Package
					size={variant === "thumb" ? 20 : 28}
					className="text-amber-300/75"
				/>
				<p
					className={`font-black text-white leading-snug line-clamp-3 ${
						variant === "thumb" ? "text-[10px]" : "text-xs sm:text-sm"
					}`}>
					{productName}
				</p>
				<span className="text-[8px] font-black tracking-widest uppercase px-2 py-0.5 rounded-full bg-amber-300/15 text-amber-200 border border-amber-300/30">
					{tag}
				</span>
			</div>
		</div>
	);
}

ProductBoxArt.propTypes = {
	imageUrl: PropTypes.string,
	productName: PropTypes.string,
	formatType: PropTypes.string,
	variant: PropTypes.oneOf(["thumb", "box", "pack"]),
	className: PropTypes.string,
};
