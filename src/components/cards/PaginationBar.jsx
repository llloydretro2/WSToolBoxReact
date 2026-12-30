import React from "react";
import PropTypes from "prop-types";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function PaginationBar({ page, totalPages, onPageChange }) {
	const pages = [];
	if (totalPages <= 7) {
		for (let i = 1; i <= totalPages; i++) pages.push(i);
	} else {
		const left = Math.max(2, page - 1);
		const right = Math.min(totalPages - 1, page + 1);
		pages.push(1);
		if (left > 2) pages.push("…");
		for (let i = left; i <= right; i++) pages.push(i);
		if (right < totalPages - 1) pages.push("…");
		pages.push(totalPages);
	}

	return (
		<div className="flex items-center justify-center gap-1 mt-8 flex-wrap">
			<button
				onClick={() => onPageChange(page - 1)}
				disabled={page <= 1}
				className="flex items-center px-3 py-2 rounded-lg border border-[var(--border)] text-sm font-bold text-[var(--text)] hover:bg-[var(--card-background)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
				<ChevronLeft size={14} />
			</button>
			{pages.map((p, i) =>
				p === "…" ? (
					<span key={`el-${i}`} className="px-2 text-sm text-[var(--text-muted)]">…</span>
				) : (
					<button
						key={p}
						onClick={() => onPageChange(p)}
						className={`w-9 h-9 rounded-lg text-sm font-bold transition-colors ${
							p === page
								? "bg-[var(--text)] text-[var(--background)]"
								: "border border-[var(--border)] text-[var(--text)] hover:bg-[var(--card-background)]"
						}`}>
						{p}
					</button>
				)
			)}
			<button
				onClick={() => onPageChange(page + 1)}
				disabled={page >= totalPages}
				className="flex items-center px-3 py-2 rounded-lg border border-[var(--border)] text-sm font-bold text-[var(--text)] hover:bg-[var(--card-background)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
				<ChevronRight size={14} />
			</button>
		</div>
	);
}

PaginationBar.propTypes = {
	page: PropTypes.number.isRequired,
	totalPages: PropTypes.number.isRequired,
	onPageChange: PropTypes.func.isRequired,
};
