import React, { useState, useEffect, useRef, useCallback } from "react";
import PropTypes from "prop-types";
import { useAuth } from "../contexts/AuthContext";
import { useLocale } from "../contexts/LocaleContext";
import { Menu, MenuButton, MenuItems, MenuItem } from "@headlessui/react";
import { ChevronLeft, ChevronRight, ChevronDown, Menu as MenuIcon, X as CloseIcon } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { getSectionByPath, getSectionToolItems } from "../config/siteStructure";

// ─── Helpers ───────────────────────────────────────────────────────────────────

function getAvatarIndex(username) {
	const hash = [...username].reduce((acc, c) => acc + c.charCodeAt(0), 0);
	return (hash % 29) + 1;
}

// ─── Pill style constants ──────────────────────────────────────────────────────

const PILL_BG = "rgba(255, 255, 255, 0.86)";
const PILL_BORDER = "1px solid rgba(166, 206, 182, 0.45)";
const PILL_SHADOW = "0 4px 32px rgba(80,140,106,0.12), 0 1px 6px rgba(0,0,0,0.06)";
const PILL_BLUR = "blur(24px) saturate(180%)";

// ─── Desktop nav button ────────────────────────────────────────────────────────

function NavBtn({ label, isActive, onClick }) {
	return (
		<button
			onClick={onClick}
			data-active={isActive ? "true" : undefined}
			className={[
				"px-3.5 py-1.5 rounded-full text-[13px] border-0 cursor-pointer select-none",
				"transition-all duration-150 whitespace-nowrap",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/10",
				isActive ? "font-semibold" : "opacity-60 font-medium hover:opacity-100",
			].join(" ")}
			style={{
				fontFamily: "inherit",
				color: "var(--text)",
				backgroundColor: isActive ? "rgba(166,206,182,0.35)" : "transparent",
			}}>
			{label}
		</button>
	);
}

NavBtn.propTypes = {
	label: PropTypes.string.isRequired,
	isActive: PropTypes.bool,
	onClick: PropTypes.func.isRequired,
};

// ─── Dropdown menu paper styles ────────────────────────────────────────────────

const DROP_MENU_STYLE = {
	background: "rgba(240, 250, 244, 0.97)",
	backdropFilter: "blur(20px)",
	WebkitBackdropFilter: "blur(20px)",
	border: "1px solid rgba(166,206,182,0.4)",
	boxShadow: "0 8px 32px rgba(80,140,106,0.14), 0 2px 8px rgba(0,0,0,0.06)",
};

// ─── NavBar ────────────────────────────────────────────────────────────────────

