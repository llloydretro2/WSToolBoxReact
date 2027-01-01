import PropTypes from "prop-types";
import { ChevronDown } from "lucide-react";
import RecordDialog from "./RecordDialog.jsx";
import StatsCardView from "./StatsCard.jsx";
import { EXPORT_MODULE_IDS } from "./exportModules.js";
import CommittedField from "./CommittedField.jsx";
import SeriesCombobox from "./SeriesCombobox.jsx";
import TagSelector from "./TagSelector.jsx";

const fieldRefShape = PropTypes.shape({
	current: PropTypes.shape({
		unlock: PropTypes.func,
	}),
});

const suggestionShape = PropTypes.shape({
	value: PropTypes.string.isRequired,
	count: PropTypes.number,
});

export const ExportDialog = ({
	step,
	selected,
	onChangeSelected,
	onStepChange,
	onClose,
	onExportCard,
	cardRef,
	cardStats,
	username,
	dateLabel,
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
						onClick={onClose}
						className="flex-1 py-2 rounded-xl border border-[var(--border)] text-sm font-bold text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
						{t("record.export.cancel")}
					</button>
					<button
						onClick={() => onStepChange("preview")}
						disabled={selected.length === 0}
						className="flex-1 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
						{t("record.export.preview")}
					</button>
				</div>
			</RecordDialog>
		);
	}

	return (
		<>
			{/* 深色背板：配合 StatsCard 的深色导出卡（见该文件 EXPORT_CARD_BG 注释），刻意不走主题变量 */}
			<RecordDialog
				open
				// Esc 退回模块选择步骤，与工具栏「返回」一致
				onClose={() => onStepChange("select")}
				variant="fullscreen"
				panelClassName="fixed inset-0 flex flex-col bg-[#111]">
				{/* Preview toolbar */}
				<div className="flex items-center justify-between px-5 py-3 border-b border-white/10 shrink-0">
					<button
						onClick={() => onStepChange("select")}
						className="flex items-center gap-1.5 text-sm font-bold text-white/60 hover:text-white transition-colors">
						<ChevronDown size={14} className="-rotate-90" />
						{t("record.export.back")}
					</button>
					<button
						onClick={onExportCard}
						className="px-4 py-1.5 rounded-full bg-white text-[#111] text-sm font-bold hover:bg-white/80 transition-colors">
						{t("record.export.save")}
					</button>
				</div>
				{/* Scrollable preview (display only, no ref) */}
				<div className="flex-1 overflow-y-auto flex justify-center py-8 px-4">
					<StatsCardView
						selectedIds={selected}
						stats={cardStats}
						username={username}
						dateLabel={dateLabel}
					/>
				</div>
			</RecordDialog>

			{/* 离屏导出节点必须留在 RecordDialog 外侧，避免 Headless UI 将其标记为 inert 导致 html-to-image 截图失败 */}
			<div style={{ position: "fixed", left: "-9999px", top: 0, pointerEvents: "none", opacity: 0, zIndex: -1 }}>
				<StatsCardView
					cardRef={cardRef}
					selectedIds={selected}
					stats={cardStats}
					username={username}
					dateLabel={dateLabel}
				/>
			</div>
		</>
	);
};

ExportDialog.propTypes = {
	step: PropTypes.oneOf(["select", "preview"]).isRequired,
	selected: PropTypes.arrayOf(PropTypes.string).isRequired,
	onChangeSelected: PropTypes.func.isRequired,
	onStepChange: PropTypes.func.isRequired,
	onClose: PropTypes.func.isRequired,
	onExportCard: PropTypes.func.isRequired,
	cardRef: PropTypes.shape({ current: PropTypes.any }).isRequired,
	cardStats: PropTypes.object.isRequired,
	username: PropTypes.string,
	dateLabel: PropTypes.string.isRequired,
	t: PropTypes.func.isRequired,
};

