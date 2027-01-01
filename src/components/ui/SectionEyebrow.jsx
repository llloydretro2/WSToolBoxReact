import React from "react";
import PropTypes from "prop-types";

export default function SectionEyebrow({ className = "", children }) {
	return (
		<span
			className={[
				"text-[10px] font-black tracking-widest uppercase text-[var(--text-muted)]",
				className,
			]
				.filter(Boolean)
				.join(" ")}>
			{children}
		</span>
	);
}

SectionEyebrow.propTypes = {
	className: PropTypes.string,
	children: PropTypes.node.isRequired,
};
