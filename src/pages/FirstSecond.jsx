import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw, Volume2, VolumeX, Sparkles } from "lucide-react";
import { useLocale } from "../contexts/LocaleContext";
import { PageShell, Panel, Button } from "../components/ui";
import { toolSoundFx } from "../utils/toolSoundFx.js";
import firstCard from "../assets/ims_s.webp";
import secondCard from "../assets/ims_k.webp";
import cardback from "../assets/ws_cardback.webp";

const PARTICLE_COUNT = 12;
const PARTICLES = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
	const angle = (i / PARTICLE_COUNT) * Math.PI * 2;
	return {
		id: i,
		dx: Math.cos(angle) * (92 + (i % 2) * 32),
		dy: Math.sin(angle) * (108 + (i % 3) * 24),
		size: i % 2 === 0 ? 7 : 5,
		delay: (i % 4) * 0.02,
	};
});

export default function FirstSecondV2() {
	const { t } = useLocale();
	const [phase, setPhase] = useState("idle"); // idle | spinning | revealed
	const [result, setResult] = useState(null); // null | "first" | "second"
	const [spinDeg, setSpinDeg] = useState(0);
	const [burstId, setBurstId] = useState(0);
	const [tilt, setTilt] = useState({ x: 0, y: 0 });
	const [history, setHistory] = useState([]);
	const [muted, setMuted] = useState(() => toolSoundFx.isMuted());
	const timerRef = useRef(null);

	useEffect(() => {
		const unsub = toolSoundFx.subscribe(setMuted);
		return () => {
			unsub();
			if (timerRef.current) clearTimeout(timerRef.current);
		};
	}, []);

	const toggleMute = () => toolSoundFx.setMuted(!muted);

	const decide = () => {
		if (phase === "spinning") return;
		const pick = Math.random() < 0.5 ? "first" : "second";
		setTilt({ x: 0, y: 0 });
		setPhase("spinning");
		setResult(pick);
		toolSoundFx.playCardWhoosh();

		// Ensure rotation always lands on 180° mod 360° (face side)
		setSpinDeg((prev) => {
			const mod = prev % 360;
			return prev + (mod === 0 ? 900 : 1080);
		});

		if (timerRef.current) clearTimeout(timerRef.current);
		timerRef.current = setTimeout(() => {
			setPhase("revealed");
			setBurstId((n) => n + 1);
			setHistory((prev) => [...prev.slice(-11), pick]);
			toolSoundFx.playCardReveal(pick === "first");
		}, 760);
	};

	const resetAll = () => {
		if (timerRef.current) clearTimeout(timerRef.current);
		setPhase("idle");
		setResult(null);
		setSpinDeg(0);
		setTilt({ x: 0, y: 0 });
		setHistory([]);
	};

	const handlePointerMove = (e) => {
		if (phase === "spinning") return;
		const rect = e.currentTarget.getBoundingClientRect();
		const px = (e.clientX - rect.left) / rect.width - 0.5;
		const py = (e.clientY - rect.top) / rect.height - 0.5;
		setTilt({ x: -py * 14, y: px * 16 });
	};

	const handlePointerLeave = () => setTilt({ x: 0, y: 0 });

	const isFirst = result === "first";
	const resultImg = isFirst ? firstCard : secondCard;
	const firstCount = history.filter((h) => h === "first").length;
	const secondCount = history.length - firstCount;
	const accentColor = isFirst ? "#ef4444" : "#3b82f6";

	return (
		<PageShell size="sm" className="flex flex-col items-center gap-6">
			{/* Header */}
			<div className="w-full flex items-start justify-between gap-3">
				<div>
					<h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text)] leading-none mb-2">
						{t("pages.firstSecond.title")}
					</h1>
					<p className="text-sm text-[var(--text-secondary)]">
						{t("pages.firstSecond.subtitle")}
					</p>
				</div>
				<button
					type="button"
					onClick={toggleMute}
					title={muted ? t("tools.soundOn") : t("tools.soundOff")}
					aria-label={muted ? t("tools.soundOn") : t("tools.soundOff")}
					className="shrink-0 p-2 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent)] transition-colors">
					{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
				</button>
			</div>

			{/* Card Stage */}
			<div className="relative py-4 flex items-center justify-center w-full">
				{/* Idle ambient glow */}
				<motion.div
					aria-hidden="true"
					animate={
						phase === "revealed"
							? { scale: [0.95, 1.12, 1.04], opacity: 0.35 }
							: { scale: [0.94, 1.04, 0.94], opacity: [0.16, 0.28, 0.16] }
					}
					transition={
						phase === "revealed"
							? { duration: 0.5 }
							: { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
					}
					className="absolute w-56 h-72 rounded-full blur-3xl pointer-events-none"
					style={{
						background: phase === "revealed" ? accentColor : "var(--accent)",
					}}
				/>

				{/* Shockwave ring & radial particles on reveal */}
				<AnimatePresence>
					{phase === "revealed" && burstId > 0 && (
						<div key={burstId} className="absolute inset-0 flex items-center justify-center pointer-events-none">
							<motion.div
								initial={{ scale: 0.55, opacity: 0.85 }}
								animate={{ scale: 1.9, opacity: 0 }}
								transition={{ duration: 0.65, ease: "easeOut" }}
								className="absolute w-44 h-44 rounded-full border-[3px]"
								style={{ borderColor: accentColor }}
							/>
							{PARTICLES.map((p) => (
								<motion.span
									key={p.id}
									initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
									animate={{ x: p.dx, y: p.dy, scale: 0, opacity: 0 }}
									transition={{ duration: 0.65, delay: p.delay, ease: "easeOut" }}
									className="absolute rounded-full"
									style={{
										width: p.size,
										height: p.size,
										backgroundColor: p.id % 3 === 0 ? "#fde047" : accentColor,
										boxShadow: `0 0 8px ${accentColor}`,
									}}
								/>
							))}
						</div>
					)}
				</AnimatePresence>

				{/* 3D Flip Card */}
				<div
					className="relative w-52 cursor-pointer select-none z-10"
					style={{ perspective: "1000px" }}
					onClick={decide}
					onPointerMove={handlePointerMove}
					onPointerLeave={handlePointerLeave}>
					<motion.div
						animate={{
							rotateY: spinDeg + (phase === "spinning" ? 0 : tilt.y),
							rotateX: phase === "spinning" ? 0 : tilt.x,
							y: phase === "spinning" ? [0, -34, 6, 0] : 0,
							scale: phase === "spinning" ? [1, 1.09, 0.96, 1] : 1,
						}}
						transition={
							phase === "spinning"
								? {
									rotateY: { duration: 0.76, ease: [0.22, 1, 0.36, 1] },
									y: { duration: 0.76, times: [0, 0.38, 0.84, 1], ease: "easeInOut" },
									scale: { duration: 0.76, times: [0, 0.35, 0.85, 1], ease: "easeInOut" },
								}
								: { type: "spring", stiffness: 260, damping: 20 }
						}
						whileHover={phase === "spinning" ? undefined : { scale: 1.03 }}
						whileTap={phase === "spinning" ? undefined : { scale: 0.97 }}
						style={{
							transformStyle: "preserve-3d",
							position: "relative",
							aspectRatio: "5 / 7",
						}}>
						{/* Back face */}
						<div
							style={{ backfaceVisibility: "hidden" }}
							className="absolute inset-0 rounded-2xl overflow-hidden shadow-2xl border border-[var(--border)]">
							<img src={cardback} alt="card back" className="w-full h-full object-cover" />
						</div>

						{/* Front face */}
						<div
							style={{
								backfaceVisibility: "hidden",
								transform: "rotateY(180deg)",
								borderColor: result ? accentColor : "var(--border)",
							}}
							className="absolute inset-0 rounded-2xl overflow-hidden shadow-2xl border-2 bg-[var(--surface-solid)]">
							{result && (
								<img src={resultImg} alt={result} className="w-full h-full object-cover" />
							)}
						</div>
					</motion.div>
				</div>
			</div>

			{/* Result label */}
			<div className="h-12 flex items-center justify-center">
				<AnimatePresence mode="wait">
					{phase === "revealed" && result ? (
						<motion.div
							key={`${burstId}-${result}`}
							initial={{ scale: 0.55, y: 10, opacity: 0 }}
							animate={{ scale: 1, y: 0, opacity: 1 }}
							exit={{ scale: 0.85, opacity: 0 }}
							transition={{ type: "spring", stiffness: 420, damping: 22 }}
							className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full border shadow-sm"
							style={{
								borderColor: accentColor,
								backgroundColor: isFirst ? "rgba(239,68,68,0.12)" : "rgba(59,130,246,0.12)",
								color: isFirst ? "var(--danger-strong)" : "#3b82f6",
							}}>
							<Sparkles size={18} />
							<span className="text-2xl sm:text-3xl font-black tracking-widest">
								{t(`pages.firstSecond.${result}`)}
							</span>
						</motion.div>
					) : (
						<motion.p
							key="hint"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							className="text-xs font-bold text-[var(--text-muted)]">
							{phase === "spinning" ? t("pages.firstSecond.flipping") : t("pages.firstSecond.tapHint")}
						</motion.p>
					)}
				</AnimatePresence>
			</div>

			{/* Action button */}
			<Button
				variant="primary"
				size="lg"
				disabled={phase === "spinning"}
				onClick={decide}
				className="w-full">
				{phase === "revealed" ? (
					<>
						<RotateCcw size={15} />
						{t("pages.firstSecond.again")}
					</>
				) : (
					t("pages.firstSecond.button")
				)}
			</Button>

			{/* Session History Strip */}
			<AnimatePresence>
				{history.length > 0 && (
					<motion.div
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: 6 }}
						className="w-full">
						<Panel padding="sm" className="flex flex-col gap-2.5">
							<div className="flex items-center justify-between gap-2 text-xs">
								<span className="font-bold text-[var(--text-secondary)]">
									{t("pages.firstSecond.sessionStats", { first: firstCount, second: secondCount })}
								</span>
								<button
									type="button"
									onClick={resetAll}
									className="text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--danger-strong)] transition-colors">
									{t("pages.firstSecond.clearHistory")}
								</button>
							</div>
							<div className="flex flex-wrap gap-1.5">
								{history.map((item, idx) => (
									<motion.span
										key={`${idx}-${item}`}
										initial={{ scale: 0, opacity: 0 }}
										animate={{ scale: 1, opacity: 1 }}
										transition={{ type: "spring", stiffness: 420, damping: 22 }}
										className={`w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-black text-white ${
											item === "first" ? "bg-[#ef4444]" : "bg-[#3b82f6]"
										}`}>
										{t(`pages.firstSecond.${item}`).slice(0, 1)}
									</motion.span>
								))}
							</div>
						</Panel>
					</motion.div>
				)}
			</AnimatePresence>
		</PageShell>
	);
}
