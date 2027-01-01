import React, { useState } from "react";
import PropTypes from "prop-types";
import { X } from "lucide-react";
import { Panel, Button, SectionEyebrow } from "../ui";

function applyLvUp(cl, lv, r) {
	while (cl >= 7 && lv < 4) {
		lv++;
		cl -= 7;
		r += 6;
	}
	return { cl, lv, r };
}

export default function InteractiveSession({ policy, specs, labels, init, t, onClose }) {
	const [si, setSi] = useState(0);
	const [d, setD] = useState(init.d);
	const [c, setC] = useState(init.c);
	const [r, setR] = useState(init.r);
	const [rc, setRC] = useState(init.rc);
	const [cl, setCL] = useState(init.cl);
	const [lv, setLV] = useState(init.lv);
	const [k, setK] = useState(1);
	const [log, setLog] = useState([]);

	const optN =
		lv < 4 && si < specs.length && d > 0
			? (policy.getOptN(si, d, c, r, rc, cl, lv) ?? 1)
			: null;

	const pushLog = (msg) => setLog((prev) => [...prev, msg]);

	const handleHit = () => {
		if (optN === null) return;
		const nd = d - optN;
		const nc = c;
		let nr = r;
		const nrc = rc;
		const { cl: ncl, lv: nlv, r: nr2 } = applyLvUp(cl + optN, lv, nr);
		nr = nr2;
		if (nd <= 0 && nr > 0) {
			const rf = applyLvUp(ncl + 1, nlv, 0);
			pushLog(`${t("damage.dp.session.hit")} ${optN}pt → Refresh → Level ${rf.lv} Clock ${rf.cl}`);
			setD(nr); setC(nrc); setR(rf.r); setRC(0); setCL(rf.cl); setLV(rf.lv);
		} else {
			pushLog(`${t("damage.dp.session.hit")} ${optN}pt → Level ${nlv} Clock ${ncl}`);
			setD(nd); setC(nc); setR(nr); setRC(nrc); setCL(ncl); setLV(nlv);
		}
		setSi(si + 1);
	};

	const handleCancel = () => {
		const kk = Math.max(1, Math.min(k, optN ?? 1));
		pushLog(`${t("damage.dp.session.cancel")} k=${kk} → 牌库 ${d - kk}/${c - 1}`);
		setD(d - kk); setC(c - 1); setR(r + kk); setRC(rc + 1);
		setSi(si + 1);
		setK(1);
	};

	const done = lv >= 4;
	const ended = si >= specs.length;

	return (
		<Panel variant="surface" padding="md" accentTop className="mt-4">
			<div className="flex items-center justify-between mb-4">
				<SectionEyebrow className="text-[var(--accent)]">
					{t("damage.dp.session.title")}
				</SectionEyebrow>
				<div className="flex items-center gap-2">
					<span className="text-[10px] text-[var(--text-muted)]">
						{t("damage.dp.session.step")} {Math.min(si + 1, specs.length)} / {specs.length}
					</span>
					<button onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--danger-strong)] transition-colors">
						<X size={14} />
					</button>
				</div>
			</div>

			<div className="grid grid-cols-3 gap-2 mb-4 text-center">
				{[
					{ label: t("damage.deckState"), value: `${d}/${c}` },
					{ label: t("damage.healthState"), value: `Lv${lv} Cl${cl}` },
					{ label: t("damage.restState"), value: `${r}/${rc}` },
				].map(({ label, value }) => (
					<div key={label} className="border border-[var(--border)] rounded-xl p-2 bg-[var(--surface-tint)]">
						<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-0.5">{label}</p>
						<p className="text-sm font-black text-[var(--text)]">{value}</p>
					</div>
				))}
			</div>

			{done && (
				<p className="text-center text-lg font-black text-[var(--success-strong)] py-4">{t("damage.dp.session.killed")}</p>
			)}

			{!done && ended && (
				<p className="text-center text-sm text-[var(--text-muted)] py-4">{t("damage.dp.session.done")}</p>
			)}

			{!done && !ended && optN !== null && (
				<div className="flex flex-col gap-3">
					<div className="border border-[var(--border-strong)] rounded-xl p-4 bg-[var(--accent-soft)] text-center">
						{labels?.[si] && (
							<div className="flex items-center justify-center gap-1.5 mb-2">
								<span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[var(--accent)] text-[var(--accent-fg)]">
									{t("damage.perm.group").replace("{{label}}", labels[si].groupLabel)}
								</span>
								<span className="text-[10px] text-[var(--text-secondary)]">
									{t(`damage.steps.${labels[si].stepType}`)}
								</span>
							</div>
						)}
						<p className="text-[10px] font-black tracking-widest uppercase text-[var(--accent)] mb-1">
							{t("damage.dp.session.recommend")}
						</p>
						<p className="text-4xl font-black text-[var(--text)] leading-none">{optN}</p>
						<p className="text-[10px] text-[var(--text-muted)] mt-1">{t("damage.var.pts")}</p>
					</div>

					<button
						type="button"
						onClick={handleHit}
						className="w-full py-2.5 rounded-xl bg-[var(--success)] text-white text-sm font-bold
						           hover:bg-[var(--success-strong)] transition-colors flex items-center justify-center gap-2">
						{t("damage.dp.session.hit")} +{optN} Clock
					</button>

					<div className="flex items-center gap-2">
						<Button variant="danger" size="md" onClick={handleCancel} className="flex-1">
							{t("damage.dp.session.cancel")} k=
						</Button>
						<div className="inline-flex items-center border border-[var(--border)] rounded-lg overflow-hidden shrink-0">
							<button
								onClick={() => setK(Math.max(1, k - 1))}
								className="px-2 py-2 text-[var(--text-muted)] hover:bg-[var(--surface-tint)] text-xs select-none">
								−
							</button>
							<span className="w-8 text-center text-sm font-bold text-[var(--text)] select-none">{k}</span>
							<button
								onClick={() => setK(Math.min(optN, k + 1))}
								className="px-2 py-2 text-[var(--text-muted)] hover:bg-[var(--surface-tint)] text-xs select-none">
								+
							</button>
						</div>
					</div>
				</div>
			)}

			{log.length > 0 && (
				<div className="mt-4 flex flex-col gap-1">
					<p className="text-[9px] font-black tracking-widest uppercase text-[var(--text-muted)] mb-1">
						{t("damage.dp.session.history")}
					</p>
					{log.map((entry, i) => (
						<p key={i} className="text-[11px] text-[var(--text-secondary)] font-mono">
							{i + 1}. {entry}
						</p>
					))}
				</div>
			)}
		</Panel>
	);
}
InteractiveSession.propTypes = {
	policy: PropTypes.object.isRequired,
	specs: PropTypes.array.isRequired,
	labels: PropTypes.array,
	init: PropTypes.object.isRequired,
	t: PropTypes.func.isRequired,
	onClose: PropTypes.func.isRequired,
};
