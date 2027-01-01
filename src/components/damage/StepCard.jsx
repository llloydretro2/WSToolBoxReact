import React from "react";
import PropTypes from "prop-types";
import { ChevronUp, ChevronDown, Copy, Trash2 } from "lucide-react";
import { StepInput, Row, L, Lbl, Sub } from "./FieldControls.jsx";

const numOrVar = PropTypes.oneOfType([PropTypes.number, PropTypes.string]);
const stepShape = PropTypes.shape({
	id: PropTypes.number,
	type: PropTypes.string,
	n: numOrVar,
	m: numOrVar,
	y: numOrVar,
	times: numOrVar,
	dmg: numOrVar,
	perClimax: numOrVar,
	triggerRate: PropTypes.number,
	bonusDmg: numOrVar,
});

export default function StepCard({ step, idx, total, onUpdate, onRemove, onMove, onDuplicate, sd, stepTypes, variables = [] }) {
	const cfg = stepTypes?.find((t) => t.id === step.type);

	const SI = (field, props = {}) => (
		<StepInput
			value={step[field] ?? 1}
			onChange={(v) => onUpdate(step.id, field, v)}
			variables={variables}
			nMin={step[`${field}Min`]}
			nMax={step[`${field}Max`]}
			onChangeNMin={(v) => onUpdate(step.id, `${field}Min`, v)}
			onChangeNMax={(v) => onUpdate(step.id, `${field}Max`, v)}
			{...props}
		/>
	);

	return (
		<div className="border border-[var(--border)] rounded-xl bg-[var(--surface-tint)] px-3 py-3">
			<div className="flex items-center justify-between mb-2">
				<div className="flex items-center gap-2">
					<span className="text-[10px] font-black text-[var(--text-muted)] w-4 text-center shrink-0">{idx + 1}</span>
					<span
						style={{ backgroundColor: cfg?.badgeColor ?? "#16a34a" }}
						className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white">
						{cfg?.label}
					</span>
				</div>
				<div className="flex items-center">
					<button
						onClick={() => onMove(idx, -1)}
						disabled={idx === 0}
						className="p-1 text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-25 transition-colors">
						<ChevronUp size={13} />
					</button>
					<button
						onClick={() => onMove(idx, 1)}
						disabled={idx === total - 1}
						className="p-1 text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-25 transition-colors">
						<ChevronDown size={13} />
					</button>
					<button
						onClick={() => onDuplicate(step.id)}
						className="p-1 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
						<Copy size={13} />
					</button>
					<button
						onClick={() => onRemove(step.id)}
						className="p-1 text-[var(--text-muted)] hover:text-[var(--danger-strong)] transition-colors">
						<Trash2 size={13} />
					</button>
				</div>
			</div>

			<div className="flex flex-col gap-1.5 pl-6">
				{step.type === "direct" && (
					<Row><Lbl>{sd("dealDmg")}</Lbl>{SI("n")}<L>{sd("pts")}</L></Row>
				)}

				{step.type === "cancel" && (
					<>
						<Row><Lbl>{sd("mainDmg")}</Lbl>{SI("n")}<L>{sd("pts")}</L></Row>
						<Row>
							<Lbl>{sd("cancelThen")}</Lbl>{SI("m")}<L>{sd("pts")}</L>
							<L>×</L><StepInput value={step.times ?? 1} onChange={(v) => onUpdate(step.id, "times", v)} max={8} variables={variables} /><L>{sd("times")}</L>
						</Row>
					</>
				)}

				{step.type === "top_remove_cx" && (
					<>
						<Row><Lbl>{sd("lookTop")}</Lbl>{SI("n", { max: 15 })}<L>{sd("cards")}</L></Row>
						<Sub>{sd("sendCxToGrave")}</Sub>
					</>
				)}

				{step.type === "bottom_flip_count" && (
					<>
						<Row><Lbl>{sd("flipBottom")}</Lbl>{SI("n", { max: 15 })}<L>{sd("cards")}</L></Row>
						<Sub>{sd("singleCxDmg")}</Sub>
					</>
				)}

				{step.type === "bottom_flip_any" && (
					<>
						<Row><Lbl>{sd("flipBottom")}</Lbl>{SI("n", { max: 15 })}<L>{sd("cards")}</L></Row>
						<Row><Lbl>{sd("ifCx")}</Lbl>{SI("dmg")}<L>{sd("dmgPts")}</L></Row>
					</>
				)}

				{step.type === "return_cx" && (
					<>
						<Row><Lbl>{sd("fromGrave")}</Lbl>{SI("n", { max: 8 })}<L>{sd("backToDeck")}</L></Row>
						<Sub>{sd("takeFull")}</Sub>
					</>
				)}

				{step.type === "cancel_return" && (
					<>
						<Row><Lbl>{sd("mainDmg")}</Lbl>{SI("n")}<L>{sd("pts")}</L></Row>
						<Row><Lbl>{sd("returnNonCx")}</Lbl>{SI("y", { max: 20 })}<L>{sd("notEnough")}</L></Row>
						<Sub>{sd("takeFull")}</Sub>
					</>
				)}

				{step.type === "bottom_flip" && (
					<>
						<Row><Lbl>{sd("flipBottom")}</Lbl>{SI("n", { max: 15 })}<L>{sd("cards")}</L></Row>
						<Row>
							<Lbl>{sd("every")}</Lbl>
							<StepInput value={step.perClimax ?? 1} onChange={(v) => onUpdate(step.id, "perClimax", v)} max={typeof step.n === "number" ? step.n : 15} variables={variables} />
							<L>{sd("perCx")}</L>
						</Row>
						<Row>
							<Lbl>{sd("dealDmg")}</Lbl>{SI("dmg")}<L>{sd("dmgPts")}</L>
							<L>×</L><StepInput value={step.times ?? 1} onChange={(v) => onUpdate(step.id, "times", v)} max={8} variables={variables} /><L>{sd("times")}</L>
						</Row>
					</>
				)}

				{step.type === "attack" && (
					<>
						<Row><Lbl>{sd("baseDmg")}</Lbl>{SI("n")}<L>{sd("pts")}</L></Row>
						<Row>
							<Lbl>{sd("triggerRate")}</Lbl>
							<StepInput value={step.triggerRate ?? 50} onChange={(v) => onUpdate(step.id, "triggerRate", v)} min={1} max={100} variables={variables} />
							<L>{sd("triggerBonus")}</L>
						</Row>
						<Row><Lbl>{sd("triggerThen")}</Lbl>{SI("bonusDmg")}<L>{sd("pts")}</L></Row>
					</>
				)}
			</div>
		</div>
	);
}

StepCard.propTypes = {
	step: stepShape.isRequired,
	idx: PropTypes.number.isRequired,
	total: PropTypes.number.isRequired,
	onUpdate: PropTypes.func.isRequired,
	onRemove: PropTypes.func.isRequired,
	onMove: PropTypes.func.isRequired,
	onDuplicate: PropTypes.func.isRequired,
	sd: PropTypes.func,
	stepTypes: PropTypes.array,
	variables: PropTypes.arrayOf(PropTypes.string),
};
