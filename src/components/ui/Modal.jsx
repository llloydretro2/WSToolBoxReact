import React from "react";
import PropTypes from "prop-types";
import { Dialog, DialogPanel } from "@headlessui/react";

const SIZE_CLASSES = {
	sm: "max-w-sm",
	md: "max-w-md",
	lg: "max-w-2xl",
};

export default function Modal({
	open,
	onClose,
	size = "md",
	variant = "centered",
	panelClassName = "",
	children,
}) {
	if (variant === "fullscreen") {
		return (
			<Dialog open={open} onClose={onClose} className="relative z-[var(--z-modal)]">
				<DialogPanel className={panelClassName}>{children}</DialogPanel>
			</Dialog>
		);
	}

	return (
		<Dialog open={open} onClose={onClose} className="relative z-[var(--z-modal)]">
			<div className="fixed inset-0 bg-black/40 backdrop-blur-sm" aria-hidden="true" />
			<div className="fixed inset-0 flex items-center justify-center p-4 overflow-y-auto">
				<DialogPanel
					className={[
						"w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text)] shadow-2xl",
						SIZE_CLASSES[size],
						panelClassName,
					]
						.filter(Boolean)
						.join(" ")}>
					{children}
				</DialogPanel>
			</div>
		</Dialog>
	);
}

Modal.propTypes = {
	open: PropTypes.bool.isRequired,
	onClose: PropTypes.func.isRequired,
	size: PropTypes.oneOf(["sm", "md", "lg"]),
	variant: PropTypes.oneOf(["centered", "fullscreen"]),
	panelClassName: PropTypes.string,
	children: PropTypes.node,
};
