import { useState } from "react";
import PropTypes from "prop-types";
import { Plus, Check, X as XIcon, Pencil, Trash2 } from "lucide-react";

const TagsPanel = ({ tags, onCreateTag, onRenameTag, onDeleteTag, t }) => {
	const [newTagInput, setNewTagInput] = useState("");
	const [editingTag, setEditingTag] = useState(null);
	const [editingTagValue, setEditingTagValue] = useState("");
	const [deletingTag, setDeletingTag] = useState(null);

	const handleCreate = async () => {
		const trimmed = newTagInput.trim();
		if (!trimmed) return;
		const created = await onCreateTag(trimmed);
		if (created) setNewTagInput("");
	};

	const handleRename = async (oldName) => {
		const newName = editingTagValue.trim();
		if (!newName || newName === oldName) {
			setEditingTag(null);
			return;
		}
		await onRenameTag(oldName, newName);
		setEditingTag(null);
	};

	const handleDelete = async (name) => {
		const deleted = await onDeleteTag(name);
		if (deleted) setDeletingTag(null);
	};

	return (
		<div className="mt-3 border border-[var(--border)] rounded-2xl p-4 bg-[var(--surface)] backdrop-blur-md">
			<div className="flex items-center gap-3 mb-3">
				<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
					{t("record.tags.panelTitle")}
				</span>
				<div className="flex-1 border-t border-[var(--border)]" />
			</div>

			{/* Create new tag */}
			<div className="flex gap-2 mb-3">
				<input
					value={newTagInput}
					onChange={(e) => setNewTagInput(e.target.value)}
					onKeyDown={(e) => e.key === "Enter" && handleCreate()}
					placeholder={t("record.tags.inputPlaceholder")}
					className="flex-1 bg-transparent border border-[var(--border)] rounded-lg px-3 py-1.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
				/>
				<button
					onClick={handleCreate}
					disabled={!newTagInput.trim()}
					className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
					<Plus size={14} />
				</button>
			</div>

			{/* Tag list */}
			{tags.length === 0 ? (
				<p className="text-sm text-[var(--text-muted)] text-center py-2">{t("record.tags.empty")}</p>
			) : (
				<div className="flex flex-col gap-1.5">
					{tags.map((tag) => (
						<div key={tag} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--card-background)]">
							{editingTag === tag ? (
								<input
									autoFocus
									value={editingTagValue}
									onChange={(e) => setEditingTagValue(e.target.value)}
									onKeyDown={(e) => {
										if (e.key === "Enter") handleRename(tag);
										if (e.key === "Escape") setEditingTag(null);
									}}
									className="flex-1 bg-transparent border-b border-[var(--text-muted)] text-sm text-[var(--text)] focus:outline-none"
								/>
							) : deletingTag === tag ? (
								<span className="flex-1 text-sm font-medium text-[var(--error)]">
									{t("record.tags.confirmDelete", { name: tag })}
								</span>
							) : (
								<span className="flex-1 text-sm font-medium text-[var(--text)]">{tag}</span>
							)}

							{editingTag === tag ? (
								<>
									<button onClick={() => handleRename(tag)} className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"><Check size={13} /></button>
									<button onClick={() => setEditingTag(null)} className="text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"><XIcon size={13} /></button>
								</>
							) : deletingTag === tag ? (
								<>
									<button onClick={() => handleDelete(tag)} className="text-[11px] font-bold text-[var(--error)] hover:text-red-700 transition-colors">{t("record.tags.yes")}</button>
									<button onClick={() => setDeletingTag(null)} className="text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">{t("record.tags.no")}</button>
								</>
							) : (
								<>
									<button onClick={() => { setEditingTag(tag); setEditingTagValue(tag); setDeletingTag(null); }} className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"><Pencil size={13} /></button>
									<button onClick={() => { setDeletingTag(tag); setEditingTag(null); }} className="text-[var(--text-muted)] hover:text-[var(--danger-strong)] transition-colors"><Trash2 size={13} /></button>
								</>
							)}
						</div>
					))}
				</div>
			)}
		</div>
	);
};

TagsPanel.propTypes = {
	tags: PropTypes.arrayOf(PropTypes.string).isRequired,
	onCreateTag: PropTypes.func.isRequired,
	onRenameTag: PropTypes.func.isRequired,
	onDeleteTag: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};

export default TagsPanel;
