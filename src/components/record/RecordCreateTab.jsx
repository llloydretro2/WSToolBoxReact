import PropTypes from "prop-types";
import { Trophy, X as XIcon, Swords, User, RotateCcw } from "lucide-react";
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

const RecordCreateTab = ({
	formState,
	onFieldChange,
	onSubmit,
	onResetMyInfo,
	onResetOpponentInfo,
	onOpenResetDialog,
	fieldRefs,
	playerDeckSuggestions,
	opponentDeckSuggestions,
	tags,
	t,
}) => (
	<form onSubmit={onSubmit} className="flex flex-col gap-5">
		{/* ── Player vs Opponent ────────────────────────── */}
		<div className="relative">
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				{/* My Info */}
				<div className="border border-[var(--border)] border-t-[3px] border-t-[var(--accent)] rounded-2xl p-5 bg-[var(--surface)] backdrop-blur-md">
					<div className="flex items-center justify-between mb-4">
						<div className="flex items-center gap-1.5">
							<User size={14} className="shrink-0 text-[var(--accent)]" />
							<span className="text-[10px] font-black tracking-widest uppercase text-[var(--accent)]">
								{t("record.form.myInfo")}
							</span>
						</div>
						<button
							type="button"
							title={t("record.resetMyInfo")}
							onClick={onResetMyInfo}
							className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors">
							<RotateCcw size={14} />
						</button>
					</div>
					<div className="mb-4">
						<CommittedField
							ref={fieldRefs.playerDeckName}
							id="playerDeckName"
							name="playerDeckName"
							label={t("record.form.myDeckName")}
							clearLabel={t("record.form.clearField")}
							value={formState.playerDeckName}
							onChange={(v) => onFieldChange("playerDeckName", v)}
							suggestions={playerDeckSuggestions}
						/>
					</div>
					<SeriesCombobox
						ref={fieldRefs.playerSeries}
						id="playerSeries"
						name="playerSeries"
						label={t("record.form.mySeries")}
						clearLabel={t("record.form.clearField")}
						value={formState.playerSeries}
						onChange={(key) => onFieldChange("playerSeries", key ?? "")}
					/>
				</div>

				{/* Opponent Info */}
				<div className="border border-[var(--border)] border-t-[3px] border-t-[var(--accent)] rounded-2xl p-5 bg-[var(--surface)] backdrop-blur-md">
					<div className="flex items-center justify-between mb-4">
						<div className="flex items-center gap-1.5">
							<User size={14} className="shrink-0 text-[var(--accent)]" />
							<span className="text-[10px] font-black tracking-widest uppercase text-[var(--accent)]">
								{t("record.form.opponentInfo")}
							</span>
						</div>
						<button
							type="button"
							title={t("record.resetOpponentInfo")}
							onClick={onResetOpponentInfo}
							className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors">
							<RotateCcw size={14} />
						</button>
					</div>
					<div className="mb-4">
						<CommittedField
							ref={fieldRefs.opponentDeckName}
							id="opponentDeckName"
							name="opponentDeckName"
							label={t("record.form.opponentDeckName")}
							clearLabel={t("record.form.clearField")}
							value={formState.opponentDeckName}
							onChange={(v) => onFieldChange("opponentDeckName", v)}
							suggestions={opponentDeckSuggestions}
						/>
					</div>
					<SeriesCombobox
						ref={fieldRefs.opponentSeries}
						id="opponentSeries"
						name="opponentSeries"
						label={t("record.form.opponentSeries")}
						clearLabel={t("record.form.clearField")}
						value={formState.opponentSeries}
						onChange={(key) => onFieldChange("opponentSeries", key ?? "")}
					/>
				</div>
			</div>

			{/* VS badge */}
			<div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10
				w-11 h-11 rounded-full bg-[var(--accent)] text-[var(--accent-fg)]
				flex items-center justify-center
				font-black text-[0.7rem] tracking-widest select-none
				shadow-[0_2px_10px_rgba(0,0,0,0.22)] border-2 border-[var(--surface-solid)]">
				VS
			</div>
		</div>

		{/* ── Result selector ───────────────────────────── */}
		<div className="border border-[var(--border)] rounded-2xl p-5 bg-[var(--surface)] backdrop-blur-md">
			<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)] block mb-3">
				{t("record.form.resultLabel")}
			</span>
			<div className="flex gap-3">
				<button
					type="button"
					onClick={() => onFieldChange("result", formState.result === "win" ? "" : "win")}
					className={`flex-1 flex flex-col items-center gap-1.5 py-3 sm:py-4 rounded-xl border-2 font-bold text-sm transition-all
						${formState.result === "win"
							? "bg-[var(--success)] border-[var(--success)] text-white"
							: "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--card-background)]"
						}`}>
					<Trophy size={18} className="hidden sm:block" />
					{t("record.form.result.win")}
				</button>
				<button
					type="button"
					onClick={() => onFieldChange("result", formState.result === "lose" ? "" : "lose")}
					className={`flex-1 flex flex-col items-center gap-1.5 py-3 sm:py-4 rounded-xl border-2 font-bold text-sm transition-all
						${formState.result === "lose"
							? "bg-[var(--error)] border-[var(--error)] text-white"
							: "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--card-background)]"
						}`}>
					<XIcon size={18} className="hidden sm:block" />
					{t("record.form.result.lose")}
				</button>
				<button
					type="button"
					onClick={() => onFieldChange("result", formState.result === "doubleLose" ? "" : "doubleLose")}
					className={`flex-1 flex flex-col items-center gap-1.5 py-3 sm:py-4 rounded-xl border-2 font-bold text-sm transition-all
						${formState.result === "doubleLose"
							? "bg-[var(--draw)] border-[var(--draw)] text-white"
							: "border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--card-background)]"
						}`}>
					<Swords size={18} className="hidden sm:block" />
					{t("record.form.result.doubleLose")}
				</button>
			</div>
		</div>

		{/* ── Goes first ────────────────────────────────── */}
		<div className="border border-[var(--border)] rounded-2xl p-5 bg-[var(--surface)] backdrop-blur-md">
			<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)] block mb-3">
				{t("record.form.goesFirst.label")}
			</span>
			<div className="flex gap-2">
				{[
					{ value: true,  label: t("record.form.goesFirst.first") },
					{ value: false, label: t("record.form.goesFirst.second") },
				].map(({ value, label }) => (
					<button
						key={String(value)}
						type="button"
						onClick={() => onFieldChange("goesFirst", formState.goesFirst === value ? null : value)}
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

		{/* ── Match details ─────────────────────────────── */}
		<div className="border border-[var(--border)] rounded-2xl p-5 bg-[var(--surface)] backdrop-blur-md flex flex-col gap-4">
			{tags.length > 0 && (
				<div className="flex flex-col gap-1.5">
					<label className="text-[11px] font-bold text-[var(--text-secondary)]">{t("record.form.tagsLabel")}</label>
					<TagSelector
						selected={formState.tags}
						available={tags}
						onChange={(v) => onFieldChange("tags", v)} />
				</div>
			)}
			<div className="flex flex-col gap-1.5">
				<label htmlFor="notes" className="text-[11px] font-bold text-[var(--text-secondary)]">
					{t("record.form.notes")}
				</label>
				<textarea
					id="notes"
					name="notes"
					rows={3}
					value={formState.notes}
					onChange={(e) => onFieldChange("notes", e.target.value)}
					className="w-full bg-transparent border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors resize-none"
				/>
			</div>
		</div>

		{/* ── Actions ───────────────────────────────────── */}
		<div className="flex flex-col items-center gap-2">
			<button
				type="submit"
				className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm hover:bg-[var(--accent-hover)] transition-colors">
				{t("record.form.submitButton")}
			</button>
			<button
				type="button"
				onClick={onOpenResetDialog}
				className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
				{t("record.form.resetButton")}
			</button>
		</div>
	</form>
);

RecordCreateTab.propTypes = {
	formState: PropTypes.shape({
		playerDeckName: PropTypes.string.isRequired,
		playerSeries: PropTypes.string.isRequired,
		opponentDeckName: PropTypes.string.isRequired,
		opponentSeries: PropTypes.string.isRequired,
		result: PropTypes.string.isRequired,
		goesFirst: PropTypes.bool,
		tags: PropTypes.arrayOf(PropTypes.string).isRequired,
		notes: PropTypes.string.isRequired,
	}).isRequired,
	onFieldChange: PropTypes.func.isRequired,
	onSubmit: PropTypes.func.isRequired,
	onResetMyInfo: PropTypes.func.isRequired,
	onResetOpponentInfo: PropTypes.func.isRequired,
	onOpenResetDialog: PropTypes.func.isRequired,
	fieldRefs: PropTypes.shape({
		playerDeckName: fieldRefShape.isRequired,
		playerSeries: fieldRefShape.isRequired,
		opponentDeckName: fieldRefShape.isRequired,
		opponentSeries: fieldRefShape.isRequired,
	}).isRequired,
	playerDeckSuggestions: PropTypes.arrayOf(suggestionShape).isRequired,
	opponentDeckSuggestions: PropTypes.arrayOf(suggestionShape).isRequired,
	tags: PropTypes.arrayOf(PropTypes.string).isRequired,
	t: PropTypes.func.isRequired,
};

export default RecordCreateTab;
