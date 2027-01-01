import React from "react";
import PropTypes from "prop-types";

const SIZE_CLASSES = {
	sm: "max-w-lg",
	md: "max-w-3xl",
	lg: "max-w-5xl",
	xl: "max-w-7xl",
};

export default function PageShell({ size = "md", className = "", children }) {
	return (
		<div className={`${SIZE_CLASSES[size]} mx-auto px-4 sm:px-6 pb-8 sm:py-10 ${className}`.trim()}>
			{children}
		</div>
	);
}

PageShell.propTypes = {
	size: PropTypes.oneOf(["sm", "md", "lg", "xl"]),
	className: PropTypes.string,
	children: PropTypes.node.isRequired,
};
