import PropTypes from "prop-types";
import { ChevronDown, X as XIcon, Calendar } from "lucide-react";
import RecordDialog from "./RecordDialog.jsx";
import StatsCardView from "./StatsCard.jsx";
import { EXPORT_MODULE_IDS, EXPORT_CARD_THEMES } from "./exportModules.js";
import CommittedField from "./CommittedField.jsx";
import SeriesCombobox from "./SeriesCombobox.jsx";
import TagSelector from "./TagSelector.jsx";
import TagsPanel from "./TagsPanel.jsx";

const fieldRefShape = PropTypes.shape({
	current: PropTypes.shape({
		unlock: PropTypes.func,
	}),
});

const suggestionShape = PropTypes.shape({
	value: PropTypes.string.isRequired,
	count: PropTypes.number,
});

const getLocalTodayYmd = () => {
	const d = new Date();
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, "0");
	const day = String(d.getDate()).padStart(2, "0");
	return `${y}-${m}-${day}`;
};

export const TagsManageDialog = ({ tags, onCreateTag, onRenameTag, onDeleteTag, onClose, t }) => (
	<RecordDialog
		open
		onClose={onClose}
		panelClassName="bg-[var(--surface-elevated)] border border-[var(--border)] rounded-2xl shadow-xl w-full max-w-md mx-4 overflow-hidden flex flex-col max-h-[85vh]">
		<div className="px-5 py-4 bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-between shrink-0">
			<p className="font-bold text-base">{t("record.tags.panelButton")}</p>
			<button type="button" onClick={onClose} className="opacity-80 hover:opacity-100 transition-opacity">
				<XIcon size={16} />
			</button>
		</div>
		<div className="p-4 overflow-y-auto flex-1">
			<TagsPanel
				tags={tags}
				onCreateTag={onCreateTag}
				onRenameTag={onRenameTag}
				onDeleteTag={onDeleteTag}
				t={t}
			/>
		</div>
		<div className="px-5 py-3 border-t border-[var(--border)] flex justify-end shrink-0">
			<button
				type="button"
				onClick={onClose}
				className="px-5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold hover:bg-[var(--accent-hover)] transition-colors">
				{t("record.stats.close")}
			</button>
		</div>
	</RecordDialog>
);

TagsManageDialog.propTypes = {
	tags: PropTypes.arrayOf(PropTypes.string).isRequired,
	onCreateTag: PropTypes.func.isRequired,
	onRenameTag: PropTypes.func.isRequired,
	onDeleteTag: PropTypes.func.isRequired,
	onClose: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};

