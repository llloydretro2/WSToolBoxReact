import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import PropTypes from "prop-types";
import { useLocale } from "../contexts/LocaleContext.jsx";
import { Upload, Download, RefreshCw, X, ZoomIn, ZoomOut, RotateCcw, ChevronDown, Check } from "lucide-react";
import { PageShell, Panel, Button, SegmentedControl, SectionEyebrow } from "../components/ui";
import { renderCard, ensureFonts } from "../utils/wsCardMaker/renderer.js";
import { getCanvasSize } from "../utils/wsCardMaker/layout.js";

// ── Default card data ──────────────────────────────────────────────────────────

const DEFAULT_CARD = {
  type:    "character",
  side:    "both",
  color:   "green",
  level:   1,
  cost:    0,
  power:   5000,
  souls:   1,
  trigger:  "none",
  trigger2: "none",
  backup:   "none",
  name:    "",
  trait1:  "",
  trait2:  "",
  effect:  "",
  flavor:  "",
  serial:  "",
  artist:  "",
  art:     null,
};

// ── Option definitions ─────────────────────────────────────────────────────────

const TYPES   = ["character", "event", "climax"];
const SIDES   = ["weiss", "schwarz", "both"];
const COLORS  = ["yellow", "green", "red", "blue", "purple"];
const SOULS   = [0, 1, 2, 3];
const LEVELS  = [0, 1, 2, 3];

const COLOR_BG = {
  yellow: "#facc15", green: "#22c55e", red: "#ef4444",
  blue: "#3b82f6",   purple: "#a855f7",
};
// Labels derived via t() inside component — see useCardMakerLabels()
const TRIGGER_OPTIONS = [
  { value: "none",      label: "—" },
  { value: "soul+1",    label: "Soul" },
  { value: "soul+2",    label: "2 Soul" },
  { value: "gate",      label: "Gate" },
  { value: "shot",      label: "Shot" },
  { value: "standby",   label: "Standby" },
  { value: "pool",      label: "Pool" },
  { value: "comeback",  label: "Comeback" },
  { value: "return",    label: "Return" },
  { value: "draw",      label: "Book" },
  { value: "treasure",  label: "Treasure" },
  { value: "choice",    label: "Choice" },
  { value: "discovery", label: "Discovery" },
  { value: "chance",    label: "Chance" },
];

// BACKUP_OPTIONS labels derived via t() inside component

// ── Main page ──────────────────────────────────────────────────────────────────

