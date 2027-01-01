import React from "react";
import PropTypes from "prop-types";

const SPINNER_SIZES = {
	sm: "w-4 h-4 border-2",
	md: "w-6 h-6 border-2",
	lg: "w-8 h-8 border-[3px]",
};

export function Spinner({ size = "sm", className = "" }) {
	return (
		<div
			role="status"
			aria-label="Loading"
			className={[
				"rounded-full border-[var(--border)] border-t-[var(--accent)] animate-spin",
				SPINNER_SIZES[size],
				className,
			]
				.filter(Boolean)
				.join(" ")}
		/>
	);
}

Spinner.propTypes = {
	size: PropTypes.oneOf(["sm", "md", "lg"]),
	className: PropTypes.string,
};

export function EmptyState({ icon: Icon, title, description, action, className = "" }) {
	return (
		<div
			className={[
				"flex flex-col items-center justify-center text-center py-10 px-4 gap-2",
				"rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-tint)]",
				className,
			]
				.filter(Boolean)
				.join(" ")}>
			{Icon && (
				<div className="w-10 h-10 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mb-1">
					<Icon size={18} />
				</div>
			)}
			{title && <p className="text-sm font-bold text-[var(--text)]">{title}</p>}
			{description && (
				<p className="text-xs text-[var(--text-muted)] max-w-sm leading-relaxed">{description}</p>
			)}
			{action && <div className="mt-2">{action}</div>}
		</div>
	);
}

EmptyState.propTypes = {
	icon: PropTypes.elementType,
	title: PropTypes.node,
	description: PropTypes.node,
	action: PropTypes.node,
	className: PropTypes.string,
};
