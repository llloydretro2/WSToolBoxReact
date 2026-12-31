import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import PropTypes from "prop-types";
import { ChevronDown } from "lucide-react";

// ── StateField — compact label + input cell for opponent state grid ───────────

export function StateField({ label, value, onChange, min = 0, max = 99, unit, variables = [] }) {
	return (
		<div className="flex flex-col gap-1.5">
			<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
				{label}
			</p>
			<div className="flex items-center gap-1.5">
				<NumInput value={value} onChange={onChange} min={min} max={max} variables={variables} />
				{unit && <span className="text-xs text-[var(--text-muted)] shrink-0">{unit}</span>}
			</div>
		</div>
	);
}
StateField.propTypes = {
	label: PropTypes.string.isRequired,
	value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
	onChange: PropTypes.func.isRequired,
	min: PropTypes.number,
	max: PropTypes.number,
	unit: PropTypes.string,
	variables: PropTypes.arrayOf(PropTypes.string),
};

export function Row({ children }) { return <div className="flex items-center gap-1.5">{children}</div>; }
Row.propTypes = { children: PropTypes.node };

// Muted unit text (张, 点, 次…)
export function L({ children }) { return <span className="text-xs text-[var(--text-muted)]">{children}</span>; }
L.propTypes = { children: PropTypes.node };

// Row-leading label (主伤, 造成, 触发率…)
export function Lbl({ children }) { return <span className="text-xs text-[var(--text-secondary)] shrink-0">{children}</span>; }
Lbl.propTypes = { children: PropTypes.node };

// Static description line — replaces info-only rows
export function Sub({ children }) { return <p className="text-[10px] text-[var(--text-muted)] leading-snug">{children}</p>; }
Sub.propTypes = { children: PropTypes.node };

export function NumInput({ value, onChange, min = 0, max = 99, variables = [] }) {
	const isVar = typeof value === "string";
	const [draft, setDraft] = useState(isVar ? "" : String(value));

	useEffect(() => { if (!isVar) setDraft(String(value)); }, [value, isVar]);

	const commit = (raw) => {
		const n = parseInt(raw, 10);
		const clamped = isNaN(n) ? min : Math.max(min, Math.min(max, n));
		setDraft(String(clamped));
		if (clamped !== value) onChange(clamped);
	};

	if (variables.length === 0 && !isVar) {
		return (
			<input
				type="text"
				inputMode="numeric"
				value={draft}
				onChange={(e) => setDraft(e.target.value)}
				onBlur={(e) => commit(e.target.value)}
				onKeyDown={(e) => { if (e.key === "Enter") commit(e.target.value); }}
				className="w-full border border-solid border-[var(--border)] rounded-lg px-2 py-1.5
				           text-sm text-[var(--text)] bg-transparent focus:outline-none
				           focus:border-[var(--text-muted)] transition-colors text-center"
			/>
		);
	}

	return (
		<div className="flex items-center gap-1 flex-1 min-w-0">
			{!isVar ? (
				<input
					type="text"
					inputMode="numeric"
					value={draft}
					onChange={(e) => setDraft(e.target.value)}
					onBlur={(e) => commit(e.target.value)}
					onKeyDown={(e) => { if (e.key === "Enter") commit(e.target.value); }}
					className="flex-1 min-w-0 border border-solid border-[var(--border)] rounded-lg px-2 py-1.5
					           text-sm text-[var(--text)] bg-transparent focus:outline-none
					           focus:border-[var(--text-muted)] transition-colors text-center"
				/>
			) : (
				<div
					className="flex-1 min-w-0 text-center text-sm font-black rounded-lg px-2 py-1.5"
					style={{ backgroundColor: "var(--text-muted)", color: "white" }}>
					{value}
				</div>
			)}
			{variables.length > 0 && (
				<VarDropdown
					selected={isVar ? value : null}
					variables={variables}
					onSelect={(name) => (name ? onChange(name) : onChange(min))}
				/>
			)}
		</div>
	);
}
NumInput.propTypes = {
	value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
	onChange: PropTypes.func,
	min: PropTypes.number,
	max: PropTypes.number,
	variables: PropTypes.arrayOf(PropTypes.string),
};

