import React, { useState, useMemo } from "react";
import PropTypes from "prop-types";
import { Combobox, Listbox } from "@headlessui/react";
import { ChevronDown, X } from "lucide-react";
import { useLocale } from "../../contexts/LocaleContext";
import { TRIGGER_ICON_MAP } from "./constants.js";

// ── Generic searchable combobox ───────────────────────────────────────────────

export function FilterCombobox({ value, onChange, options, placeholder }) {
	const { t } = useLocale();
	const [query, setQuery] = useState("");
	const filtered = query === ""
		? options
		: options.filter((o) => o.toLowerCase().includes(query.toLowerCase()));

	return (
		<Combobox value={value} onChange={onChange} onClose={() => setQuery("")} immediate>
			<div className="relative">
				<Combobox.Input
					autoComplete="off"
					readOnly={!!value}
					placeholder={placeholder}
					displayValue={(v) => v || ""}
					onChange={(e) => setQuery(e.target.value)}
					className={`w-full border border-solid rounded-lg px-3 py-2 pr-8 text-sm focus:outline-none transition-colors ${
						value
							? "bg-[var(--accent)] text-[var(--accent-fg)] border-transparent cursor-default pointer-events-none font-medium"
							: "bg-transparent border-[var(--border)] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)]"
					}`}
				/>
				{value ? (
					<button
						type="button"
						onClick={() => onChange("")}
						className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--accent-fg)] opacity-75 hover:opacity-100 transition-opacity">
						<X size={12} />
					</button>
				) : (
					<Combobox.Button className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
						<ChevronDown size={14} />
					</Combobox.Button>
				)}
				{!value && (
					<Combobox.Options
						anchor={{ to: "bottom start", gap: 4 }}
						className="z-[var(--z-dropdown)] w-[var(--input-width)] border border-[var(--border)] rounded-xl bg-[var(--dropdown-bg)] backdrop-blur-md shadow-xl max-h-56 overflow-auto">
						{filtered.length === 0 ? (
							<div className="px-3 py-2 text-sm text-[var(--text-muted)]">
								{t("enCardList.comboboxEmpty")}
							</div>
						) : (
							filtered.map((opt) => (
								<Combobox.Option
									key={opt}
									value={opt}
									className={({ active, selected }) =>
										`px-3 py-2 text-sm cursor-pointer transition-colors ${
											selected ? "bg-[var(--accent)] text-[var(--accent-fg)] font-medium"
											: active ? "bg-[var(--surface-tint)] text-[var(--text)]"
											: "text-[var(--text)]"
										}`
									}>
									{opt}
								</Combobox.Option>
							))
						)}
					</Combobox.Options>
				)}
			</div>
		</Combobox>
	);
}

FilterCombobox.propTypes = {
	value: PropTypes.string.isRequired,
	onChange: PropTypes.func.isRequired,
	options: PropTypes.arrayOf(PropTypes.string).isRequired,
	placeholder: PropTypes.string,
};

// ── Trigger selector (icon-based) ─────────────────────────────────────────────

export function TriggerCombobox({ value, onChange, options }) {
	const { t } = useLocale();
	return (
		<Listbox value={value} onChange={onChange}>
			<div className="relative">
				{value ? (
					<>
						<input
							readOnly
							value={value}
							className="w-full border border-solid border-transparent rounded-lg px-3 py-2 pr-8 bg-[var(--accent)] text-[var(--accent-fg)] font-medium text-sm cursor-default pointer-events-none focus:outline-none"
						/>
						<button
							type="button"
							onClick={() => onChange("")}
							className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--accent-fg)] opacity-75 hover:opacity-100 transition-opacity">
							<X size={12} />
						</button>
					</>
				) : (
					<>
						<Listbox.Button className="w-full border border-solid border-[var(--border)] rounded-lg px-3 py-2 pr-8 bg-transparent text-sm text-left cursor-pointer flex items-center focus:outline-none focus:border-[var(--accent)] transition-colors">
							<span className="text-[var(--text-muted)]">{t("enCardList.triggerPlaceholder")}</span>
						</Listbox.Button>
						<ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
						<Listbox.Options
							anchor={{ to: "bottom start", gap: 4 }}
							className="z-[var(--z-dropdown)] w-[var(--button-width)] border border-[var(--border)] rounded-xl bg-[var(--dropdown-bg)] backdrop-blur-md shadow-xl max-h-56 overflow-auto">
							{options.map((opt) => (
								<Listbox.Option
									key={opt}
									value={opt}
									className={({ active, selected }) =>
										`px-3 py-2 cursor-pointer transition-colors flex items-center gap-2 ${
											selected ? "bg-[var(--accent)] text-[var(--accent-fg)] font-medium"
											: active ? "bg-[var(--surface-tint)] text-[var(--text)]"
											: "text-[var(--text)]"
										}`
									}>
									{TRIGGER_ICON_MAP[opt]
										? <img src={TRIGGER_ICON_MAP[opt]} alt={opt} className="w-4 h-4 object-contain shrink-0" />
										: <span className="w-4 h-4 shrink-0" />}
									<span className="text-sm">{opt}</span>
								</Listbox.Option>
							))}
						</Listbox.Options>
					</>
				)}
			</div>
		</Listbox>
	);
}

TriggerCombobox.propTypes = {
	value: PropTypes.string.isRequired,
	onChange: PropTypes.func.isRequired,
	options: PropTypes.arrayOf(PropTypes.string).isRequired,
};

// ── Bilingual neostandard combobox (JP名（中文名）) ────────────────────────────

