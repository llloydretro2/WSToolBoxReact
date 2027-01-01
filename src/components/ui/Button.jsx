import React from "react";
import PropTypes from "prop-types";

const VARIANT_CLASSES = {
	primary:
		"bg-[var(--accent)] text-[var(--accent-fg)] border border-transparent hover:bg-[var(--accent-hover)] shadow-sm",
	secondary:
		"bg-[var(--surface-solid)] text-[var(--text)] border border-[var(--border)] hover:bg-[var(--surface-tint)] hover:border-[var(--border-strong)]",
	ghost:
		"bg-transparent text-[var(--text-secondary)] border border-transparent hover:text-[var(--text)] hover:bg-[var(--surface-tint)]",
	danger:
		"bg-[var(--danger-tint)] text-[var(--danger-strong)] border border-[var(--danger)]/30 hover:bg-[var(--danger)] hover:text-white",
};

const SIZE_CLASSES = {
	sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
	md: "px-4 py-2 text-sm rounded-xl gap-2",
	lg: "px-5 py-3 text-sm rounded-xl gap-2",
};

export default function Button({
	variant = "primary",
	size = "md",
	type = "button",
	className = "",
	children,
	...rest
}) {
	return (
		<button
			type={type}
			className={[
				"inline-flex items-center justify-center font-bold select-none",
				"transition-all duration-150 active:scale-[0.98]",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)]",
				"disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100",
				VARIANT_CLASSES[variant],
				SIZE_CLASSES[size],
				className,
			]
				.filter(Boolean)
				.join(" ")}
			{...rest}>
			{children}
		</button>
	);
}

Button.propTypes = {
	variant: PropTypes.oneOf(["primary", "secondary", "ghost", "danger"]),
	size: PropTypes.oneOf(["sm", "md", "lg"]),
	type: PropTypes.oneOf(["button", "submit", "reset"]),
	className: PropTypes.string,
	children: PropTypes.node.isRequired,
};
