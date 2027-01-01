import React from "react";
import PropTypes from "prop-types";

const VARIANT_CLASSES = {
	surface: "bg-[var(--surface)] backdrop-blur-md border border-[var(--border)]",
	elevated: "bg-[var(--surface-elevated)] backdrop-blur-md border border-[var(--border)] shadow-sm",
	tint: "bg-[var(--surface-tint)] border border-[var(--border)]",
	solid: "bg-[var(--surface-solid)] border border-[var(--border)]",
};

const PADDING_CLASSES = {
	none: "",
	sm: "p-3 sm:p-4",
	md: "p-4 sm:p-5",
	lg: "p-5 sm:p-6",
};

export default function Panel({
	variant = "surface",
	padding = "md",
	accentTop = false,
	className = "",
	children,
	...rest
}) {
	return (
		<div
			className={[
				"rounded-2xl overflow-hidden transition-colors duration-200",
				VARIANT_CLASSES[variant],
				PADDING_CLASSES[padding],
				accentTop ? "border-t-[3px] border-t-[var(--accent)]" : "",
				className,
			]
				.filter(Boolean)
				.join(" ")}
			{...rest}>
			{children}
		</div>
	);
}

Panel.propTypes = {
	variant: PropTypes.oneOf(["surface", "elevated", "tint", "solid"]),
	padding: PropTypes.oneOf(["none", "sm", "md", "lg"]),
	accentTop: PropTypes.bool,
	className: PropTypes.string,
	children: PropTypes.node,
};
