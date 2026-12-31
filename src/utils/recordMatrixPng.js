/**
 * Exports the matchup matrix as a shareable PNG image via Canvas 2D API.
 */
export function exportMatrixPng(matchupMatrix, title) {
	const { matrix, myRows, oppCols } = matchupMatrix;
	if (!myRows.length || !oppCols.length) return;

	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	const cellW = 76;
	const cellH = 54;
	const rowHeaderW = 112;
	const colHeaderH = 64;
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

	const cs = getComputedStyle(document.documentElement);
	const cText = cs.getPropertyValue("--text").trim();
	const cTextSecondary = cs.getPropertyValue("--text-secondary").trim();
	const cTextMuted = cs.getPropertyValue("--text-muted").trim();
	const cBorder = cs.getPropertyValue("--border").trim();
	const cBackground = cs.getPropertyValue("--background").trim();
	const cPrimary = cs.getPropertyValue("--primary").trim();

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

	// 导出图片固定白底：这张 PNG 是拿去分享的，跟随站点主题反而不便于阅读
	ctx.fillStyle = "#ffffff";
	ctx.fillRect(0, 0, logicalW, logicalH);

	// Title
	ctx.fillStyle = cTextSecondary;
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
		ctx.fillStyle = cTextMuted;
		ctx.font = colFont;
		ctx.textAlign = "left";
		ctx.textBaseline = "middle";
		ctx.fillText(truncate(col, 72, colFont), 0, 0);
		ctx.restore();
	});

	// Grid lines
	ctx.strokeStyle = cBorder;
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

		ctx.fillStyle = cText;
		ctx.font = rowLabelFont;
		ctx.textAlign = "left";
		ctx.textBaseline = "middle";
		ctx.fillText(truncate(row, rowHeaderW - 8, rowLabelFont), pad, cy);

		oppCols.forEach((col, ci) => {
			const x = startX + ci * cellW;
			const cell = matrix[row]?.[col];

			if (!cell) {
				ctx.fillStyle = cBackground;
				roundedRect(x + 3, y + 4, cellW - 6, cellH - 8, 6);
				ctx.fill();
				ctx.fillStyle = cPrimary;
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
	ctx.fillStyle = cTextMuted;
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
