import React, { useState, useCallback, useEffect } from "react";
import PropTypes from "prop-types";
import LazyImage from "../LazyImage.jsx";

// Climax 卡片官方图是横版（7:5），旋转 90° 后刚好填满 5:7 竖版容器
const CLIMAX_IMG_STYLE = {
	position: "absolute",
	width: "140%",
	height: "71.43%",
	top: "14.285%",
	left: "-20%",
	transform: "rotate(90deg)",
	borderRadius: "0",
};

const NORMAL_IMG_STYLE = {
	position: "absolute",
	top: 0,
	left: 0,
	width: "100%",
	height: "100%",
	borderRadius: "0",
};

export default function CardImage({ src, alt, className = "" }) {
	const [isLandscape, setIsLandscape] = useState(false);

	useEffect(() => {
		setIsLandscape(false);
	}, [src]);

	const handleNaturalLoad = useCallback((w, h) => {
		if (w > h) setIsLandscape(true);
	}, []);

	return (
		<div className={`relative overflow-hidden ${className}`} style={{ aspectRatio: "5/7" }}>
			<LazyImage
				src={src}
				alt={alt}
				style={isLandscape ? CLIMAX_IMG_STYLE : NORMAL_IMG_STYLE}
				onNaturalLoad={handleNaturalLoad}
			/>
		</div>
	);
}

CardImage.propTypes = {
	src: PropTypes.string.isRequired,
	alt: PropTypes.string.isRequired,
	className: PropTypes.string,
};
