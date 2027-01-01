import React, { useRef, useState } from "react";
import PropTypes from "prop-types";
import { Plus, X as XIcon } from "lucide-react";
import { useLocale } from "../../contexts/LocaleContext";
import PortalDropdown from "./PortalDropdown.jsx";

export default function TagSelector({ selected, available, onChange, onCreateTag }) {
	const { t } = useLocale();
	const [open, setOpen] = useState(false);
	const [newTag, setNewTag] = useState("");
	const [creating, setCreating] = useState(false);
	const addBtnRef = useRef(null);
	const unselected = available.filter((tg) => !selected.includes(tg));

	const remove = (tag) => onChange(selected.filter((tg) => tg !== tag));
	const add = (tag) => { onChange([...selected, tag]); setOpen(false); };

	const handleCreateInline = async () => {
		if (!onCreateTag) return;
		const trimmed = newTag.trim();
		if (!trimmed || creating) return;
		if (available.includes(trimmed)) {
			if (!selected.includes(trimmed)) onChange([...selected, trimmed]);
			setNewTag("");
			setOpen(false);
			return;
		}
		setCreating(true);
		const ok = await onCreateTag(trimmed);
		setCreating(false);
		if (ok) {
			if (!selected.includes(trimmed)) onChange([...selected, trimmed]);
			setNewTag("");
			setOpen(false);
		}
	};

	const canOpen = unselected.length > 0 || Boolean(onCreateTag);

	return (
		<div className="relative">
			<div className="flex flex-wrap gap-1.5 min-h-[36px] border border-[var(--border)] rounded-lg px-2 py-1.5 bg-transparent">
				{selected.map((tag) => (
					<span key={tag} className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--card-background)] border border-[var(--border)] text-[11px] font-bold text-[var(--text)]">
						{tag}
						<button type="button" onClick={() => remove(tag)} className="text-[var(--text-muted)] hover:text-[var(--danger-strong)] transition-colors"><XIcon size={10} /></button>
					</span>
				))}
				{canOpen && (
					<button
						ref={addBtnRef}
						type="button"
						onClick={() => setOpen((v) => !v)}
						className="flex items-center gap-0.5 px-2 py-0.5 rounded-full border border-dashed border-[var(--border)] text-[11px] text-[var(--text-muted)] hover:bg-[var(--surface-tint)] hover:text-[var(--text)] transition-colors">
						<Plus size={10} /> {t("record.addButton")}
					</button>
				)}
			</div>
			{/* portal 而非 absolute：这个选择器就在 backdrop-blur-md 卡片内，
			    绝对定位的面板会被卡片的层叠上下文困住。详见 PortalDropdown 注释。 */}
			<PortalDropdown
				anchorRef={addBtnRef}
				open={open && canOpen}
				onClose={() => setOpen(false)}
				matchWidth={false}>
				<div className="min-w-[180px]">
					{unselected.map((tag) => (
						<button
							key={tag}
							type="button"
							onClick={() => add(tag)}
							className="w-full text-left px-3 py-2 text-sm text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
							{tag}
						</button>
					))}
					{onCreateTag && (
						<div className={`p-2 flex items-center gap-1.5 ${unselected.length > 0 ? "border-t border-[var(--border)]" : ""}`}>
							<input
								value={newTag}
								onChange={(e) => setNewTag(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === "Enter") {
										e.preventDefault();
										handleCreateInline();
									}
								}}
								placeholder={t("record.tags.createTagPlaceholder")}
								className="flex-1 min-w-0 bg-transparent border border-[var(--border)] rounded-md px-2 py-1 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
							/>
							<button
								type="button"
								disabled={!newTag.trim() || creating}
								onClick={handleCreateInline}
								className="shrink-0 px-2 py-1 rounded-md bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
								<Plus size={12} />
							</button>
						</div>
					)}
				</div>
			</PortalDropdown>
		</div>
	);
}

TagSelector.propTypes = {
	selected:    PropTypes.arrayOf(PropTypes.string).isRequired,
	available:   PropTypes.arrayOf(PropTypes.string).isRequired,
	onChange:    PropTypes.func.isRequired,
	onCreateTag: PropTypes.func,
};