export const ExportDialog = ({
	step,
	selected,
	cardTheme,
	onChangeCardTheme,
	onChangeSelected,
	onStepChange,
	onClose,
	onExportCard,
	cardRef,
	cardStats,
	username,
	dateLabel,
	formatSeries,
	t,
}) => {
	const modules = EXPORT_MODULE_IDS.map((m) => ({
		...m,
		label: t(`record.exportModules.${m.id}`) || m.id,
	}));

	if (step === "select") {
		return (
			<RecordDialog
				open
				onClose={onClose}
				panelClassName="bg-[var(--surface-elevated)] border border-[var(--border)] rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4 flex flex-col gap-4">
				<p className="text-base font-bold text-[var(--text)]">{t("record.export.title")}</p>
				<div className="flex flex-col gap-1.5">
					{modules.map((m) => (
						<label key={m.id} className="flex items-center gap-3 cursor-pointer py-1">
							<input
								type="checkbox"
								checked={selected.includes(m.id)}
								onChange={(e) => onChangeSelected(
									e.target.checked
										? [...selected, m.id]
										: selected.filter((id) => id !== m.id)
								)}
								className="w-4 h-4 accent-[var(--accent)]"
							/>
							<span className="text-sm text-[var(--text)]">{m.label}</span>
						</label>
					))}
				</div>
				<div className="flex gap-2 pt-1">
					<button
						type="button"
						onClick={onClose}
						className="flex-1 py-2 rounded-xl border border-[var(--border)] text-sm font-bold text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
						{t("record.export.cancel")}
					</button>
					<button
						type="button"
						onClick={() => onStepChange("preview")}
						disabled={selected.length === 0}
						className="flex-1 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
						{t("record.export.preview")}
					</button>
				</div>
			</RecordDialog>
		);
	}

	const activePal = EXPORT_CARD_THEMES[cardTheme] || EXPORT_CARD_THEMES.dark;

	return (
		<>
			<RecordDialog
				open
				onClose={() => onStepChange("select")}
				variant="fullscreen"
				panelClassName="fixed inset-0 flex flex-col"
				style={{ backgroundColor: activePal.backdrop }}>
				{/* Preview toolbar */}
				<div
					className="flex items-center justify-between px-5 py-3 shrink-0"
					style={{ borderBottom: `1px solid ${activePal.rule}` }}>
					<button
						type="button"
						onClick={() => onStepChange("select")}
						className="flex items-center gap-1.5 text-sm font-bold transition-opacity hover:opacity-100 opacity-80"
						style={{ color: activePal.text }}>
						<ChevronDown size={14} className="-rotate-90" />
						{t("record.export.back")}
					</button>

					<div className="flex items-center gap-2">
						<div
							className="inline-flex rounded-full p-0.5"
							style={{ border: `1px solid ${activePal.rule}`, backgroundColor: activePal.mod }}>
							{[
								{ key: "dark", label: t("record.export.themeDark") },
								{ key: "light", label: t("record.export.themeLight") },
							].map((opt) => (
								<button
									key={opt.key}
									type="button"
									onClick={() => onChangeCardTheme(opt.key)}
									className="px-3 py-1 rounded-full text-xs font-bold transition-colors"
									style={
										cardTheme === opt.key
											? { backgroundColor: activePal.accent, color: "#0b120d" }
											: { color: activePal.muted }
									}>
									{opt.label}
								</button>
							))}
						</div>
						<button
							type="button"
							onClick={onExportCard}
							className="px-4 py-1.5 rounded-full text-sm font-bold transition-opacity hover:opacity-90"
							style={{ backgroundColor: activePal.text, color: activePal.bg }}>
							{t("record.export.save")}
						</button>
					</div>
				</div>

				{/* Scrollable preview (display only, no ref) */}
				<div className="flex-1 overflow-y-auto flex justify-center items-start py-8 px-4">
					<div className="max-w-full overflow-x-auto">
						<StatsCardView
							selectedIds={selected}
							stats={cardStats}
							username={username}
							dateLabel={dateLabel}
							cardTheme={cardTheme}
							formatSeries={formatSeries}
						/>
					</div>
				</div>
			</RecordDialog>

			{/* Off-screen export node MUST stay outside RecordDialog to avoid inert flag */}
			<div style={{ position: "fixed", left: "-9999px", top: 0, pointerEvents: "none", opacity: 0, zIndex: -1 }}>
				<StatsCardView
					cardRef={cardRef}
					selectedIds={selected}
					stats={cardStats}
					username={username}
					dateLabel={dateLabel}
					cardTheme={cardTheme}
					formatSeries={formatSeries}
				/>
			</div>
		</>
	);
};

ExportDialog.propTypes = {
	step: PropTypes.oneOf(["select", "preview"]).isRequired,
	selected: PropTypes.arrayOf(PropTypes.string).isRequired,
	cardTheme: PropTypes.oneOf(["dark", "light"]).isRequired,
	onChangeCardTheme: PropTypes.func.isRequired,
	onChangeSelected: PropTypes.func.isRequired,
	onStepChange: PropTypes.func.isRequired,
	onClose: PropTypes.func.isRequired,
	onExportCard: PropTypes.func.isRequired,
	cardRef: PropTypes.shape({ current: PropTypes.any }).isRequired,
	cardStats: PropTypes.object.isRequired,
	username: PropTypes.string,
	dateLabel: PropTypes.string.isRequired,
	formatSeries: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};

