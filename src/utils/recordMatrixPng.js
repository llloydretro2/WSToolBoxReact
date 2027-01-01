/**
 * Exports the matchup matrix as a shareable PNG image via Canvas 2D API.
 * Uses self-contained light/dark palettes so dark-mode CSS variables never
 * leak invisible white-on-white text onto a light background.
 */
const MATRIX_PALETTES = {
	light: {
		bg: "#ffffff",
		text: "#18181b",
		textSecondary: "#3f3f46",
		textMuted: "#71717a",
		border: "#e4e4e7",
		emptyBg: "#f4f4f5",
		emptyFg: "#a1a1aa",
	},
	dark: {
		bg: "#121514",
		text: "#f4f4f5",
		textSecondary: "#d4d4d8",
		textMuted: "#a1a1aa",
		border: "#27272a",
		emptyBg: "#1e2220",
		emptyFg: "#52525b",
	},
};

export function exportMatrixPng(
	matchupMatrix,
	title,
	{ theme = "light", formatRow = (v) => v, formatCol = (v) => v } = {}
) {
	const { matrix, myRows, oppCols } = matchupMatrix;
	if (!myRows.length || !oppCols.length) return;

	const pal = MATRIX_PALETTES[theme] || MATRIX_PALETTES.light;
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	const cellW = 76;
	const cellH = 54;
	const rowHeaderW = 148;
	const colHeaderH = 68;
	const pad = 24;
	const titleH = 48;
	const legendH = 28;

	const logicalW = pad * 2 + rowHeaderW + oppCols.length * cellW;
	const logicalH = pad + titleH + colHeaderH + myRows.length * cellH + legendH + pad;

	const canvas = document.createElement("canvas");
	canvas.width = logicalW * dpr;
	canvas.height = logicalH * dpr;
	const ctx = canvas.getContext("2d");
	ctx.scale(dpr, dpr);

	const roundedRect = (x, y, w, h, r) => {
		ctx.beginPath();
		ctx.moveTo(x + r, y);
		ctx.lineTo(x + w - r, y);
		ctx.quadraticCurveTo(x + w, y, x + w, y + r);
		ctx.lineTo(x + w, y + h - r);
		ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
		ctx.lineTo(x + r, y + h);
		ctx.quadraticCurveTo(x, y + h, x, y + h - r);
		ctx.lineTo(x, y + r);
		ctx.quadraticCurveTo(x, y, x + r, y);
		ctx.closePath();
	};

	const truncate = (str, maxW, font) => {
		ctx.font = font;
		if (ctx.measureText(str).width <= maxW) return str;
		while (str.length > 1 && ctx.measureText(str + "…").width > maxW) str = str.slice(0, -1);
		return str + "…";
	};

	ctx.fillStyle = pal.bg;
	ctx.fillRect(0, 0, logicalW, logicalH);

	// Title
	ctx.fillStyle = pal.textSecondary;
	ctx.font = "bold 16px sans-serif";
	ctx.textBaseline = "middle";
	ctx.fillText(title, pad, pad + titleH / 2);

	const startX = pad + rowHeaderW;
	const startY = pad + titleH + colHeaderH;

	// Column headers
	const colFont = "bold 11px sans-serif";
	oppCols.forEach((col, ci) => {
		const cx = startX + ci * cellW + cellW / 2;
		ctx.save();
		ctx.translate(cx, pad + titleH + colHeaderH - 10);
		ctx.rotate(-Math.PI / 4);
		ctx.fillStyle = pal.textMuted;
		ctx.font = colFont;
		ctx.textAlign = "left";
		ctx.textBaseline = "middle";
		ctx.fillText(truncate(formatCol(col), 76, colFont), 0, 0);
		ctx.restore();
	});

	// Grid lines
	ctx.strokeStyle = pal.border;
	ctx.lineWidth = 1;
	myRows.forEach((_, ri) => {
		const y = startY + ri * cellH;
		ctx.beginPath();
		ctx.moveTo(pad, y);
		ctx.lineTo(logicalW - pad, y);
		ctx.stroke();
	});

	// Rows
	const rowLabelFont = "bold 11px sans-serif";
	myRows.forEach((row, ri) => {
		const y = startY + ri * cellH;
		const cy = y + cellH / 2;

		ctx.fillStyle = pal.text;
		ctx.font = rowLabelFont;
		ctx.textAlign = "left";
		ctx.textBaseline = "middle";
		ctx.fillText(truncate(formatRow(row), rowHeaderW - 10, rowLabelFont), pad, cy);

		oppCols.forEach((col, ci) => {
			const x = startX + ci * cellW;
			const cell = matrix[row]?.[col];

			if (!cell) {
				ctx.fillStyle = pal.emptyBg;
				roundedRect(x + 3, y + 4, cellW - 6, cellH - 8, 6);
				ctx.fill();
				ctx.fillStyle = pal.emptyFg;
				ctx.font = "13px sans-serif";
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				ctx.fillText("—", x + cellW / 2, cy);
				return;
			}

			const rate = cell.wins / cell.total;
			const hue = Math.round(rate * 120);
			ctx.fillStyle = `hsla(${hue}, 55%, 45%, 0.88)`;
			roundedRect(x + 3, y + 4, cellW - 6, cellH - 8, 6);
			ctx.fill();

			ctx.fillStyle = "#ffffff";
			ctx.font = "bold 14px sans-serif";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText(`${(rate * 100).toFixed(0)}%`, x + cellW / 2, cy - 6);

			ctx.font = "10px sans-serif";
			ctx.fillStyle = "rgba(255,255,255,0.78)";
			ctx.fillText(`${cell.wins}/${cell.total}`, x + cellW / 2, cy + 9);
		});
	});

	// Legend
	const legendY = startY + myRows.length * cellH + 10;
	const legendBarW = 100;
	const legendStartX = logicalW - pad - legendBarW;
	for (let i = 0; i < legendBarW; i++) {
		const hue = Math.round((i / legendBarW) * 120);
		ctx.fillStyle = `hsla(${hue}, 55%, 45%, 0.88)`;
		ctx.fillRect(legendStartX + i, legendY, 1, 8);
	}
	ctx.fillStyle = pal.textMuted;
	ctx.font = "10px sans-serif";
	ctx.textAlign = "right";
	ctx.textBaseline = "top";
	ctx.fillText("0%", legendStartX - 4, legendY);
	ctx.textAlign = "left";
	ctx.fillText("100%", legendStartX + legendBarW + 4, legendY);

	const link = document.createElement("a");
	link.download = "matchup-matrix.png";
	link.href = canvas.toDataURL("image/png");
	link.click();
}