export function NeoCombobox({ value, onChange, jpMap, cnMap }) {
	const { t } = useLocale();
	const [query, setQuery] = useState("");

	const items = useMemo(
		() =>
			Object.keys(jpMap)
				.sort()
				.map((key) => ({
					key,
					label: cnMap?.[key] ? `${key}（${cnMap[key]}）` : key,
				})),
		[jpMap, cnMap]
	);

	const filtered = query === ""
		? items
		: items.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()));

	const displayLabel = value
		? cnMap?.[value]
			? `${value}（${cnMap[value]}）`
			: value
		: "";

	return (
		<Combobox value={value} onChange={(v) => onChange(v ?? "")} onClose={() => setQuery("")} immediate>
			<div className="relative">
				<Combobox.Input
					autoComplete="off"
					readOnly={!!value}
					placeholder={t("enCardList.seriesPlaceholder")}
					displayValue={() => displayLabel}
					onChange={(e) => setQuery(e.target.value)}
					className={`w-full border border-solid rounded-lg px-3 py-2 pr-8 text-sm focus:outline-none transition-colors ${
						value
							? "bg-[var(--accent)] text-[var(--accent-fg)] border-transparent cursor-default pointer-events-none font-medium"
							: "bg-transparent border-[var(--border)] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)]"
					}`}
				/>
				{value ? (
					<button
						type="button"
						onClick={() => onChange("")}
						className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--accent-fg)] opacity-75 hover:opacity-100 transition-opacity">
						<X size={12} />
					</button>
				) : (
					<Combobox.Button className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
						<ChevronDown size={14} />
					</Combobox.Button>
				)}
				{!value && (
					<Combobox.Options
						anchor={{ to: "bottom start", gap: 4 }}
						className="z-[var(--z-dropdown)] w-[var(--input-width)] border border-[var(--border)] rounded-xl bg-[var(--dropdown-bg)] backdrop-blur-md shadow-xl max-h-56 overflow-auto">
						{filtered.length === 0 ? (
							<div className="px-3 py-2 text-sm text-[var(--text-muted)]">
								{t("enCardList.comboboxEmpty")}
							</div>
						) : (
							filtered.map(({ key, label }) => (
								<Combobox.Option
									key={key}
									value={key}
									className={({ active, selected }) =>
										`px-3 py-2 text-sm cursor-pointer transition-colors ${
											selected ? "bg-[var(--accent)] text-[var(--accent-fg)] font-medium"
											: active ? "bg-[var(--surface-tint)] text-[var(--text)]"
											: "text-[var(--text)]"
										}`
									}>
									{label}
								</Combobox.Option>
							))
						)}
					</Combobox.Options>
				)}
			</div>
		</Combobox>
	);
}

NeoCombobox.propTypes = {
	value: PropTypes.string.isRequired,
	onChange: PropTypes.func.isRequired,
	jpMap: PropTypes.object.isRequired,
	cnMap: PropTypes.object,
};

// ── Range select ──────────────────────────────────────────────────────────────

function ValueListbox({ value, options, onChange, formatOption }) {
	return (
		<Listbox value={value} onChange={onChange}>
			<div className="relative flex-1 min-w-0">
				<Listbox.Button className="w-full border border-[var(--border)] rounded-lg px-3 py-2 pr-8 text-sm text-[var(--text)] bg-transparent focus:outline-none focus:border-[var(--accent)] transition-colors text-left cursor-pointer">
					{formatOption(value)}
					<ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
				</Listbox.Button>
				<Listbox.Options
					anchor={{ to: "bottom start", gap: 4 }}
					className="z-[var(--z-dropdown)] w-[var(--button-width)] border border-[var(--border)] rounded-xl bg-[var(--dropdown-bg)] backdrop-blur-md shadow-xl max-h-56 overflow-auto">
					{options.map((o) => (
						<Listbox.Option
							key={o}
							value={o}
							className={({ active, selected }) =>
								`px-3 py-2 text-sm cursor-pointer transition-colors ${
									selected ? "bg-[var(--accent)] text-[var(--accent-fg)] font-medium"
									: active ? "bg-[var(--surface-tint)] text-[var(--text)]"
									: "text-[var(--text)]"
								}`
							}>
							{formatOption(o)}
						</Listbox.Option>
					))}
				</Listbox.Options>
			</div>
		</Listbox>
	);
}

ValueListbox.propTypes = {
	value: PropTypes.number.isRequired,
	options: PropTypes.arrayOf(PropTypes.number).isRequired,
	onChange: PropTypes.func.isRequired,
	formatOption: PropTypes.func.isRequired,
};

export function RangeSelect({ value, options, onChange, formatOption = String }) {
	const [minVal, maxVal] = value;
	return (
		<div className="flex items-center gap-2 w-full">
			<ValueListbox
				value={minVal}
				options={options.filter((o) => o <= maxVal)}
				onChange={(v) => onChange([v, maxVal])}
				formatOption={formatOption}
			/>
			<span className="text-xs text-[var(--text-muted)] shrink-0">—</span>
			<ValueListbox
				value={maxVal}
				options={options.filter((o) => o >= minVal)}
				onChange={(v) => onChange([minVal, v])}
				formatOption={formatOption}
			/>
		</div>
	);
}

RangeSelect.propTypes = {
	value: PropTypes.arrayOf(PropTypes.number).isRequired,
	options: PropTypes.arrayOf(PropTypes.number).isRequired,
	onChange: PropTypes.func.isRequired,
	formatOption: PropTypes.func,
};