export const EditRecordDialog = ({
	formState,
	onChangeFormState,
	fieldRefs,
	playerDeckSuggestions,
	opponentDeckSuggestions,
	tags,
	onClose,
	onSave,
	t,
}) => (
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
					{ value: "win",        label: t("record.form.result.win") },
					{ value: "lose",       label: t("record.form.result.lose") },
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
								: "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--card-background)]"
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
					{ value: true,  label: t("record.form.goesFirst.first") },
					{ value: false, label: t("record.form.goesFirst.second") },
					{ value: null,  label: t("record.form.goesFirst.unset") },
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

		{/* My deck —— 与创建表单同一套胶囊控件，保持两处形态一致 */}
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
		<SeriesCombobox
			ref={fieldRefs.playerSeries}
			id="edit-playerSeries"
			name="edit-playerSeries"
			label={t("record.form.mySeries")}
			clearLabel={t("record.form.clearField")}
			value={formState.playerSeries || ""}
			onChange={(key) => onChangeFormState((s) => ({ ...s, playerSeries: key ?? "" }))}
		/>

		{/* Opponent deck */}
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
		<SeriesCombobox
			ref={fieldRefs.opponentSeries}
			id="edit-opponentSeries"
			name="edit-opponentSeries"
			label={t("record.form.opponentSeries")}
			clearLabel={t("record.form.clearField")}
			value={formState.opponentSeries || ""}
			onChange={(key) => onChangeFormState((s) => ({ ...s, opponentSeries: key ?? "" }))}
		/>

		{/* Tags */}
		{tags.length > 0 && (
			<div className="flex flex-col gap-1.5">
				<label className="text-[11px] font-bold text-[var(--text-secondary)]">{t("record.form.tagsLabel")}</label>
				<TagSelector
					selected={formState.tags || []}
					available={tags}
					onChange={(v) => onChangeFormState((s) => ({ ...s, tags: v }))}
				/>
			</div>
		)}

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
				onClick={onClose}
				className="flex-1 py-2 rounded-xl border border-[var(--border)] text-sm font-bold text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
				{t("record.edit.cancel")}
			</button>
			<button
				onClick={onSave}
				disabled={!formState.result}
				className="flex-1 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
				{t("record.edit.confirm")}
			</button>
		</div>
	</RecordDialog>
);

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
	onClose: PropTypes.func.isRequired,
	onSave: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};

export const RenameDialog = ({ dialogState, onChangeDialogState, onClose, onConfirm, t }) => (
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
						{ value: "playerDeckName",   label: t("record.rename.fields.playerDeckName") },
						{ value: "opponentDeckName", label: t("record.rename.fields.opponentDeckName") },
						{ value: "playerSeries",     label: t("record.rename.fields.playerSeries") },
						{ value: "opponentSeries",   label: t("record.rename.fields.opponentSeries") },
					].map(({ value, label }) => (
						<button
							key={value}
							onClick={() => onChangeDialogState({ field: value })}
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
				onClick={onClose}
				className="flex-1 py-2 rounded-xl border border-[var(--border)] text-sm font-bold text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
				{t("record.rename.cancel")}
			</button>
			<button
				onClick={onConfirm}
				disabled={!dialogState.oldValue.trim() || !dialogState.newValue.trim()}
				className="flex-1 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-bold hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
				{t("record.rename.confirm")}
			</button>
		</div>
	</RecordDialog>
);

RenameDialog.propTypes = {
	dialogState: PropTypes.shape({
		field: PropTypes.string.isRequired,
		oldValue: PropTypes.string.isRequired,
		newValue: PropTypes.string.isRequired,
	}).isRequired,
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
			{/* 对话框会盖住卡片，不写清楚删的是哪条，用户没法核对 */}
			{record && (
				<p className="mt-2 px-3 py-2 rounded-lg bg-[var(--surface-tint)] text-xs text-[var(--text)] break-all">
					{t("record.deleteDialog.summary", {
						player:   record.playerDeckName   || t("record.display.unknownDeck"),
						opponent: record.opponentDeckName || t("record.display.unknownDeck"),
						result:   record.result === "win"  ? t("record.form.result.win")
							: record.result === "lose" ? t("record.form.result.lose")
							: t("record.form.result.doubleLose"),
					})}
				</p>
			)}
		</div>
		<div className="flex gap-2 justify-end">
			<button
				onClick={onClose}
				className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
				{t("record.deleteDialog.cancel")}
			</button>
			<button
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
				onClick={onClose}
				className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
				{t("record.resetDialog.cancel")}
			</button>
			<button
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