export default function CardMaker() {
  const { t } = useLocale();

  const TYPE_LABEL   = { character: t("cardMaker.types.character"), event: t("cardMaker.types.event"), climax: t("cardMaker.types.climax") };
  const SIDE_LABEL   = { weiss: "Weiß", schwarz: "Schwarz", both: "Both" };
  const COLOR_LABEL  = { yellow: t("cardMaker.colors.yellow"), green: t("cardMaker.colors.green"), red: t("cardMaker.colors.red"), blue: t("cardMaker.colors.blue"), purple: t("cardMaker.colors.purple") };
  const BACKUP_OPTIONS = [
    { value: "none",       label: t("cardMaker.none") },
    { value: "backup",     label: "Backup" },
    { value: "clockshift", label: "Clock Shift" },
  ];
  const triggerOptions = useMemo(
    () => TRIGGER_OPTIONS.map((opt, idx) => (idx === 0 ? { ...opt, label: t("cardMaker.none") } : opt)),
    [t]
  );

  const [card, setCard]           = useState(DEFAULT_CARD);
  const [rendering, setRendering] = useState(false);
  const [artURL, setArtURL]       = useState(null);
  const [artTransform, setArtTransform] = useState({ scale: 1, offsetX: 0, offsetY: 0 });
  const canvasRef  = useRef(null);
  const fileRef    = useRef(null);
  const renderTimer = useRef(null);
  const renderSeqRef = useRef(0);
  const prevCardRef = useRef(null);
  const prevArtRef = useRef(null);
  const prevTransformRef = useRef(artTransform);

  const update = useCallback((field, value) => {
    setCard(prev => ({ ...prev, [field]: value }));
  }, []);

  // Art upload
  const handleArtFile = useCallback((file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setArtURL(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setArtTransform({ scale: 1, offsetX: 0, offsetY: 0 });
  }, []);

  const clearArt = useCallback(() => {
    setArtURL(prev => { if (prev) URL.revokeObjectURL(prev); return null; });
  }, []);

  // Preload fonts once
  useEffect(() => { ensureFonts(); }, []);

  // Re-render canvas on any card/art/transform change with sequence guard
  useEffect(() => {
    const isInitial = prevCardRef.current === null;
    const onlyTransformChanged =
      !isInitial &&
      prevCardRef.current === card &&
      prevArtRef.current === artURL &&
      prevTransformRef.current !== artTransform;
    prevCardRef.current = card;
    prevArtRef.current = artURL;
    prevTransformRef.current = artTransform;
    if (onlyTransformChanged && !artURL) return;

    const delay = isInitial ? 0 : onlyTransformChanged ? 50 : 120;
    clearTimeout(renderTimer.current);
    renderTimer.current = setTimeout(async () => {
      if (!canvasRef.current) return;
      const seq = ++renderSeqRef.current;
      setRendering(true);
      try {
        await renderCard(canvasRef.current, { ...card, art: artURL, artTransform });
      } finally {
        if (seq === renderSeqRef.current) setRendering(false);
      }
    }, delay);
    return () => clearTimeout(renderTimer.current);
  }, [card, artURL, artTransform]);

  // Cleanup object URL on unmount
  useEffect(() => () => { if (artURL) URL.revokeObjectURL(artURL); }, [artURL]);

  const handleExport = () => {
    if (!canvasRef.current) return;
    const link = document.createElement("a");
    link.download = `${card.name || "card"}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
  };

  const isCharacter = card.type === "character";
  const isClimax    = card.type === "climax";
  const isEvent     = card.type === "event";
  const { w: cardW, h: cardH } = getCanvasSize(card.type);
  const hasStats    = isCharacter || isEvent;  // level / cost
  const hasTraits   = isCharacter;
  const hasSouls    = isCharacter;

  return (
    <PageShell size="lg">

      {/* Title */}
      <div className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text)] leading-none mb-1">
          {t("cardMaker.title")}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {t("cardMaker.subtitle")}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6 items-start">

        {/* ── Left: Form ──────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-4">

          {/* Card type / Side / Color */}
          <Panel variant="surface" padding="md">
            <SectionEyebrow className="block mb-4">
              {t("cardMaker.sectionBasic")}
            </SectionEyebrow>
            <div className="flex flex-col gap-4">

              {/* Type */}
              <div>
                <label className="text-[11px] font-bold text-[var(--text-secondary)] mb-1 block">{t("cardMaker.labelType")}</label>
                <SegmentedControl
                  size="md"
                  value={card.type}
                  onChange={(v) => update("type", v)}
                  options={TYPES.map((tp) => ({ value: tp, label: TYPE_LABEL[tp] }))}
                  ariaLabel={t("cardMaker.labelType")}
                />
              </div>

              {/* Side */}
              <div>
                <label className="text-[11px] font-bold text-[var(--text-secondary)] mb-1 block">{t("cardMaker.labelSide")}</label>
                <SegmentedControl
                  size="md"
                  value={card.side}
                  onChange={(v) => update("side", v)}
                  options={SIDES.map((s) => ({ value: s, label: SIDE_LABEL[s] }))}
                  ariaLabel={t("cardMaker.labelSide")}
                />
              </div>

              {/* Color */}
              <div>
                <label className="text-[11px] font-bold text-[var(--text-secondary)] mb-1 block">{t("cardMaker.labelColor")}</label>
                <div className="flex gap-2">
                  {COLORS.map(c => (
                    <button key={c} type="button"
                      onClick={() => update("color", c)}
                      title={COLOR_LABEL[c]}
                      className={`w-8 h-8 rounded-full text-white text-[10px] font-black transition-all
                        border-2 ${card.color === c ? "border-[var(--text)] scale-110 shadow-md" : "border-transparent"}`}
                      style={{ backgroundColor: COLOR_BG[c] }}>
                      {COLOR_LABEL[c]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </Panel>

          {/* Stats */}
          <Panel variant="surface" padding="md">
            <SectionEyebrow className="block mb-4">
              {t("cardMaker.sectionStats")}
            </SectionEyebrow>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">

              {hasStats && (
                <NumberField label={t("cardMaker.labelLevel")} value={card.level} min={0} max={3}
                  onChange={v => update("level", v)} />
              )}
              {hasStats && (
                <NumberField label={t("cardMaker.labelCost")} value={card.cost} min={0} max={9}
                  onChange={v => update("cost", v)} />
              )}
              {isCharacter && (
                <NumberField label={t("cardMaker.labelPower")} value={card.power} min={0} max={99999} step={500}
                  onChange={v => update("power", v)} wide />
              )}
              {hasSouls && (
                <div>
                  <label className="text-[11px] font-bold text-[var(--text-secondary)] mb-1 block">{t("cardMaker.labelSouls")}</label>
                  <SegmentedControl
                    size="md"
                    value={card.souls}
                    onChange={(v) => update("souls", v)}
                    options={SOULS.map((s) => ({ value: s, label: String(s) }))}
                    ariaLabel={t("cardMaker.labelSouls")}
                  />
                </div>
              )}

              {/* Trigger */}
              <div className="col-span-2 sm:col-span-1">
                <SelectDropdown
                  label={t("cardMaker.labelTrigger")}
                  value={card.trigger}
                  options={triggerOptions}
                  onChange={(v) => update("trigger", v)}
                />
              </div>

              {/* Trigger 2 — climax only */}
              {isClimax && (
                <div className="col-span-2 sm:col-span-1">
                  <SelectDropdown
                    label={t("cardMaker.labelTrigger2")}
                    value={card.trigger2}
                    options={triggerOptions}
                    onChange={(v) => update("trigger2", v)}
                  />
                </div>
              )}

              {/* Backup (character/event only) */}
              {!isClimax && (
                <div className="col-span-2 sm:col-span-1">
                  <SelectDropdown
                    label={t("cardMaker.labelBackup")}
                    value={card.backup}
                    options={BACKUP_OPTIONS}
                    onChange={(v) => update("backup", v)}
                  />
                </div>
              )}
            </div>
          </Panel>

          {/* Text fields */}
          <Panel variant="surface" padding="md">
            <SectionEyebrow className="block mb-4">
              {t("cardMaker.sectionText")}
            </SectionEyebrow>
            <div className="flex flex-col gap-3">

              <TextField label={t("cardMaker.labelCardName")} value={card.name}
                onChange={v => update("name", v)} placeholder={t("cardMaker.namePlaceholder")} />

              {hasTraits && (
                <div className="grid grid-cols-2 gap-3">
                  <TextField label={t("cardMaker.labelTrait1")} value={card.trait1}
                    onChange={v => update("trait1", v)} placeholder={t("cardMaker.trait1Placeholder")} />
                  <TextField label={t("cardMaker.labelTrait2")} value={card.trait2}
                    onChange={v => update("trait2", v)} placeholder={t("cardMaker.trait2Placeholder")} />
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-[var(--text-secondary)] mb-1 block">{t("cardMaker.labelEffect")}</label>
                <textarea
                  value={card.effect}
                  onChange={e => update("effect", e.target.value)}
                  rows={4}
                  placeholder={t("cardMaker.effectPlaceholder")}
                  className="w-full border border-solid border-[var(--border)] rounded-lg px-3 py-2
                             text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]
                             bg-transparent focus:outline-none focus:border-[var(--accent)]
                             transition-colors resize-y"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[var(--text-secondary)] mb-1 block">{t("cardMaker.labelFlavor")}</label>
                <textarea
                  value={card.flavor}
                  onChange={e => update("flavor", e.target.value)}
                  rows={2}
                  placeholder={t("cardMaker.flavorPlaceholder")}
                  className="w-full border border-solid border-[var(--border)] rounded-lg px-3 py-2
                             text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]
                             bg-transparent focus:outline-none focus:border-[var(--accent)]
                             transition-colors resize-y"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <TextField label={t("cardMaker.labelSerial")} value={card.serial}
                  onChange={v => update("serial", v)} placeholder={t("cardMaker.serialPlaceholder")} />
                <TextField label={t("cardMaker.labelArtist")} value={card.artist}
                  onChange={v => update("artist", v)} placeholder={t("cardMaker.artistPlaceholder")} />
              </div>
            </div>
          </Panel>

          {/* Art upload */}
          <Panel variant="surface" padding="md">
            <SectionEyebrow className="block mb-3">
              {t("cardMaker.sectionArt")}
            </SectionEyebrow>
            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={e => handleArtFile(e.target.files[0])} />

            {artURL ? (
              <ArtEditor
                artURL={artURL}
                transform={artTransform}
                onTransformChange={setArtTransform}
                onClear={clearArt}
                onReplace={() => fileRef.current.click()}
                cardW={cardW}
                cardH={cardH}
              />
            ) : (
              <div
                onDrop={e => { e.preventDefault(); handleArtFile(e.dataTransfer.files[0]); }}
                onDragOver={e => e.preventDefault()}
                onClick={() => fileRef.current.click()}
                className="border-2 border-dashed border-[var(--border)] rounded-xl p-8
                           flex flex-col items-center gap-2 cursor-pointer
                           hover:border-[var(--border-strong)] hover:bg-[var(--surface-tint)]
                           transition-colors">
                <Upload size={20} className="text-[var(--text-muted)]" />
                <p className="text-sm text-[var(--text-secondary)]">{t("cardMaker.artHint")}</p>
                <p className="text-[11px] text-[var(--text-muted)]">{t("cardMaker.artFormats")}</p>
              </div>
            )}
          </Panel>
        </div>

        {/* ── Right: Preview ───────────────────────────────────────────────── */}
        <div className="lg:sticky lg:top-24 flex flex-col gap-3 items-center">

          {/* Canvas preview */}
          <Panel variant="surface" padding="sm">
            <div className="relative" style={{ width: 224, height: Math.round(224 * cardH / cardW) }}>
              <canvas
                ref={canvasRef}
                width={cardW}
                height={cardH}
                className="w-full h-full rounded-xl"
              />
              {rendering && (
                <div className="absolute inset-0 flex items-center justify-center
                                bg-[var(--surface)] backdrop-blur-sm rounded-xl">
                  <RefreshCw size={20} className="animate-spin text-[var(--accent)]" />
                </div>
              )}
            </div>
          </Panel>

          {/* Export */}
          <Button variant="primary" size="md" onClick={handleExport} className="w-full shadow-sm">
            <Download size={16} />
            {t("cardMaker.exportPng")}
          </Button>

          <p className="text-[10px] text-[var(--text-muted)] text-center">
            {t("cardMaker.exportRes").replace("{{w}}", String(cardW)).replace("{{h}}", String(cardH))}
          </p>
        </div>
      </div>
    </PageShell>
  );
}

// ── Reusable mini-components ───────────────────────────────────────────────────

NumberField.propTypes = { label: PropTypes.string, value: PropTypes.number, min: PropTypes.number, max: PropTypes.number, step: PropTypes.number, onChange: PropTypes.func, wide: PropTypes.bool };
TextField.propTypes   = { label: PropTypes.string, value: PropTypes.string, onChange: PropTypes.func, placeholder: PropTypes.string };
ArtEditor.propTypes   = { artURL: PropTypes.string, transform: PropTypes.object, onTransformChange: PropTypes.func, onClear: PropTypes.func, onReplace: PropTypes.func, cardW: PropTypes.number, cardH: PropTypes.number };

// ── Art Editor (drag to pan, scroll/buttons to zoom) ──────────────────────────

const PREVIEW_MAX = 200;

function ArtEditor({ artURL, transform, onTransformChange, onClear, onReplace, cardW = 448, cardH = 626 }) {
  const { t } = useLocale();
  // Scale preview to fit in PREVIEW_MAX on the longer side
  const ratio   = cardW / cardH;
  const PREVIEW_W = ratio >= 1 ? PREVIEW_MAX : Math.round(PREVIEW_MAX * ratio);
  const PREVIEW_H = ratio >= 1 ? Math.round(PREVIEW_MAX / ratio) : PREVIEW_MAX;

  const { scale, offsetX, offsetY } = transform;
  const [imgSize, setImgSize] = useState({ w: 1, h: 1 });
  const dragRef = useRef(null);

  // Compute display transform matching canvas cover logic
  const coverScale = Math.max(PREVIEW_W / imgSize.w, PREVIEW_H / imgSize.h);
  const dispScale  = coverScale * scale;
  const dispW = imgSize.w * dispScale;
  const dispH = imgSize.h * dispScale;
  const previewRatio = PREVIEW_W / cardW;
  const dispX = (PREVIEW_W - dispW) / 2 + offsetX * previewRatio;
  const dispY = (PREVIEW_H - dispH) / 2 + offsetY * previewRatio;

  const zoom = useCallback((delta) => {
    onTransformChange(prev => ({ ...prev, scale: Math.max(0.3, Math.min(8, prev.scale + delta)) }));
  }, [onTransformChange]);

  // Mouse: scroll to zoom
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    zoom(e.deltaY < 0 ? 0.1 : -0.1);
  }, [zoom]);

  // Mouse: drag to pan
  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: offsetX, oy: offsetY };

    const onMove = (ev) => {
      const dx = (ev.clientX - dragRef.current.startX) / previewRatio;
      const dy = (ev.clientY - dragRef.current.startY) / previewRatio;
      onTransformChange(prev => ({ ...prev,
        offsetX: dragRef.current.ox + dx,
        offsetY: dragRef.current.oy + dy,
      }));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [offsetX, offsetY, onTransformChange, previewRatio]);

  // Touch: single finger pan, two finger pinch-zoom
  const handleTouchStart = useCallback((e) => {
    e.preventDefault();
    if (e.touches.length === 1) {
      const t = e.touches[0];
      dragRef.current = { type: 'pan', startX: t.clientX, startY: t.clientY, ox: offsetX, oy: offsetY };
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      dragRef.current = { type: 'pinch', startDist: Math.hypot(dx, dy), startScale: scale };
    }
  }, [offsetX, offsetY, scale]);

  const handleTouchMove = useCallback((e) => {
    e.preventDefault();
    if (!dragRef.current) return;
    if (dragRef.current.type === 'pan' && e.touches.length === 1) {
      const t = e.touches[0];
      const dx = (t.clientX - dragRef.current.startX) / previewRatio;
      const dy = (t.clientY - dragRef.current.startY) / previewRatio;
      onTransformChange(prev => ({ ...prev,
        offsetX: dragRef.current.ox + dx,
        offsetY: dragRef.current.oy + dy,
      }));
    } else if (dragRef.current.type === 'pinch' && e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const newScale = Math.max(0.3, Math.min(8, dragRef.current.startScale * (dist / dragRef.current.startDist)));
      onTransformChange(prev => ({ ...prev, scale: newScale }));
    }
  }, [onTransformChange, previewRatio]);

  const handleTouchEnd = useCallback(() => {
    dragRef.current = null;
  }, []);

  // Attach non-passive touch listeners directly (React synthetic events can't preventDefault on passive handlers)
  const previewRef = useRef(null);
  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    el.addEventListener('touchstart', handleTouchStart, { passive: false });
    el.addEventListener('touchmove',  handleTouchMove,  { passive: false });
    el.addEventListener('touchend',   handleTouchEnd,   { passive: false });
    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove',  handleTouchMove);
      el.removeEventListener('touchend',   handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  return (
    <div className="flex flex-col gap-2">
      {/* Preview + interaction area */}
      <div
        ref={previewRef}
        className="relative overflow-hidden rounded-xl border border-[var(--border)] cursor-grab active:cursor-grabbing select-none"
        style={{ width: PREVIEW_W, height: PREVIEW_H }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}>
        <img
          src={artURL}
          alt="卡图"
          onLoad={e => setImgSize({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
          draggable={false}
          style={{
            position: 'absolute',
            width: dispW, height: dispH,
            left: dispX, top: dispY,
            pointerEvents: 'none',
          }}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => zoom(0.15)}
          className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--text-muted)]
                     hover:bg-[var(--surface-tint)] hover:text-[var(--text)] transition-colors">
          <ZoomIn size={14} />
        </button>
        <button type="button" onClick={() => zoom(-0.15)}
          className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--text-muted)]
                     hover:bg-[var(--surface-tint)] hover:text-[var(--text)] transition-colors">
          <ZoomOut size={14} />
        </button>
        <button type="button"
          onClick={() => onTransformChange({ scale: 1, offsetX: 0, offsetY: 0 })}
          className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--text-muted)]
                     hover:bg-[var(--surface-tint)] hover:text-[var(--text)] transition-colors">
          <RotateCcw size={14} />
        </button>
        <span className="text-[11px] text-[var(--text-muted)] ml-1">{Math.round(scale * 100)}%</span>
        <div className="flex-1" />
        <button type="button" onClick={onReplace}
          className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
          {t("cardMaker.artReplace")}
        </button>
        <button type="button" onClick={onClear}
          className="p-1 text-[var(--text-muted)] hover:text-[var(--danger-strong)] transition-colors">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

function SelectDropdown({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  const selectedLabel = options.find((opt) => opt.value === value)?.label ?? value;

  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const el = triggerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setPos({ top: r.bottom + 4, left: r.left, width: r.width });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target)) return;
      if (panelRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div>
      <label className="text-[11px] font-bold text-[var(--text-secondary)] mb-1 block">{label}</label>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 border border-solid border-[var(--border)] rounded-lg px-2.5 py-1.5
                   text-sm text-[var(--text)] bg-[var(--surface-solid)] hover:border-[var(--border-strong)]
                   focus:outline-none focus:border-[var(--accent)] transition-colors text-left">
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown size={14} className={`shrink-0 text-[var(--text-muted)] transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && pos && createPortal(
        <div
          ref={panelRef}
          role="listbox"
          style={{
            position: "fixed",
            top: pos.top,
            left: pos.left,
            minWidth: pos.width,
            background: "var(--dropdown-bg)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
          }}
          className="z-[var(--z-dropdown)] max-h-60 overflow-auto border border-[var(--border)] rounded-xl shadow-xl p-1 flex flex-col gap-0.5">
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-sm text-left transition-colors ${
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-fg)] font-bold"
                    : "text-[var(--text)] hover:bg-[var(--surface-tint)]"
                }`}>
                <span className="truncate">{opt.label}</span>
                {active && <Check size={13} className="shrink-0" />}
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </div>
  );
}

SelectDropdown.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  options: PropTypes.arrayOf(
    PropTypes.shape({ value: PropTypes.string.isRequired, label: PropTypes.string.isRequired })
  ).isRequired,
  onChange: PropTypes.func.isRequired,
};

function NumberField({ label, value, min, max, step = 1, onChange, wide }) {
  return (
    <div className={wide ? "col-span-2 sm:col-span-1" : ""}>
      <label className="text-[11px] font-bold text-[var(--text-secondary)] mb-1 block">{label}</label>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={e => {
          const v = parseInt(e.target.value, 10);
          if (!isNaN(v)) onChange(Math.max(min, Math.min(max, v)));
        }}
        className="w-full border border-solid border-[var(--border)] rounded-lg px-3 py-1.5
                   text-sm text-[var(--text)] bg-transparent focus:outline-none
                   focus:border-[var(--accent)] transition-colors text-center"
      />
    </div>
  );
}

function TextField({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label className="text-[11px] font-bold text-[var(--text-secondary)] mb-1 block">{label}</label>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-solid border-[var(--border)] rounded-lg px-3 py-1.5
                   text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]
                   bg-transparent focus:outline-none focus:border-[var(--accent)]
                   transition-colors"
      />
    </div>
  );
}