export const EditRecordDialog = ({
	formState,
	onChangeFormState,
	fieldRefs,
	playerDeckSuggestions,
	opponentDeckSuggestions,
	tags,
	onCreateTag,
	onClose,
	onSave,
	t,
}) => {
	const todayYmd = getLocalTodayYmd();
	return (
		<RecordDialog
			open
			onClose={onClose}
			panelClassName="bg-[var(--surface-elevated)] border border-[var(--border)] rounded-2xl shadow-xl p-6 w-full max-w-md mx-4 flex flex-col gap-4 max-h-[90dvh] overflow-y-auto">
			<p className="text-base font-bold text-[var(--text)]">{t("record.edit.title")}</p>

			{/* Result */}
			<div>
				<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)] block mb-2">
					{t("record.form.resultLabel")}
				</span>
				<div className="flex gap-2">
					{[
						{ value: "win", label: t("record.form.result.win") },
						{ value: "lose", label: t("record.form.result.lose") },
						{ value: "doubleLose", label: t("record.form.result.doubleLose") },
					].map(({ value, label }) => (
						<button
							key={value}
							type="button"
							onClick={() => onChangeFormState((s) => ({ ...s, result: value }))}
							className={`flex-1 py-2 rounded-xl border-2 font-bold text-sm transition-all ${
								formState.result === value
									? value === "win" ? "bg-[var(--success)] border-[var(--success)] text-white"
										: value === "lose" ? "bg-[var(--error)] border-[var(--error)] text-white"
											: "bg-[var(--draw)] border-[var(--draw)] text-white"
									: "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-tint)]"
							}`}>
							{label}
						</button>
					))}
				</div>
			</div>

			{/* Goes first */}
			<div>
				<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)] block mb-2">
					{t("record.form.goesFirst.label")}
				</span>
				<div className="flex gap-2">
					{[
						{ value: true, label: t("record.form.goesFirst.first") },
						{ value: false, label: t("record.form.goesFirst.second") },
						{ value: null, label: t("record.form.goesFirst.unset") },
					].map(({ value, label }) => (
						<button
							key={String(value)}
							type="button"
							onClick={() => onChangeFormState((s) => ({ ...s, goesFirst: value }))}
							className={`flex-1 py-2 rounded-xl border-2 font-bold text-sm transition-all ${
								formState.goesFirst === value
									? "bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]"
									: "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-tint)]"
							}`}>
							{label}
						</button>
					))}
				</div>
			</div>

			{/* My deck — Series FIRST */}
			<SeriesCombobox
				ref={fieldRefs.playerSeries}
				id="edit-playerSeries"
				name="edit-playerSeries"
				label={t("record.form.mySeries")}
				clearLabel={t("record.form.clearField")}
				value={formState.playerSeries || ""}
				onChange={(key) => onChangeFormState((s) => ({ ...s, playerSeries: key ?? "" }))}
			/>
			<CommittedField
				ref={fieldRefs.playerDeckName}
				id="edit-playerDeckName"
				name="edit-playerDeckName"
				label={t("record.form.myDeckName")}
				clearLabel={t("record.form.clearField")}
				value={formState.playerDeckName || ""}
				onChange={(v) => onChangeFormState((s) => ({ ...s, playerDeckName: v }))}
				suggestions={playerDeckSuggestions}
			/>

			{/* Opponent deck — Series FIRST */}
			<SeriesCombobox
				ref={fieldRefs.opponentSeries}
				id="edit-opponentSeries"
				name="edit-opponentSeries"
				label={t("record.form.opponentSeries")}
				clearLabel={t("record.form.clearField")}
				value={formState.opponentSeries || ""}
				onChange={(key) => onChangeFormState((s) => ({ ...s, opponentSeries: key ?? "" }))}
			/>
			<CommittedField
				ref={fieldRefs.opponentDeckName}
				id="edit-opponentDeckName"
				name="edit-opponentDeckName"
				label={t("record.form.opponentDeckName")}
				clearLabel={t("record.form.clearField")}
				value={formState.opponentDeckName || ""}
				onChange={(v) => onChangeFormState((s) => ({ ...s, opponentDeckName: v }))}
				suggestions={opponentDeckSuggestions}
			/>

			{/* Match date */}
			<div className="flex flex-col gap-1.5">
				<label htmlFor="edit-matchDate" className="text-[11px] font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
					<Calendar size={12} className="text-[var(--text-muted)]" />
					{t("record.form.matchDate")}
				</label>
				<input
					id="edit-matchDate"
					type="date"
					max={todayYmd}
					value={formState.matchDate || ""}
					onChange={(e) => onChangeFormState((s) => ({ ...s, matchDate: e.target.value }))}
					className="w-full bg-transparent border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)] transition-colors"
				/>
			</div>

			{/* Tags */}
			<div className="flex flex-col gap-1.5">
				<label className="text-[11px] font-bold text-[var(--text-secondary)]">{t("record.form.tagsLabel")}</label>
				<TagSelector
					selected={formState.tags || []}
					available={tags}
					onChange={(v) => onChangeFormState((s) => ({ ...s, tags: v }))}
					onCreateTag={onCreateTag}
				/>
			</div>

			{/* Notes */}
			<div className="flex flex-col gap-1.5">
				<label className="text-[11px] font-bold text-[var(--text-secondary)]">{t("record.form.notes")}</label>
				<textarea
					rows={2}
					value={formState.notes || ""}
					onChange={(e) => onChangeFormState((s) => ({ ...s, notes: e.target.value }))}
					className="w-full bg-transparent border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)] transition-colors resize-none"
				/>
			</div>

			<div className="flex gap-2">
				<button
					type="button"
					onClick={onClose}
					className="flex-1 py-2 rounded-xl border border-[var(--border)] text-sm font-bold text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
					{t("record.edit.cancel")}
				</button>
				<button
					type="button"
					onClick={onSave}
					disabled={!formState.result}
					className="flex-1 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
					{t("record.edit.confirm")}
				</button>
			</div>
		</RecordDialog>
	);
};

