import React, { useState, useEffect, useRef, useCallback } from "react";
import PropTypes from "prop-types";
import { useAuth } from "../contexts/AuthContext";
import { useLocale } from "../contexts/LocaleContext";
import { useTheme } from "../contexts/ThemeContext";
import { Menu, MenuButton, MenuItems, MenuItem } from "@headlessui/react";
import {
	ChevronLeft,
	ChevronRight,
	ChevronDown,
	Menu as MenuIcon,
	X as CloseIcon,
	Sun,
	Moon,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { getSectionByPath, getSectionToolItems } from "../config/siteStructure";

// ─── Helpers ───────────────────────────────────────────────────────────────────

function getAvatarIndex(username) {
	const hash = [...username].reduce((acc, c) => acc + c.charCodeAt(0), 0);
	return (hash % 29) + 1;
}

// ─── Pill style constants ──────────────────────────────────────────────────────

const PILL_STYLE = {
	background: "var(--nav-bg)",
	backdropFilter: "blur(24px) saturate(180%)",
	WebkitBackdropFilter: "blur(24px) saturate(180%)",
	border: "1px solid var(--nav-border)",
	boxShadow: "var(--nav-shadow)",
};

const DROP_MENU_STYLE = {
	background: "var(--dropdown-bg)",
	backdropFilter: "blur(20px)",
	WebkitBackdropFilter: "blur(20px)",
	border: "1px solid var(--border)",
	boxShadow: "var(--nav-shadow)",
};

// ─── Desktop nav button ────────────────────────────────────────────────────────

function NavBtn({ label, isActive, onClick }) {
	return (
		<button
			onClick={onClick}
			data-active={isActive ? "true" : undefined}
			className={[
				"px-3.5 py-1.5 rounded-full text-[13px] border-0 cursor-pointer select-none",
				"transition-all duration-150 whitespace-nowrap",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)]",
				isActive
					? "font-semibold bg-[var(--nav-active)]"
					: "opacity-65 font-medium hover:opacity-100 hover:bg-[var(--nav-hover)]",
			].join(" ")}
			style={{
				fontFamily: "inherit",
				color: "var(--text)",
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

// ─── NavBar ────────────────────────────────────────────────────────────────────

export default function NavBar() {
	const [avatarError, setAvatarError] = useState(false);
	const [loginSnackbar, setLoginSnackbar] = useState(false);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

	const { user, logout } = useAuth();
	const isLoggedIn = !!user;
	const { t, locale, setLocale } = useLocale();
	const { isDark, toggleTheme } = useTheme();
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
			canLeft: el.scrollLeft > 2,
			canRight: el.scrollLeft < el.scrollWidth - el.clientWidth - 2,
		});
	}, []);

	useEffect(() => {
		const el = navScrollRef.current;
		if (!el) return;
		updateNavScroll();
		el.addEventListener("scroll", updateNavScroll, { passive: true });
		const ro = new ResizeObserver(updateNavScroll);
		ro.observe(el);
		return () => { el.removeEventListener("scroll", updateNavScroll); ro.disconnect(); };
	}, [updateNavScroll, sectionNav]);

	// Scroll active item into view on route change
	useEffect(() => {
		const el = navScrollRef.current;
		if (!el) return;
		const active = el.querySelector('[data-active="true"]');
		if (active) active.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
	}, [location.pathname]);

	const scrollNav = (dir) => {
		navScrollRef.current?.scrollBy({ left: dir * 160, behavior: "smooth" });
	};

	const navMaskStyle = () => {
		const { canLeft, canRight } = navScroll;
		if (!canLeft && !canRight) return undefined;
		if (canLeft && canRight)
			return "linear-gradient(to right, transparent, white 22px, white calc(100% - 22px), transparent)";
		if (canLeft) return "linear-gradient(to right, transparent, white 22px)";
		if (canRight) return "linear-gradient(to right, white calc(100% - 22px), transparent)";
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
								"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)]",
								groupActive
									? "font-semibold bg-[var(--nav-active)]"
									: "opacity-65 font-medium hover:opacity-100 hover:bg-[var(--nav-hover)]",
							].join(" ")}
							style={{
								fontFamily: "inherit",
								color: "var(--text)",
							}}>
							{t(item.labelKey)}
							<ChevronDown size={14} className="opacity-55 ml-px" />
						</MenuButton>
						<MenuItems
							anchor={{ to: "bottom start", gap: 6 }}
							className="z-[var(--z-dropdown)] min-w-[152px] rounded-[14px] p-[5px] focus:outline-none"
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
														? "font-semibold opacity-100 bg-[var(--nav-active)]"
														: "font-normal opacity-75 data-[focus]:opacity-100 data-[focus]:bg-[var(--nav-hover)]",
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

	const themeLabel = isDark ? t("navbar.themeToLight") : t("navbar.themeToDark");

	// ── Render ───────────────────────────────────────────────────────────────────

	return (
		<>
			{/* Backdrop — closes mobile menu on outside tap */}
			{mobileMenuOpen && (
				<div
					className="fixed inset-0 z-[calc(var(--z-nav)-1)] md:hidden"
					onClick={() => setMobileMenuOpen(false)}
				/>
			)}

			<header className="fixed top-0 left-0 right-0 z-[var(--z-nav)] pointer-events-none px-3 md:px-8 pt-3 md:pt-4">
				{/* Outer wrapper is relative so the dropdown can anchor to it */}
				<div className="relative max-w-5xl mx-auto">

					{/* ── Primary pill ─────────────────────────────────────────── */}
					<div
						className="pointer-events-auto rounded-2xl md:rounded-full transition-[background,border-color,box-shadow] duration-200"
						style={PILL_STYLE}>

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
													className="md:hidden mt-0.5 max-w-[9rem] truncate overflow-hidden text-[10px] font-semibold leading-none"
													style={{ color: "var(--accent)" }}>
													{chipLabel}
												</motion.span>
											)}
										</AnimatePresence>
									</span>
								</button>

								{chipLabel && (
									<span
										className="flex-shrink-0 hidden sm:inline-flex items-center text-[10px] font-semibold px-2.5 py-0.5 rounded-full leading-none border"
										style={{
											backgroundColor: "var(--accent-soft)",
											borderColor: "var(--nav-border)",
											color: "var(--accent)",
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
									aria-label="Scroll navigation left"
									className={`absolute left-0 z-10 h-full w-5 flex items-center justify-center
									            transition-opacity duration-150 shrink-0
									            ${navScroll.canLeft ? "opacity-50 hover:opacity-90" : "opacity-0 pointer-events-none"}`}
									style={{ color: "var(--text)" }}>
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
									aria-label="Scroll navigation right"
									className={`absolute right-0 z-10 h-full w-5 flex items-center justify-center
									            transition-opacity duration-150 shrink-0
									            ${navScroll.canRight ? "opacity-50 hover:opacity-90" : "opacity-0 pointer-events-none"}`}
									style={{ color: "var(--text)" }}>
									<ChevronRight size={13} />
								</button>
							</div>

							{/* RIGHT: theme toggle + language + mobile menu toggle + auth */}
							<div className="flex items-center justify-end gap-1 md:gap-1.5">
								{/* Light/Dark theme toggle */}
								<button
									type="button"
									onClick={toggleTheme}
									aria-label={themeLabel}
									title={themeLabel}
									className="border-0 bg-transparent cursor-pointer w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--nav-hover)] select-none">
									{isDark ? <Sun size={16} /> : <Moon size={16} />}
								</button>

								{/* Language toggle */}
								<button
									type="button"
									onClick={() => setLocale(locale === "zh" ? "en" : "zh")}
									className="border-0 bg-transparent cursor-pointer px-2 py-1 rounded-lg text-[12px] font-medium transition-all duration-150 text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--nav-hover)] select-none"
									style={{ fontFamily: "inherit" }}>
									{locale === "zh" ? "English" : "中文"}
								</button>

								{/* Mobile menu toggle — only in game sections */}
								{section !== "hub" && (
									<button
										type="button"
										onClick={() => setMobileMenuOpen((o) => !o)}
										aria-label="Toggle section menu"
										className={[
											"md:hidden border-0 cursor-pointer p-1.5 rounded-lg",
											"transition-all duration-150 select-none text-[var(--text)]",
											mobileMenuOpen
												? "bg-[var(--nav-active)] opacity-100"
												: "opacity-65 hover:opacity-100 hover:bg-[var(--nav-hover)]",
										].join(" ")}
										style={{ fontFamily: "inherit" }}>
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
											className="flex items-center gap-2 border-0 bg-transparent cursor-pointer p-0 hover:opacity-80 transition-opacity duration-150 focus-visible:outline-none">
											<span className="relative inline-flex shrink-0">
												<span className="w-[30px] h-[30px] rounded-full overflow-hidden flex items-center justify-center font-bold text-xs border-[1.5px] border-[var(--border-strong)] bg-[var(--accent-soft)] text-[var(--text)]">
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
												<span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-[var(--success)] ring-[1.5px] ring-[var(--surface-solid)]" />
											</span>
											<span
												className="hidden md:block text-[13px] font-medium leading-none"
												style={{ color: "var(--text)" }}>
												{displayName}
											</span>
										</MenuButton>

										<MenuItems
											anchor={{ to: "bottom end", gap: 8 }}
											className="z-[var(--z-dropdown)] min-w-[132px] rounded-[14px] p-[5px] focus:outline-none"
											style={DROP_MENU_STYLE}>
											<MenuItem>
												<button
													type="button"
													onClick={logout}
													className="w-full text-left px-3 py-1.5 rounded-lg text-[0.8rem] border-0 cursor-pointer text-[var(--danger-strong)] transition-all duration-150 data-[focus]:bg-[var(--danger-tint)]"
													style={{ fontFamily: "inherit" }}>
													{t("navbar.logout")}
												</button>
											</MenuItem>
										</MenuItems>
									</Menu>
								) : (
									<button
										type="button"
										onClick={() => navigate("/login")}
										className="border-0 cursor-pointer px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-all duration-150 bg-[var(--accent-soft)] hover:bg-[var(--nav-active)] text-[var(--text)]"
										style={{ fontFamily: "inherit" }}>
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
								style={PILL_STYLE}>
								{mobileItems.map((item, idx) => {
									const active = isActive(item.path);
									return (
										<button
											key={item.path}
											onClick={() => navigate(item.path)}
											className={[
												"w-full flex items-center px-4 py-3 text-left border-0 cursor-pointer transition-all duration-150 select-none text-[0.875rem]",
												active
													? "font-semibold bg-[var(--nav-active)]"
													: "font-normal bg-transparent hover:bg-[var(--nav-hover)]",
											].join(" ")}
											style={{
												fontFamily: "inherit",
												color: "var(--text)",
												borderTop: idx > 0 ? "1px solid var(--border)" : "none",
											}}>
											{active ? (
												<span
													className="w-1 h-4 rounded-full mr-3 flex-shrink-0"
													style={{ backgroundColor: "var(--accent)" }}
												/>
											) : (
												<span className="w-1 mr-3 flex-shrink-0" />
											)}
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
						className="fixed top-5 left-1/2 -translate-x-1/2 z-[var(--z-toast)] px-4 py-2.5 rounded-xl shadow-lg text-sm font-semibold bg-[var(--text)] text-[var(--bg)] flex items-center gap-2.5">
						<span>{t("navbar.loginPrompt")}</span>
						<button
							type="button"
							onClick={() => setLoginSnackbar(false)}
							aria-label="Close"
							className="opacity-70 hover:opacity-100 transition-opacity text-[var(--bg)]">
							<CloseIcon size={14} />
						</button>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
}
