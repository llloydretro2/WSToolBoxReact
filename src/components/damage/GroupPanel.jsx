import React from "react";
import PropTypes from "prop-types";
import { Plus, X } from "lucide-react";
import { useLocale } from "../../contexts/LocaleContext.jsx";
import { Panel } from "../ui";
import { GROUP_LABELS, GROUP_COLORS } from "./stepHelpers.js";
import StepCard from "./StepCard.jsx";

export default function GroupPanel({
	group,
	groupIdx,
	groupCount,
	onAddStep,
	onRemoveGroup,
	onRemoveStep,
	onUpdateStep,
	onMoveStep,
	onDuplicateStep,
	onClearSteps,
	stepTypes,
	sd,
	variables = [],
}) {
	const { t } = useLocale();
	const label = GROUP_LABELS[groupIdx] ?? String(groupIdx + 1);
	const color = GROUP_COLORS[groupIdx] ?? "#52675a";

	return (
		<Panel
			variant="surface"
			padding="none"
			style={{ borderTopColor: color, borderTopWidth: 3 }}>
			<div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
				<div className="flex items-center gap-2">
					<span className="text-xl font-black" style={{ color }}>{label}</span>
					<span className="text-sm font-bold text-[var(--text)]">
						{t("damage.perm.group").replace("{{label}}", label)}
					</span>
					{group.steps.length > 0 && (
						<span
							className="text-[10px] font-black px-1.5 py-0.5 rounded-full"
							style={{ backgroundColor: color + "22", color }}>
							{group.steps.length}
						</span>
					)}
				</div>
				<div className="flex items-center gap-1">
					{group.steps.length > 0 && (
						<button
							onClick={() => onClearSteps(group.id)}
							className="text-[10px] text-[var(--text-muted)] hover:text-[var(--danger-strong)] transition-colors font-medium px-2 py-1">
							{t("damage.perm.clearGroup")}
						</button>
					)}
					{groupCount > 1 && (
						<button
							onClick={() => onRemoveGroup(group.id)}
							className="p-1 text-[var(--text-muted)] hover:text-[var(--danger-strong)] transition-colors">
							<X size={14} />
						</button>
					)}
				</div>
			</div>

			<div className="px-4 pt-3 flex flex-wrap gap-1.5">
				{stepTypes.map((cfg) => (
					<button
						key={cfg.id}
						onClick={() => onAddStep(group.id, cfg.id)}
						className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full
						           border border-[var(--border)] text-[var(--text-secondary)]
						           hover:border-[var(--border-strong)] hover:text-[var(--text)] transition-colors">
						<Plus size={9} />{cfg.label}
					</button>
				))}
			</div>

			<div className="p-4">
				{group.steps.length === 0 ? (
					<p className="text-sm text-[var(--text-muted)] text-center py-4">{t("damage.perm.groupEmpty")}</p>
				) : (
					<div className="flex flex-col gap-2">
						{group.steps.map((step, idx) => (
							<StepCard
								key={step.id}
								step={step}
								idx={idx}
								total={group.steps.length}
								onUpdate={(sid, field, val) => onUpdateStep(group.id, sid, field, val)}
								onRemove={(sid) => onRemoveStep(group.id, sid)}
								onMove={(i, dir) => onMoveStep(group.id, i, dir)}
								onDuplicate={(sid) => onDuplicateStep(group.id, sid)}
								sd={sd}
								stepTypes={stepTypes}
								variables={variables}
							/>
						))}
					</div>
				)}
			</div>
		</Panel>
	);
}

GroupPanel.propTypes = {
	group: PropTypes.shape({ id: PropTypes.number, steps: PropTypes.array }).isRequired,
	groupIdx: PropTypes.number.isRequired,
	groupCount: PropTypes.number.isRequired,
	onAddStep: PropTypes.func.isRequired,
	onRemoveGroup: PropTypes.func.isRequired,
	onRemoveStep: PropTypes.func.isRequired,
	onUpdateStep: PropTypes.func.isRequired,
	onMoveStep: PropTypes.func.isRequired,
	onDuplicateStep: PropTypes.func.isRequired,
	onClearSteps: PropTypes.func.isRequired,
	stepTypes: PropTypes.array.isRequired,
	sd: PropTypes.func.isRequired,
	variables: PropTypes.arrayOf(PropTypes.string),
};