EditRecordDialog.propTypes = {
	formState: PropTypes.shape({
		playerDeckName: PropTypes.string,
		playerSeries: PropTypes.string,
		opponentDeckName: PropTypes.string,
		opponentSeries: PropTypes.string,
		result: PropTypes.string,
		goesFirst: PropTypes.bool,
		tags: PropTypes.arrayOf(PropTypes.string),
		notes: PropTypes.string,
		matchDate: PropTypes.string,
	}).isRequired,
	onChangeFormState: PropTypes.func.isRequired,
	fieldRefs: PropTypes.shape({
		playerDeckName: fieldRefShape.isRequired,
		playerSeries: fieldRefShape.isRequired,
		opponentDeckName: fieldRefShape.isRequired,
		opponentSeries: fieldRefShape.isRequired,
	}).isRequired,
	playerDeckSuggestions: PropTypes.arrayOf(suggestionShape).isRequired,
	opponentDeckSuggestions: PropTypes.arrayOf(suggestionShape).isRequired,
	tags: PropTypes.arrayOf(PropTypes.string).isRequired,
	onCreateTag: PropTypes.func,
	onClose: PropTypes.func.isRequired,
	onSave: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};

export const RenameDialog = ({
	dialogState,
	suggestionsByField = {},
	onChangeDialogState,
	onClose,
	onConfirm,
	t,
}) => {
	const fieldValues = suggestionsByField[dialogState.field] || [];
	const q = dialogState.oldValue.trim().toLowerCase();
	const filtered = fieldValues
		.filter((v) => !q || v.toLowerCase().includes(q))
		.slice(0, 12);

	return (
		<RecordDialog
			open
			onClose={onClose}
			panelClassName="bg-[var(--surface-elevated)] border border-[var(--border)] rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4 flex flex-col gap-4">
			<div>
				<p className="text-base font-bold text-[var(--text)] mb-1">{t("record.rename.title")}</p>
				<p className="text-xs text-[var(--text-muted)]">{t("record.rename.subtitle")}</p>
			</div>
			<div className="flex flex-col gap-3">
				<div className="flex flex-col gap-1.5">
					<label className="text-[11px] font-bold text-[var(--text-secondary)]">{t("record.rename.field")}</label>
					<div className="grid grid-cols-2 gap-1.5">
						{[
							{ value: "playerDeckName", label: t("record.rename.fields.playerDeckName") },
							{ value: "opponentDeckName", label: t("record.rename.fields.opponentDeckName") },
							{ value: "playerSeries", label: t("record.rename.fields.playerSeries") },
							{ value: "opponentSeries", label: t("record.rename.fields.opponentSeries") },
						].map(({ value, label }) => (
							<button
								key={value}
								type="button"
								onClick={() => onChangeDialogState({ field: value, oldValue: "" })}
								className={`px-3 py-2 rounded-lg text-[11px] font-bold transition-colors text-left ${
									dialogState.field === value
										? "bg-[var(--accent)] text-[var(--accent-fg)]"
										: "border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-tint)]"
								}`}>
								{label}
							</button>
						))}
					</div>
				</div>
				<div className="flex flex-col gap-1.5">
					<label className="text-[11px] font-bold text-[var(--text-secondary)]">{t("record.rename.oldValue")}</label>
					<input
						value={dialogState.oldValue}
						onChange={(e) => onChangeDialogState({ oldValue: e.target.value })}
						placeholder={t("record.rename.oldPlaceholder")}
						className="w-full bg-transparent border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
					/>
					{filtered.length > 0 && (
						<div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pt-0.5">
							{filtered.map((val) => (
								<button
									key={val}
									type="button"
									onClick={() => onChangeDialogState({ oldValue: val })}
									className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors max-w-full truncate ${
										dialogState.oldValue === val
											? "bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]"
											: "border-[var(--border)] bg-[var(--surface-tint)] text-[var(--text-secondary)] hover:text-[var(--text)]"
									}`}>
									{val}
								</button>
							))}
						</div>
					)}
				</div>
				<div className="flex flex-col gap-1.5">
					<label className="text-[11px] font-bold text-[var(--text-secondary)]">{t("record.rename.newValue")}</label>
					<input
						value={dialogState.newValue}
						onChange={(e) => onChangeDialogState({ newValue: e.target.value })}
						placeholder={t("record.rename.newPlaceholder")}
						className="w-full bg-transparent border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
					/>
				</div>
			</div>
			<div className="flex gap-2">
				<button
					type="button"
					onClick={onClose}
					className="flex-1 py-2 rounded-xl border border-[var(--border)] text-sm font-bold text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
					{t("record.rename.cancel")}
				</button>
				<button
					type="button"
					onClick={onConfirm}
					disabled={!dialogState.oldValue.trim() || !dialogState.newValue.trim()}
					className="flex-1 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
					{t("record.rename.confirm")}
				</button>
			</div>
		</RecordDialog>
	);
};

RenameDialog.propTypes = {
	dialogState: PropTypes.shape({
		field: PropTypes.string.isRequired,
		oldValue: PropTypes.string.isRequired,
		newValue: PropTypes.string.isRequired,
	}).isRequired,
	suggestionsByField: PropTypes.object,
	onChangeDialogState: PropTypes.func.isRequired,
	onClose: PropTypes.func.isRequired,
	onConfirm: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};

export const DeleteRecordDialog = ({ record, onClose, onConfirm, t }) => (
	<RecordDialog
		open
		onClose={onClose}
		panelClassName="bg-[var(--surface-elevated)] border border-[var(--border)] rounded-2xl shadow-xl p-6 w-80 mx-4 flex flex-col gap-4">
		<div>
			<p className="text-base font-bold text-[var(--text)] mb-1">{t("record.deleteDialog.title")}</p>
			<p className="text-sm text-[var(--text-secondary)]">{t("record.deleteDialog.content")}</p>
			{record && (
				<p className="mt-2 px-3 py-2 rounded-lg bg-[var(--surface-tint)] text-xs text-[var(--text)] break-all">
					{t("record.deleteDialog.summary", {
						player: record.playerDeckName || t("record.display.unknownDeck"),
						opponent: record.opponentDeckName || t("record.display.unknownDeck"),
						result: record.result === "win" ? t("record.form.result.win")
							: record.result === "lose" ? t("record.form.result.lose")
								: t("record.form.result.doubleLose"),
					})}
				</p>
			)}
		</div>
		<div className="flex gap-2 justify-end">
			<button
				type="button"
				onClick={onClose}
				className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
				{t("record.deleteDialog.cancel")}
			</button>
			<button
				type="button"
				onClick={onConfirm}
				className="px-4 py-2 rounded-lg text-sm font-bold bg-[var(--danger)] text-white hover:opacity-90 transition-opacity">
				{t("record.deleteDialog.confirm")}
			</button>
		</div>
	</RecordDialog>
);

DeleteRecordDialog.propTypes = {
	record: PropTypes.shape({
		playerDeckName: PropTypes.string,
		opponentDeckName: PropTypes.string,
		result: PropTypes.string,
	}),
	onClose: PropTypes.func.isRequired,
	onConfirm: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};

export const ResetDialog = ({ onClose, onConfirm, t }) => (
	<RecordDialog
		open
		onClose={onClose}
		panelClassName="bg-[var(--surface-elevated)] border border-[var(--border)] rounded-2xl shadow-xl p-6 w-80 mx-4 flex flex-col gap-4">
		<div>
			<p className="text-base font-bold text-[var(--text)] mb-1">
				{t("record.resetDialog.title")}
			</p>
			<p className="text-sm text-[var(--text-secondary)]">
				{t("record.resetDialog.content")}
			</p>
		</div>
		<div className="flex gap-2 justify-end">
			<button
				type="button"
				onClick={onClose}
				className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
				{t("record.resetDialog.cancel")}
			</button>
			<button
				type="button"
				onClick={onConfirm}
				className="px-4 py-2 rounded-lg text-sm font-bold bg-[var(--danger)] text-white hover:opacity-90 transition-opacity">
				{t("record.resetDialog.confirm")}
			</button>
		</div>
	</RecordDialog>
);

ResetDialog.propTypes = {
	onClose: PropTypes.func.isRequired,
	onConfirm: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};
