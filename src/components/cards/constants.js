export const PAGE_SIZE = 60;

export const EMPTY_DRAFT = {
	search: "",
	series_number: "",
	product_name: "",
	card_type: "",
	color: "",
	side: "",
	trigger: "",
	rarity: "",
};

export const BASE_COLOR_OPTIONS = [
	{ value: "yellow", label: "Yellow", dot: "bg-yellow-400", pill: "bg-yellow-100 text-yellow-800" },
	{ value: "green",  label: "Green",  dot: "bg-green-500",  pill: "bg-green-100 text-green-800" },
	{ value: "red",    label: "Red",    dot: "bg-red-500",    pill: "bg-red-100 text-red-800" },
	{ value: "blue",   label: "Blue",   dot: "bg-blue-500",   pill: "bg-blue-100 text-blue-800" },
];

export const JP_COLOR_OPTIONS = [
	...BASE_COLOR_OPTIONS,
	{ value: "purple", label: "Purple", dot: "bg-purple-500", pill: "bg-purple-100 text-purple-800" },
];

export const EN_SIDE_OPTIONS = [
	{ value: "", label: "All" },
	{ value: "w", label: "Weiß" },
	{ value: "s", label: "Schwarz" },
];

export const JP_SIDE_OPTIONS = [
	...EN_SIDE_OPTIONS,
	{ value: "ws", label: "WS" },
];

export const TRIGGER_ICON_MAP = {
	"soul+1":   "/assets/triggers/soul.gif",
	"soul+2":   "/assets/triggers/2soul.gif",
	"pool":     "/assets/triggers/pool.gif",
	"comeback": "/assets/triggers/comeback.gif",
	"return":   "/assets/triggers/return.gif",
	"draw":     "/assets/triggers/draw.gif",
	"treasure": "/assets/triggers/treasure.gif",
	"shot":     "/assets/triggers/shot.gif",
	"gate":     "/assets/triggers/gate.gif",
	"standby":  "/assets/triggers/standby.gif",
	"choice":   "/assets/triggers/choice.gif",
};

export const extractBaseCardNo = (cardno) => {
	if (!cardno) return null;
	const match = cardno.trim().match(/^(.*\d)([A-Za-z]+)$/);
	return match ? match[1] : cardno.trim();
};
