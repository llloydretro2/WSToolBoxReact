import React from "react";
import PropTypes from "prop-types";
import { Plus, X } from "lucide-react";
import { NumInput } from "./FieldControls.jsx";

export default function VariableDefPanel({ variables, onAdd, onRemove, onUpdate, t }) {
	return (
		<div className="border border-[var(--border)] rounded-2xl bg-white/70 backdrop-blur-md p-4 mb-4">
			<div className="flex items-center justify-between mb-3">
				<p className="text-[10px] font-black tracking-widest uppercase text-[var(--text-secondary)]">
					{t("damage.var.title")}
				</p>
				{variables.length < 10 && (
					<button
						onClick={onAdd}
						className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full
						           border border-[var(--border)] text-[var(--text-secondary)]
						           hover:border-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
						<Plus size={10} />{t("damage.var.addVar")}
					</button>
				)}
			</div>

			{variables.length === 0 ? (
				<p className="text-sm text-[var(--text-muted)] text-center py-2">{t("damage.var.noVars")}</p>
			) : (
				<div className="flex flex-col gap-2">
					{variables.map((v) => (
						<div key={v.id} className="flex items-center gap-2 flex-wrap">
							<input
								value={v.name}
								onChange={(e) =>
									onUpdate(v.id, "name", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 2) || v.name)
								}
								className="w-10 text-center text-sm font-black border border-[var(--border)] rounded-lg px-1 py-1
								           bg-transparent text-[var(--text-muted)] focus:outline-none focus:border-[var(--text-muted)]"
							/>
							<span className="text-xs text-[var(--text-muted)]">{t("damage.var.range")}</span>
							<div className="w-14">
								<NumInput value={v.min} onChange={(val) => onUpdate(v.id, "min", Math.min(val, v.max))} min={0} max={20} />
							</div>
							<span className="text-xs text-[var(--text-muted)]">{t("damage.var.to")}</span>
							<div className="w-14">
								<NumInput value={v.max} onChange={(val) => onUpdate(v.id, "max", Math.max(val, v.min))} min={0} max={20} />
							</div>
							<button
								onClick={() => onRemove(v.id)}
								className="p-1 text-[var(--text-muted)] hover:text-red-500 transition-colors">
								<X size={13} />
							</button>
						</div>
					))}
				</div>
			)}
		</div>
	);
}

VariableDefPanel.propTypes = {
	variables: PropTypes.array.isRequired,
	onAdd: PropTypes.func.isRequired,
	onRemove: PropTypes.func.isRequired,
	onUpdate: PropTypes.func.isRequired,
	t: PropTypes.func.isRequired,
};
