import React, { useState, useRef, useEffect, useCallback } from "react";
import PropTypes from "prop-types";

// 模块级共享 IntersectionObserver：查卡器一页 60 张卡共用一个观察器，
// 进入视口后立即 unobserve，避免为每张图创建独立观察器并持续监听。
const observerCallbacks = new WeakMap();
let sharedObserver = null;

function getSharedObserver() {
	if (sharedObserver || typeof IntersectionObserver === "undefined") {
		return sharedObserver;
	}
	sharedObserver = new IntersectionObserver(
		(entries) => {
			entries.forEach((entry) => {
				if (entry.isIntersecting) {
					const cb = observerCallbacks.get(entry.target);
					if (cb) {
						cb();
						observerCallbacks.delete(entry.target);
					}
					sharedObserver.unobserve(entry.target);
				}
			});
		},
		{ threshold: 0.1, rootMargin: "200px" }
	);
	return sharedObserver;
}

const LazyImage = ({
	src,
	alt,
	className = "",
	style = {},
	onClick,
	onNaturalLoad,
	...props
}) => {
	const [isInView, setIsInView] = useState(
		() => typeof IntersectionObserver === "undefined"
	);
	const [isLoaded, setIsLoaded] = useState(false);
	const [hasError, setHasError] = useState(false);
	const imgRef = useRef(null);

	useEffect(() => {
		setIsLoaded(false);
		setHasError(false);
	}, [src]);

	useEffect(() => {
		if (isInView) return;
		const el = imgRef.current;
		const observer = getSharedObserver();
		if (!el || !observer) return;

		observerCallbacks.set(el, () => setIsInView(true));
		observer.observe(el);

		return () => {
			observerCallbacks.delete(el);
			observer.unobserve(el);
		};
	}, [isInView]);

	const handleLoad = useCallback((e) => {
		setIsLoaded(true);
		setHasError(false);
		onNaturalLoad?.(e.target.naturalWidth, e.target.naturalHeight);
	}, [onNaturalLoad]);

	const handleError = useCallback(() => {
		setIsLoaded(false);
		setHasError(true);
	}, []);

	const hasExplicitSize = style && (style.height || style.minHeight);
	const containerStyle = {
		position: "relative",
		width: "100%",
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		borderRadius: "4px",
		...style,
	};

	if (!hasExplicitSize) {
		containerStyle.minHeight = "200px";
	}

	const imageStyle = {
		width: "100%",
		height: "100%",
		objectFit: (style && style.objectFit) || "cover",
		opacity: isLoaded ? 1 : 0,
		transition: "opacity 0.3s ease-in-out",
		borderRadius: "4px",
		cursor: onClick ? "pointer" : "default",
	};

	return (
		<div
			ref={imgRef}
			className={className}
			style={containerStyle}
			onClick={onClick}>
			{/* Shimmer skeleton */}
			{!isLoaded && !hasError && (
				<div className="absolute inset-0 animate-pulse bg-[var(--card-background)]"
				     style={{ borderRadius: "4px" }} />
			)}

			{/* Error fallback */}
			{hasError && (
				<div
					className="absolute inset-0 flex items-center justify-center bg-[var(--card-background)] text-[var(--text-muted)] text-[11px] font-medium px-2 text-center select-none"
					style={{ borderRadius: "4px", cursor: onClick ? "pointer" : "default" }}
				>
					—
				</div>
			)}

			{/* 实际图片 */}
			{isInView && !hasError && (
				<img
					src={src}
					alt={alt}
					decoding="async"
					onLoad={handleLoad}
					onError={handleError}
					style={imageStyle}
					{...props}
				/>
			)}
		</div>
	);
};

LazyImage.propTypes = {
	src: PropTypes.string.isRequired,
	alt: PropTypes.string.isRequired,
	className: PropTypes.string,
	style: PropTypes.object,
	onClick: PropTypes.func,
	onNaturalLoad: PropTypes.func,
};

export default LazyImage;
