import { useState } from "react";
import PropTypes from "prop-types";
import {
	Trophy, X as XIcon, Swords, User, RotateCcw, Calendar,
	Pencil, Check, Plus, ChevronDown,
} from "lucide-react";
import { Panel, SectionEyebrow } from "../ui";
import CommittedField from "./CommittedField.jsx";
import SeriesCombobox from "./SeriesCombobox.jsx";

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
	myRecentDecks,
	onSelectMyDeck,
	formatSeries,
	keepOpponent,
	onToggleKeepOpponent,
	tags,
	onCreateTag,
	resultError,
	t,
}) => {
	const todayYmd = getLocalTodayYmd();
	const hasMyDeck = Boolean(formState.playerSeries.trim() && formState.playerDeckName.trim());
	const [editingMyDeck, setEditingMyDeck] = useState(false);
	const [extrasOpen, setExtrasOpen] = useState(() =>
		Boolean(formState.notes.trim() || formState.matchDate)
	);
	const [addingTag, setAddingTag] = useState(false);
	const [newTagInput, setNewTagInput] = useState("");
	const [creatingTag, setCreatingTag] = useState(false);

	const showMyDeckEditor = !hasMyDeck || editingMyDeck;
	const hasExtras = Boolean(formState.notes.trim() || formState.matchDate);

	const toggleTag = (tag) => {
		const selected = formState.tags;
		onFieldChange(
			"tags",
			selected.includes(tag) ? selected.filter((tg) => tg !== tag) : [...selected, tag]
		);
	};

	const handleCreateInlineTag = async () => {
		if (!onCreateTag) return;
		const trimmed = newTagInput.trim();
		if (!trimmed || creatingTag) return;
		if (tags.includes(trimmed)) {
			if (!formState.tags.includes(trimmed)) onFieldChange("tags", [...formState.tags, trimmed]);
			setNewTagInput("");
			setAddingTag(false);
			return;
		}
		setCreatingTag(true);
		const ok = await onCreateTag(trimmed);
		setCreatingTag(false);
		if (ok) {
			if (!formState.tags.includes(trimmed)) onFieldChange("tags", [...formState.tags, trimmed]);
			setNewTagInput("");
			setAddingTag(false);
		}
	};

	const handlePickMyDeck = (deckItem) => {
		onSelectMyDeck(deckItem);
		setEditingMyDeck(false);
	};

	const mySeriesLabel = formatSeries(formState.playerSeries) || formState.playerSeries;
	const oppQuickChips = formState.opponentSeries ? opponentDeckSuggestions.slice(0, 6) : [];

	return (
		<form onSubmit={onSubmit} className="flex flex-col gap-3.5">
			{/* ── Panel 1: Compact "My Deck" Bar + Quick Switch ─────────── */}
			<Panel accentTop padding="sm" className="flex flex-col gap-2.5">
				{!showMyDeckEditor ? (
					<div className="flex items-center gap-2.5 flex-wrap">
						<div className="flex items-center gap-1.5 shrink-0">
							<User size={14} className="text-[var(--accent)]" />
							<span className="text-[10px] font-black tracking-widest uppercase text-[var(--accent)]">
								{t("record.form.myInfo")}
							</span>
						</div>
						<div className="min-w-0 flex-1 flex items-center gap-1.5">
							<span className="inline-flex items-center gap-1.5 max-w-full px-3 py-1 rounded-full bg-[var(--surface-tint)] border border-[var(--border)] text-xs font-bold text-[var(--text)]">
								<span className="truncate" title={mySeriesLabel}>{mySeriesLabel}</span>
								<span className="text-[var(--text-muted)]">·</span>
								<span className="truncate">{formState.playerDeckName}</span>
							</span>
						</div>
						<button
							type="button"
							onClick={() => setEditingMyDeck(true)}
							className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] text-[11px] font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-tint)] hover:text-[var(--text)] transition-colors">
							<Pencil size={12} />
							{t("record.form.changeDeck")}
						</button>
					</div>
				) : (
					<div className="flex flex-col gap-3">
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-1.5">
								<User size={14} className="shrink-0 text-[var(--accent)]" />
								<span className="text-[10px] font-black tracking-widest uppercase text-[var(--accent)]">
									{t("record.form.myInfo")}
								</span>
							</div>
							<div className="flex items-center gap-2">
								<button
									type="button"
									title={t("record.resetMyInfo")}
									onClick={onResetMyInfo}
									className="text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors">
									<RotateCcw size={14} />
								</button>
								{hasMyDeck && (
									<button
										type="button"
										onClick={() => setEditingMyDeck(false)}
										className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-[11px] font-bold hover:bg-[var(--accent-hover)] transition-colors">
										<Check size={12} />
										{t("record.form.doneEditing")}
									</button>
								)}
							</div>
						</div>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
							<SeriesCombobox
								ref={fieldRefs.playerSeries}
								id="playerSeries"
								name="playerSeries"
								label={t("record.form.mySeries")}
								clearLabel={t("record.form.clearField")}
								editLabel={t("record.form.editField")}
								value={formState.playerSeries}
								onChange={(key) => onFieldChange("playerSeries", key ?? "")}
							/>
							<CommittedField
								ref={fieldRefs.playerDeckName}
								id="playerDeckName"
								name="playerDeckName"
								label={t("record.form.myDeckName")}
								clearLabel={t("record.form.clearField")}
								editLabel={t("record.form.editField")}
								value={formState.playerDeckName}
								onChange={(v) => onFieldChange("playerDeckName", v)}
								suggestions={playerDeckSuggestions}
							/>
						</div>
					</div>
				)}

				{myRecentDecks.length > 0 && (
					<div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border)]/60">
						<span className="text-[10px] font-bold text-[var(--text-muted)] shrink-0 mr-0.5">
							{t("record.form.quickDecks")}
						</span>
						{myRecentDecks.map((d) => {
							const active =
								formState.playerSeries === d.series && formState.playerDeckName === d.deck;
							const label = `${d.deck} · ${formatSeries(d.series) || d.series}`;
							return (
								<button
									key={`${d.series}\x00${d.deck}`}
									type="button"
									onClick={() => handlePickMyDeck(d)}
									title={label}
									className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-colors max-w-[200px] truncate ${
										active
											? "bg-[var(--accent)] text-[var(--accent-fg)]"
											: "border border-[var(--border)] bg-[var(--surface-tint)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
									}`}>
									{label}
								</button>
							);
						})}
					</div>
				)}
			</Panel>

			{/* ── Panel 2: Core Per-Match Entry (Opponent + Result + Turn) ── */}
			<Panel padding="md" className="flex flex-col gap-4">
				<div className="flex flex-col gap-3">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-1.5">
							<Swords size={14} className="shrink-0 text-[var(--accent)]" />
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
					<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
						<SeriesCombobox
							ref={fieldRefs.opponentSeries}
							id="opponentSeries"
							name="opponentSeries"
							label={t("record.form.opponentSeries")}
							clearLabel={t("record.form.clearField")}
							editLabel={t("record.form.editField")}
							value={formState.opponentSeries}
							onChange={(key) => onFieldChange("opponentSeries", key ?? "")}
						/>
						<CommittedField
							ref={fieldRefs.opponentDeckName}
							id="opponentDeckName"
							name="opponentDeckName"
							label={t("record.form.opponentDeckName")}
							clearLabel={t("record.form.clearField")}
							editLabel={t("record.form.editField")}
							value={formState.opponentDeckName}
							onChange={(v) => onFieldChange("opponentDeckName", v)}
							suggestions={opponentDeckSuggestions}
							quickChips={oppQuickChips}
							quickChipsLabel={t("record.form.quickOppDecks")}
						/>
					</div>
				</div>

				<div className="border-t border-[var(--border)]" />

				{/* Result + Turn Order */}
				<div className="grid grid-cols-1 md:grid-cols-12 gap-3">
					<div
						className={`md:col-span-8 rounded-xl p-1 -m-1 transition-all ${
							resultError ? "ring-2 ring-[var(--danger)]" : ""
						}`}>
						<SectionEyebrow className="mb-2">
							{t("record.form.resultLabel")} <span className="text-[var(--error)]">*</span>
						</SectionEyebrow>
						<div className="flex gap-2.5">
							<button
								type="button"
								onClick={() => onFieldChange("result", formState.result === "win" ? "" : "win")}
								className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 sm:py-3.5 rounded-xl border-2 font-bold text-sm transition-all ${
									formState.result === "win"
										? "bg-[var(--success)] border-[var(--success)] text-white"
										: "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
								}`}>
								<Trophy size={16} className="hidden sm:block" />
								{t("record.form.result.win")}
							</button>
							<button
								type="button"
								onClick={() => onFieldChange("result", formState.result === "lose" ? "" : "lose")}
								className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 sm:py-3.5 rounded-xl border-2 font-bold text-sm transition-all ${
									formState.result === "lose"
										? "bg-[var(--error)] border-[var(--error)] text-white"
										: "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
								}`}>
								<XIcon size={16} className="hidden sm:block" />
								{t("record.form.result.lose")}
							</button>
							<button
								type="button"
								onClick={() => onFieldChange("result", formState.result === "doubleLose" ? "" : "doubleLose")}
								className={`flex-1 flex flex-col items-center justify-center gap-1 py-3 sm:py-3.5 rounded-xl border-2 font-bold text-sm transition-all ${
									formState.result === "doubleLose"
										? "bg-[var(--draw)] border-[var(--draw)] text-white"
										: "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
								}`}>
								<Swords size={16} className="hidden sm:block" />
								{t("record.form.result.doubleLose")}
							</button>
						</div>
					</div>

					<div className="md:col-span-4 flex flex-col">
						<SectionEyebrow className="mb-2">{t("record.form.goesFirst.label")}</SectionEyebrow>
						<div className="flex gap-2 flex-1">
							{[
								{ value: true, label: t("record.form.goesFirst.first") },
								{ value: false, label: t("record.form.goesFirst.second") },
							].map(({ value, label }) => (
								<button
									key={String(value)}
									type="button"
									onClick={() => onFieldChange("goesFirst", formState.goesFirst === value ? null : value)}
									className={`flex-1 py-3 rounded-xl border-2 font-bold text-sm transition-all ${
										formState.goesFirst === value
											? "bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]"
											: "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
									}`}>
									{label}
								</button>
							))}
						</div>
					</div>
				</div>
			</Panel>

			{/* ── Panel 3: Direct Tag Pills + Collapsible Notes & Date ───── */}
			<Panel padding="sm" className="flex flex-col gap-3">
				{/* Horizontal toggle tag pills */}
				<div className="flex flex-wrap items-center gap-1.5">
					<span className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)] mr-1">
						{t("record.form.tagsLabel")}
					</span>
					{tags.map((tag) => {
						const active = formState.tags.includes(tag);
						return (
							<button
								key={tag}
								type="button"
								onClick={() => toggleTag(tag)}
								className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
									active
										? "bg-[var(--accent)] text-[var(--accent-fg)]"
										: "border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-tint)]"
								}`}>
								{tag}
							</button>
						);
					})}
					{onCreateTag && !addingTag && (
						<button
							type="button"
							onClick={() => setAddingTag(true)}
							className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full border border-dashed border-[var(--border)] text-[11px] font-bold text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors">
							<Plus size={11} />
							{t("record.form.newTag")}
						</button>
					)}
					{onCreateTag && addingTag && (
						<div className="inline-flex items-center gap-1">
							<input
								autoFocus
								value={newTagInput}
								onChange={(e) => setNewTagInput(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === "Enter") {
										e.preventDefault();
										handleCreateInlineTag();
									} else if (e.key === "Escape") {
										setAddingTag(false);
										setNewTagInput("");
									}
								}}
								placeholder={t("record.tags.createTagPlaceholder")}
								className="w-28 bg-transparent border border-[var(--border)] rounded-full px-2.5 py-0.5 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
							/>
							<button
								type="button"
								disabled={!newTagInput.trim() || creatingTag}
								onClick={handleCreateInlineTag}
								className="p-1 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] disabled:opacity-40 transition-colors">
								<Check size={11} />
							</button>
							<button
								type="button"
								onClick={() => { setAddingTag(false); setNewTagInput(""); }}
								className="p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
								<XIcon size={11} />
							</button>
						</div>
					)}
				</div>

				{/* Collapsible Notes & Match Date */}
				<div className="border-t border-[var(--border)]/60 pt-2">
					<button
						type="button"
						onClick={() => setExtrasOpen((v) => !v)}
						className="w-full flex items-center justify-between text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors py-0.5">
						<span className="inline-flex items-center gap-1.5">
							{extrasOpen ? t("record.form.extrasCollapse") : t("record.form.extrasToggle")}
							{!extrasOpen && hasExtras && (
								<span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
							)}
						</span>
						<ChevronDown
							size={14}
							className={`text-[var(--text-muted)] transition-transform duration-200 ${extrasOpen ? "rotate-180" : ""}`}
						/>
					</button>

					{extrasOpen && (
						<div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-3">
							<div className="md:col-span-4 flex flex-col gap-1.5">
								<label htmlFor="matchDate" className="text-[11px] font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
									<Calendar size={12} className="text-[var(--text-muted)]" />
									{t("record.form.matchDate")}
								</label>
								<div className="flex items-center gap-1.5">
									<input
										id="matchDate"
										type="date"
										max={todayYmd}
										value={formState.matchDate || ""}
										onChange={(e) => onFieldChange("matchDate", e.target.value)}
										className="flex-1 min-w-0 min-h-[36px] bg-transparent border border-[var(--border)] rounded-lg px-3 py-1.5 text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)] transition-colors"
									/>
									{formState.matchDate && (
										<button
											type="button"
											onClick={() => onFieldChange("matchDate", "")}
											title={t("record.form.clearField")}
											aria-label={t("record.form.clearField")}
											className="p-2 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-tint)] transition-colors">
											<XIcon size={13} />
										</button>
									)}
								</div>
								<p className="text-[10px] text-[var(--text-muted)]">
									{t("record.form.matchDateHint")}
								</p>
							</div>
							<div className="md:col-span-8 flex flex-col gap-1.5">
								<label htmlFor="notes" className="text-[11px] font-bold text-[var(--text-secondary)]">
									{t("record.form.notes")}
								</label>
								<textarea
									id="notes"
									name="notes"
									rows={2}
									value={formState.notes}
									onChange={(e) => onFieldChange("notes", e.target.value)}
									className="w-full bg-transparent border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors resize-none"
								/>
							</div>
						</div>
					)}
				</div>
			</Panel>

			{/* ── Submit Bar + BO3 Toggle ───────────────────────────────── */}
			<div className="flex flex-col gap-2">
				<div className="flex items-center justify-between gap-2 px-1">
					<label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-[var(--text-secondary)]">
						<input
							type="checkbox"
							checked={keepOpponent}
							onChange={onToggleKeepOpponent}
							className="w-4 h-4 accent-[var(--accent)] rounded"
						/>
						<span>{t("record.form.keepOpponent")}</span>
					</label>
					<button
						type="button"
						onClick={onOpenResetDialog}
						className="text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
						{t("record.form.resetButton")}
					</button>
				</div>
				<button
					type="submit"
					className="w-full py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm hover:bg-[var(--accent-hover)] transition-colors shadow-sm">
					{t("record.form.submitButton")}
				</button>
			</div>
		</form>
	);
};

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
		matchDate: PropTypes.string,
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
	myRecentDecks: PropTypes.arrayOf(PropTypes.shape({
		series: PropTypes.string.isRequired,
		deck: PropTypes.string.isRequired,
		count: PropTypes.number,
	})).isRequired,
	onSelectMyDeck: PropTypes.func.isRequired,
	formatSeries: PropTypes.func.isRequired,
	keepOpponent: PropTypes.bool.isRequired,
	onToggleKeepOpponent: PropTypes.func.isRequired,
	tags: PropTypes.arrayOf(PropTypes.string).isRequired,
	onCreateTag: PropTypes.func,
	resultError: PropTypes.bool,
	t: PropTypes.func.isRequired,
};

export default RecordCreateTab;