// VarDropdown renders its panel via createPortal to escape backdrop-filter / overflow-hidden
// stacking contexts in GroupPanel — otherwise the popup gets clipped or z-index-isolated.
export function VarDropdown({ selected, variables, onSelect }) {
	const [open, setOpen] = useState(false);
	const [dropPos, setDropPos] = useState({ top: 0, left: 0 });
	const triggerRef = useRef(null);
	const panelRef = useRef(null);

	const isDp = selected === "dp";
	const isVar = selected && !isDp;
	const label = isDp ? "自动" : (isVar ? selected : "fx");

	const handleToggle = () => {
		if (!open && triggerRef.current) {
			const rect = triggerRef.current.getBoundingClientRect();
			setDropPos({ top: rect.bottom + 4, left: rect.left });
		}
		setOpen((o) => !o);
	};

	useEffect(() => {
		if (!open) return;
		const handler = (e) => {
			if (!triggerRef.current?.contains(e.target) && !panelRef.current?.contains(e.target)) {
				setOpen(false);
			}
		};
		document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, [open]);

	return (
		<div className="relative inline-block">
			<button
				ref={triggerRef}
				type="button"
				onClick={handleToggle}
				className={`inline-flex items-center gap-0.5 text-[9px] font-black px-1.5 py-0.5 rounded-md border transition-colors leading-none
					${isDp
						? "bg-blue-500 text-white border-blue-500"
						: isVar
							? "bg-[var(--text-muted)] text-white border-[var(--text-muted)]"
							: "text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--text-muted)] hover:text-[var(--text-secondary)]"
					}`}>
				{label}
				<ChevronDown size={7} className={`transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
			</button>

			{open && createPortal(
				<div
					ref={panelRef}
					style={{ position: "fixed", top: dropPos.top, left: dropPos.left, zIndex: 9999 }}
					className="bg-white border border-[var(--border)] rounded-xl shadow-lg p-1 flex flex-col gap-0.5 min-w-[52px]">
					<button
						type="button"
						onClick={() => { onSelect(null); setOpen(false); }}
						className={`text-[10px] font-bold px-2 py-1 rounded-lg text-center transition-colors
							${!selected
								? "bg-[var(--text-muted)] text-white"
								: "text-[var(--text-muted)] hover:bg-[var(--card-background)]"
							}`}>
						固定
					</button>
					{variables.map((name) => {
						const display = name === "dp" ? "自动" : name;
						const isActive = selected === name;
						return (
							<button
								key={name}
								type="button"
								onClick={() => { onSelect(name); setOpen(false); }}
								className={`text-[10px] font-black px-2 py-1 rounded-lg text-center transition-colors
									${isActive
										? name === "dp" ? "bg-blue-500 text-white" : "bg-[var(--text-muted)] text-white"
										: "text-[var(--text)] hover:bg-[var(--card-background)]"
									}`}>
								{display}
							</button>
						);
					})}
				</div>,
				document.body
			)}
		</div>
	);
}
VarDropdown.propTypes = {
	selected: PropTypes.string,
	variables: PropTypes.arrayOf(PropTypes.string).isRequired,
	onSelect: PropTypes.func.isRequired,
};

export function StepInput({
	value, onChange, min = 1, max = 20, variables = [],
	nMin, nMax, onChangeNMin, onChangeNMax,
}) {
	const isVar = typeof value === "string";
	const isDp = value === "dp";
	const [draft, setDraft] = useState(isVar ? "" : String(value));

	useEffect(() => { if (!isVar) setDraft(String(value)); }, [value, isVar]);

	const commit = (raw) => {
		const n = parseInt(raw, 10);
		const clamped = isNaN(n) ? min : Math.max(min, Math.min(max, n));
		setDraft(String(clamped));
		if (clamped !== value) onChange(clamped);
	};

	const commitRange = (raw, setter, lo, hi) => {
		const n = parseInt(raw, 10);
		if (!isNaN(n)) setter(Math.max(lo, Math.min(hi, n)));
	};

	return (
		<div className="inline-flex items-center gap-1">
			{!isVar && (
				<div className="inline-flex items-center border border-solid border-[var(--border)] rounded-md overflow-hidden">
					<button
						type="button"
						onClick={() => onChange(Math.max(min, Number(value) - 1))}
						disabled={Number(value) <= min}
						className="px-1.5 py-1 text-[var(--text-muted)] hover:bg-[var(--card-background)] hover:text-[var(--text)] transition-colors disabled:opacity-30 text-xs leading-none select-none">
						−
					</button>
					<input
						type="text"
						inputMode="numeric"
						value={draft}
						onChange={(e) => setDraft(e.target.value)}
						onBlur={(e) => commit(e.target.value)}
						onKeyDown={(e) => { if (e.key === "Enter") commit(e.target.value); }}
						className="w-8 text-xs text-[var(--text)] bg-transparent focus:outline-none text-center border-x border-[var(--border)] py-1"
					/>
					<button
						type="button"
						onClick={() => onChange(Math.min(max, Number(value) + 1))}
						disabled={Number(value) >= max}
						className="px-1.5 py-1 text-[var(--text-muted)] hover:bg-[var(--card-background)] hover:text-[var(--text)] transition-colors disabled:opacity-30 text-xs leading-none select-none">
						+
					</button>
				</div>
			)}

			{isDp && (
				<div className="inline-flex items-center gap-1">
					<input
						type="number"
						value={nMin ?? 1}
						min={1}
						max={nMax ?? max}
						onChange={(e) => commitRange(e.target.value, onChangeNMin ?? (() => {}), 1, nMax ?? max)}
						className="w-11 text-xs text-center border border-[var(--border)] rounded px-1 py-0.5
						           text-[var(--text)] bg-transparent focus:outline-none focus:border-blue-400"
					/>
					<span className="text-[10px] text-[var(--text-muted)]">~</span>
					<input
						type="number"
						value={nMax ?? max}
						min={nMin ?? 1}
						max={max}
						onChange={(e) => commitRange(e.target.value, onChangeNMax ?? (() => {}), nMin ?? 1, max)}
						className="w-11 text-xs text-center border border-[var(--border)] rounded px-1 py-0.5
						           text-[var(--text)] bg-transparent focus:outline-none focus:border-blue-400"
					/>
				</div>
			)}

			{variables.length > 0 && (
				<VarDropdown
					selected={isVar ? value : null}
					variables={variables}
					onSelect={(name) => (name ? onChange(name) : onChange(min))}
				/>
			)}
		</div>
	);
}
StepInput.propTypes = {
	value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
	onChange: PropTypes.func,
	min: PropTypes.number,
	max: PropTypes.number,
	variables: PropTypes.arrayOf(PropTypes.string),
	nMin: PropTypes.number,
	nMax: PropTypes.number,
	onChangeNMin: PropTypes.func,
	onChangeNMax: PropTypes.func,
};

export function TrialsSelector({ value, onChange, t }) {
	return (
		<div className="flex items-center justify-between mb-3">
			<span className="text-xs text-[var(--text-secondary)]">{t("damage.var.trialsLabel")}</span>
			<div className="inline-flex border border-[var(--border)] rounded-lg overflow-hidden">
				{[
					{ val: null, label: t("damage.var.trialsAuto") },
					{ val: 10_000, label: "1万" },
					{ val: 50_000, label: "5万" },
					{ val: 100_000, label: "10万" },
				].map(({ val, label }) => (
					<button
						key={String(val)}
						type="button"
						onClick={() => onChange(val)}
						className={`px-3 py-1.5 text-[11px] font-bold border-r border-[var(--border)] last:border-r-0 transition-colors
							${value === val
								? "bg-[var(--text)] text-[var(--background)]"
								: "bg-transparent text-[var(--text)] hover:bg-[var(--card-background)]"
							}`}>
						{label}
					</button>
				))}
			</div>
		</div>
	);
}
TrialsSelector.propTypes = {
	value: PropTypes.number,
	onChange: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};

export function ProgressBar({ progress, eta, t }) {
	return (
		<div className="mb-4">
			<div className="w-full h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
				<div
					className="h-full bg-[var(--text-muted)] rounded-full transition-[width] duration-200 ease-out"
					style={{ width: `${progress}%` }}
				/>
			</div>
			<div className="flex items-center justify-between mt-1">
				{eta != null ? (
					<span className="text-[10px] text-[var(--text-muted)] tabular-nums">
						{t("damage.var.etaLabel")} {eta}{t("damage.var.etaSeconds")}
					</span>
				) : <span />}
				<span className="text-[10px] text-[var(--text-muted)] tabular-nums">{progress}%</span>
			</div>
		</div>
	);
}
ProgressBar.propTypes = {
	progress: PropTypes.number.isRequired,
	eta: PropTypes.number,
	t: PropTypes.func,
};