export default function NavBar() {
	const [avatarError, setAvatarError] = useState(false);
	const [loginSnackbar, setLoginSnackbar] = useState(false);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

	const { user, logout } = useAuth();
	const isLoggedIn = !!user;
	const { t, locale, setLocale } = useLocale();
	const navigate = useNavigate();
	const location = useLocation();

	const currentSection = getSectionByPath(location.pathname);
	const section = currentSection?.key ?? "hub";
	const sectionNav = React.useMemo(() => currentSection?.nav ?? [], [currentSection]);

	// Close mobile menu on navigation
	useEffect(() => { setMobileMenuOpen(false); }, [location.pathname]);

	const isActive = (path) => {
		if (!path) return false;
		return location.pathname === path;
	};

	const chipLabel = currentSection
		? currentSection.label ?? t(currentSection.labelKey)
		: null;
	const showMobileSection = section !== "hub" && !!chipLabel;

	const displayName = user?.username ?? "";
	const avatarInitial = displayName ? displayName.charAt(0).toUpperCase() : "?";
	const avatarSrc =
		!avatarError && displayName
			? displayName === "Amon"
				? "/assets/283/6.png"
				: `/assets/283/${getAvatarIndex(displayName)}.png`
			: undefined;

	useEffect(() => { setAvatarError(false); }, [displayName]);

	useEffect(() => {
		if (location.state?.fromDeck) {
			setLoginSnackbar(true);
			window.history.replaceState({}, document.title);
		}
	}, [location]);

	useEffect(() => {
		if (!loginSnackbar) return;
		const timer = setTimeout(() => setLoginSnackbar(false), 3000);
		return () => clearTimeout(timer);
	}, [loginSnackbar]);

	// ── Desktop nav scroll (horizontal overflow with fade + arrows) ─────────────

	const navScrollRef = useRef(null);
	const [navScroll, setNavScroll] = useState({ canLeft: false, canRight: false });

	const updateNavScroll = useCallback(() => {
		const el = navScrollRef.current;
		if (!el) return;
		setNavScroll({
			canLeft:  el.scrollLeft > 2,
			canRight: el.scrollLeft < el.scrollWidth - el.clientWidth - 2,
		});
	}, []);

	useEffect(() => {
		const el = navScrollRef.current;
		if (!el) return;
		updateNavScroll();
		el.addEventListener('scroll', updateNavScroll, { passive: true });
		const ro = new ResizeObserver(updateNavScroll);
		ro.observe(el);
		return () => { el.removeEventListener('scroll', updateNavScroll); ro.disconnect(); };
	}, [updateNavScroll, sectionNav]);

	// Scroll active item into view on route change
	useEffect(() => {
		const el = navScrollRef.current;
		if (!el) return;
		const active = el.querySelector('[data-active="true"]');
		if (active) active.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
	}, [location.pathname]);

	const scrollNav = (dir) => {
		navScrollRef.current?.scrollBy({ left: dir * 160, behavior: 'smooth' });
	};

	const navMaskStyle = () => {
		const { canLeft, canRight } = navScroll;
		if (!canLeft && !canRight) return undefined;
		if (canLeft && canRight)
			return 'linear-gradient(to right, transparent, white 22px, white calc(100% - 22px), transparent)';
		if (canLeft)  return 'linear-gradient(to right, transparent, white 22px)';
		if (canRight) return 'linear-gradient(to right, white calc(100% - 22px), transparent)';
	};

	// ── Mobile nav items (flat) ──────────────────────────────────────────────────

	const mobileItems = getSectionToolItems(currentSection, isLoggedIn);

	// ── Desktop nav ──────────────────────────────────────────────────────────────

	const renderDesktopNav = () =>
		sectionNav.map((item) => {
			if (item.authRequired && !isLoggedIn) return null;

			if (item.type === "group") {
				const groupActive = item.items.some((i) => isActive(i.path));
				return (
					<Menu as="div" key={item.labelKey} className="relative inline-flex">
						<MenuButton
							className={[
								"flex items-center gap-0.5 px-3.5 py-1.5 rounded-full text-[13px]",
								"border-0 cursor-pointer select-none",
								"transition-all duration-150 whitespace-nowrap",
								"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/10",
								groupActive ? "font-semibold" : "opacity-60 font-medium hover:opacity-100",
							].join(" ")}
							style={{
								fontFamily: "inherit",
								color: "var(--text)",
								backgroundColor: groupActive ? "rgba(166,206,182,0.35)" : "transparent",
							}}>
							{t(item.labelKey)}
							<ChevronDown size={14} className="opacity-55 ml-px" />
						</MenuButton>
						<MenuItems
							anchor={{ to: "bottom start", gap: 6 }}
							className="z-[9999] min-w-[152px] rounded-[14px] p-[5px] focus:outline-none"
							style={DROP_MENU_STYLE}>
							{item.items
								.filter((i) => !i.authRequired || isLoggedIn)
								.map((i) => {
									const active = isActive(i.path);
									return (
										<MenuItem key={i.path}>
											<button
												type="button"
												onClick={() => navigate(i.path)}
												className={[
													"w-full text-left px-3 py-1.5 rounded-lg text-[0.8rem] border-0 cursor-pointer",
													"transition-all duration-150",
													active
														? "font-semibold opacity-100 bg-[rgba(166,206,182,0.3)]"
														: "font-normal opacity-65 data-[focus]:opacity-100 data-[focus]:bg-[rgba(166,206,182,0.2)]",
												].join(" ")}
												style={{ color: "var(--text)", fontFamily: "inherit" }}>
												{t(i.labelKey)}
											</button>
										</MenuItem>
									);
								})}
						</MenuItems>
					</Menu>
				);
			}

			return (
				<NavBtn
					key={item.path}
					label={t(item.labelKey)}
					isActive={isActive(item.path)}
					onClick={() => navigate(item.path)}
				/>
			);
		});

	// ── Render ───────────────────────────────────────────────────────────────────

	return (
		<>
			{/* Backdrop — closes mobile menu on outside tap */}
			{mobileMenuOpen && (
				<div
					className="fixed inset-0 z-40 md:hidden"
					onClick={() => setMobileMenuOpen(false)}
				/>
			)}

			<header className="fixed top-0 left-0 right-0 z-50 pointer-events-none px-3 md:px-8 pt-3 md:pt-4">
				{/* Outer wrapper is relative so the dropdown can anchor to it */}
				<div className="relative max-w-5xl mx-auto">

					{/* ── Primary pill ─────────────────────────────────────────── */}
					<div
						className="pointer-events-auto rounded-2xl md:rounded-full"
						style={{
							background: PILL_BG,
							backdropFilter: PILL_BLUR,
							WebkitBackdropFilter: PILL_BLUR,
							border: PILL_BORDER,
							boxShadow: PILL_SHADOW,
						}}>

						<div className="grid grid-cols-[auto_1fr_auto] items-center h-12 px-3 md:px-5 gap-3">

							{/* LEFT: brand + section chip */}
							<div className="flex items-center gap-2 min-w-0">
								<button
									onClick={() => navigate("/")}
									className="border-0 bg-transparent cursor-pointer p-0 flex-shrink-0 flex items-center gap-1.5 min-w-0"
									style={{ fontFamily: "inherit" }}>
									<AnimatePresence initial={false}>
										{showMobileSection && (
											<motion.span
												key="mobile-back-arrow"
												initial={{ opacity: 0, x: -5, width: 0 }}
												animate={{ opacity: 1, x: 0, width: "auto" }}
												exit={{ opacity: 0, x: -5, width: 0 }}
												transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
												className="md:hidden flex shrink-0 overflow-hidden">
												<ChevronLeft size={14} className="text-[var(--text)] opacity-70" />
											</motion.span>
										)}
									</AnimatePresence>
									<span className="flex min-w-0 flex-col items-start">
										<span
											className="font-bold text-[15px] md:text-base tracking-tight leading-none hover:opacity-60 transition-opacity duration-150"
											style={{ color: "var(--text)" }}>
											{t("title")}
										</span>
										<AnimatePresence initial={false} mode="wait">
											{showMobileSection && (
												<motion.span
													key={chipLabel}
													initial={{ opacity: 0, y: -3, height: 0 }}
													animate={{ opacity: 1, y: 0, height: "auto" }}
													exit={{ opacity: 0, y: -3, height: 0 }}
													transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
													className="md:hidden mt-0.5 max-w-[9rem] truncate overflow-hidden text-[10px] font-medium leading-none"
													style={{ color: "var(--text-muted)" }}>
													{chipLabel}
												</motion.span>
											)}
										</AnimatePresence>
									</span>
								</button>

								{chipLabel && (
									<span
										className="flex-shrink-0 hidden sm:inline-flex items-center text-[10px] font-semibold px-2.5 py-0.5 rounded-full leading-none"
										style={{
											backgroundColor: "rgba(166,206,182,0.3)",
											color: "var(--text-secondary)",
											letterSpacing: "0.04em",
										}}>
										{chipLabel}
									</span>
								)}
							</div>

							{/* CENTER: desktop nav — horizontal scroll with fade + arrows */}
							<div className="hidden md:flex items-center relative min-w-0">
								{/* Left scroll arrow */}
								<button
									type="button"
									onClick={() => scrollNav(-1)}
									className={`absolute left-0 z-10 h-full w-5 flex items-center justify-center
									            transition-opacity duration-150 shrink-0
									            ${navScroll.canLeft ? 'opacity-50 hover:opacity-90' : 'opacity-0 pointer-events-none'}`}
									style={{ color: 'var(--text)' }}>
									<ChevronLeft size={13} />
								</button>

								{/* Scrollable nav */}
								<nav
									ref={navScrollRef}
									style={{
										WebkitMaskImage: navMaskStyle(),
										maskImage: navMaskStyle(),
									}}
									className="flex items-center gap-0.5 overflow-x-auto scroll-smooth
									           [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-5">
									{renderDesktopNav()}
								</nav>

								{/* Right scroll arrow */}
								<button
									type="button"
									onClick={() => scrollNav(1)}
									className={`absolute right-0 z-10 h-full w-5 flex items-center justify-center
									            transition-opacity duration-150 shrink-0
									            ${navScroll.canRight ? 'opacity-50 hover:opacity-90' : 'opacity-0 pointer-events-none'}`}
									style={{ color: 'var(--text)' }}>
									<ChevronRight size={13} />
								</button>
							</div>

							{/* RIGHT: language + mobile menu toggle + auth */}
							<div className="flex items-center justify-end gap-1.5 md:gap-2">
								{/* Language toggle */}
								<button
									onClick={() => setLocale(locale === "zh" ? "en" : "zh")}
									className="border-0 bg-transparent cursor-pointer px-2 py-1 rounded-lg text-[12px] font-medium transition-all duration-150 opacity-50 hover:opacity-90 select-none"
									style={{ fontFamily: "inherit", color: "var(--text)" }}>
									{locale === "zh" ? "English" : "中文"}
								</button>

								{/* Mobile menu toggle — only in game sections */}
								{section !== "hub" && (
									<button
										onClick={() => setMobileMenuOpen((o) => !o)}
										className={[
											"md:hidden border-0 cursor-pointer p-1.5 rounded-lg",
											"transition-all duration-150 select-none",
											mobileMenuOpen
												? "opacity-100"
												: "opacity-55 hover:opacity-90",
										].join(" ")}
										style={{
											fontFamily: "inherit",
											color: "var(--text)",
											backgroundColor: mobileMenuOpen
												? "rgba(166,206,182,0.35)"
												: "transparent",
										}}>
										{mobileMenuOpen
											? <CloseIcon size={18} className="block" />
											: <MenuIcon size={18} className="block" />}
									</button>
								)}

								{/* Auth */}
								{isLoggedIn ? (
									<Menu as="div" className="relative inline-flex">
										<MenuButton
											title={t("navbar.avatarTooltip") || ""}
											className="flex items-center gap-2 border-0 bg-transparent cursor-pointer p-0 hover:opacity-75 transition-opacity duration-150 focus-visible:outline-none">
											<span className="relative inline-flex shrink-0">
												<span className="w-[30px] h-[30px] rounded-full overflow-hidden flex items-center justify-center font-bold text-xs border-[1.5px] border-[rgba(166,206,182,0.5)] bg-[rgba(166,206,182,0.4)] text-[var(--text)]">
													{avatarSrc ? (
														<img
															src={avatarSrc}
															alt={displayName}
															onError={() => setAvatarError(true)}
															className="w-full h-full object-cover"
														/>
													) : (
														avatarInitial
													)}
												</span>
												<span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-[var(--success)] ring-[1.5px] ring-white/90" />
											</span>
											<span
												className="hidden md:block text-[13px] font-medium leading-none"
												style={{ color: "var(--text)" }}>
												{displayName}
											</span>
										</MenuButton>

										<MenuItems
											anchor={{ to: "bottom end", gap: 8 }}
											className="z-[9999] min-w-[132px] rounded-[14px] p-[5px] focus:outline-none"
											style={DROP_MENU_STYLE}>
											<MenuItem>
												<button
													type="button"
													onClick={logout}
													className="w-full text-left px-3 py-1.5 rounded-lg text-[0.8rem] border-0 cursor-pointer text-[var(--error)] transition-all duration-150 data-[focus]:bg-[rgba(244,67,54,0.07)]"
													style={{ fontFamily: "inherit" }}>
													{t("navbar.logout")}
												</button>
											</MenuItem>
										</MenuItems>
									</Menu>
								) : (
									<button
										onClick={() => navigate("/login")}
										className="border-0 cursor-pointer px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-all duration-150"
										style={{
											fontFamily: "inherit",
											color: "var(--text)",
											backgroundColor: "rgba(166,206,182,0.25)",
										}}
										onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(166,206,182,0.42)"; }}
										onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "rgba(166,206,182,0.25)"; }}>
										{t("navbar.login")}
									</button>
								)}
							</div>
						</div>
					</div>

					{/* ── Mobile dropdown — anchored below the pill ─────────────── */}
					<AnimatePresence>
					{mobileMenuOpen && section !== "hub" && (
						<motion.nav
							initial={{ height: 0, opacity: 0 }}
							animate={{ height: "auto", opacity: 1 }}
							exit={{ height: 0, opacity: 0 }}
							transition={{
								height: { duration: 0.22, ease: [0.4, 0, 0.2, 1] },
								opacity: { duration: 0.15 },
							}}
							className="pointer-events-auto absolute inset-x-0 top-[calc(100%+6px)] rounded-2xl md:hidden overflow-hidden"
							style={{
								background: PILL_BG,
								backdropFilter: PILL_BLUR,
								WebkitBackdropFilter: PILL_BLUR,
								border: PILL_BORDER,
								boxShadow: PILL_SHADOW,
							}}>
							{mobileItems.map((item, idx) => {
								const active = isActive(item.path);
								return (
									<button
										key={item.path}
										onClick={() => navigate(item.path)}
										className="w-full flex items-center px-4 py-3 text-left border-0 cursor-pointer transition-all duration-150 select-none"
										style={{
											fontFamily: "inherit",
											color: "var(--text)",
											fontSize: "0.875rem",
											fontWeight: active ? 600 : 400,
											backgroundColor: active
												? "rgba(166,206,182,0.28)"
												: "transparent",
											borderTop: idx > 0
												? "1px solid rgba(166,206,182,0.2)"
												: "none",
										}}
										onMouseEnter={(e) => {
											if (!active) e.currentTarget.style.backgroundColor = "rgba(166,206,182,0.12)";
										}}
										onMouseLeave={(e) => {
											e.currentTarget.style.backgroundColor = active
												? "rgba(166,206,182,0.28)"
												: "transparent";
										}}>
										{active && (
											<span
												className="w-1 h-4 rounded-full mr-3 flex-shrink-0"
												style={{ backgroundColor: "var(--primary-dark)" }}
											/>
										)}
										{!active && <span className="w-1 mr-3 flex-shrink-0" />}
										{t(item.labelKey)}
									</button>
								);
							})}
						</motion.nav>
					)}
					</AnimatePresence>
				</div>
			</header>

			{/* Spacer */}
			<div className="h-[64px] md:h-[72px]" />

			<AnimatePresence>
				{loginSnackbar && (
					<motion.div
						role="status"
						initial={{ opacity: 0, y: -12 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -12 }}
						transition={{ duration: 0.18 }}
						className="fixed top-5 left-1/2 -translate-x-1/2 z-[10000] px-4 py-2.5 rounded-xl shadow-lg text-sm font-semibold bg-[var(--text)] text-white flex items-center gap-2.5">
						<span>{t("navbar.loginPrompt")}</span>
						<button
							type="button"
							onClick={() => setLoginSnackbar(false)}
							aria-label="Close"
							className="text-white/70 hover:text-white transition-colors">
							<CloseIcon size={14} />
						</button>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
}
