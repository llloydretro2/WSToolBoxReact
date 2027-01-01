/* eslint-disable react-refresh/only-export-components */
// @refresh reset
import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import PropTypes from "prop-types";

const STORAGE_KEY = "theme";

function readInitialTheme() {
	if (typeof document !== "undefined") {
		const attr = document.documentElement.dataset.theme;
		if (attr === "light" || attr === "dark") return attr;
	}
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		if (stored === "light" || stored === "dark") return stored;
	} catch {
		// localStorage unavailable
	}
	if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
		return "dark";
	}
	return "light";
}

const ThemeContext = createContext({
	currentTheme: "light",
	theme: "light",
	isDark: false,
	setTheme: () => {},
	toggleTheme: () => {},
});

export const ThemeProvider = ({ children }) => {
	const [theme, setThemeState] = useState(readInitialTheme);

	useEffect(() => {
		const root = document.documentElement;
		root.dataset.theme = theme;
		try {
			localStorage.setItem(STORAGE_KEY, theme);
		} catch {
			// localStorage unavailable
		}
		const meta = document.querySelector('meta[name="theme-color"]');
		if (meta) {
			const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
			if (bg) meta.setAttribute("content", bg);
		}
	}, [theme]);

	const setTheme = useCallback((next) => {
		if (next === "light" || next === "dark") setThemeState(next);
	}, []);

	const toggleTheme = useCallback(() => {
		setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
	}, []);

	const value = useMemo(
		() => ({
			currentTheme: theme,
			theme,
			isDark: theme === "dark",
			setTheme,
			toggleTheme,
		}),
		[theme, setTheme, toggleTheme]
	);

	return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

ThemeProvider.propTypes = {
	children: PropTypes.node.isRequired,
};

export function useTheme() {
	return useContext(ThemeContext);
}

export default ThemeContext;
