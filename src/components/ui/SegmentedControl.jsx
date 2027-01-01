import React from "react";
import PropTypes from "prop-types";

const SIZE_CLASSES = {
	sm: "px-2.5 py-1 text-[10px]",
	md: "px-3.5 py-1.5 text-xs",
};

export default function SegmentedControl({
	options,
	value,
	onChange,
	size = "sm",
	fullWidth = false,
	ariaLabel,
	className = "",
}) {
	return (
		<div
			role="tablist"
			aria-label={ariaLabel}
			className={[
				"inline-flex items-center p-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface-tint)] gap-0.5",
				fullWidth ? "w-full" : "",
				className,
			]
				.filter(Boolean)
				.join(" ")}>
			{options.map((option) => {
				const selected = option.value === value;
				return (
					<button
						key={option.value}
						type="button"
						role="tab"
						aria-selected={selected}
						disabled={option.disabled}
						onClick={() => onChange(option.value)}
						className={[
							"rounded-md font-bold whitespace-nowrap transition-all duration-150 select-none",
							"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)]",
							"disabled:opacity-40 disabled:cursor-not-allowed",
							fullWidth ? "flex-1 justify-center inline-flex items-center" : "",
							SIZE_CLASSES[size],
							selected
								? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm"
								: "text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-solid)]/60",
						]
							.filter(Boolean)
							.join(" ")}>
						{option.label}
					</button>
				);
			})}
		</div>
	);
}

SegmentedControl.propTypes = {
	options: PropTypes.arrayOf(
		PropTypes.shape({
			value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
			label: PropTypes.node.isRequired,
			disabled: PropTypes.bool,
		})
	).isRequired,
	value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
	onChange: PropTypes.func.isRequired,
	size: PropTypes.oneOf(["sm", "md"]),
	fullWidth: PropTypes.bool,
	ariaLabel: PropTypes.string,
	className: PropTypes.string,
};
