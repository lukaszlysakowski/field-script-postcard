// Field Script Postcard — a 6 × 4 or 7 × 5 in card for the Plotter Postcard Exchange: a letter no one can
// read. The front is a Field Script composition in its frame; the back carries a short message in
// the same writing, in the message half where a letter goes, and the colophon. The address half,
// stamp corner and barcode strip stay clear. Card geometry: postcard.js · writing: script.js

const PAPER = '#FAEBD7';
const INK = '#1A1613';
const RED = '#843C41';            // Field Script's thread red
const PX_PER_MM = 6;
const PRESETS_KEY = 'fieldScriptPostcardPresets';
let W = CARD.W, H = CARD.H;
const FRONT_ROWS = 4, MESSAGE_PITCH = 10.3;    // mm between lines of the back's message (six on a 4 × 6)
const CARD_KEYS = ['4x6', '5x7'];
const PLOTTER_KEYS = ['idraw', 'axidraw'];      // SerialPlot's MACHINES keys

const CONTROL_DEFS = [
    { key: 'view',       label: 'View',        opts: ['Front', 'Back'], def: 0, display: true },
    { key: 'card',       label: 'Card',        opts: ['4×6', '5×7'], def: 0 },
    { key: 'density',    label: 'Density',     opts: DENSITY_OPTIONS.map(d => d.name), def: 1 },
    { key: 'depth',      label: 'Max depth',   opts: DEPTH_OPTIONS.map(String), def: 3 },
    { key: 'wave',       label: 'Wave',        opts: WAVE_OPTIONS.map(w => w.name), def: 2 },
    { key: 'waveAngle',  label: 'Wave angle',  opts: WAVE_ANGLES, def: 2 },
    { key: 'invert',     label: 'Invert',      opts: ['Off', 'On'], def: 0 },
    { key: 'growth',     label: 'Growth',      opts: GROWTH_OPTIONS, def: 0 },
    { key: 'bezier',     label: 'Strokes',     opts: ['Lines', 'Bezier'], def: 0 },
    { key: 'crosshatch', label: 'Crosshatch',  opts: ['Off', 'On'], def: 0 },
    { key: 'highways',   label: 'Highways',    opts: ['Off', 'On'], def: 1 },
    { key: 'skipSparse', label: 'Skip sparse', opts: ['Off', 'On'], def: 1 },
    { key: 'wobble',     label: 'Wobble',      opts: ['Off', 'On'], def: 0 },
    { key: 'threads',    label: 'Threads',     opts: ['Off', 'Black', 'Red'], def: 1, display: true },
    { key: 'border',     label: 'Frame',       opts: ['On', 'Off'], def: 0, display: true },
    { key: 'message',    label: 'Message',     opts: ['On', 'Off'], def: 0, display: true },
    { key: 'zones',      label: 'Post zones',  opts: ['Show', 'Hide'], def: 0, display: true },
    { key: 'plotter',    label: 'Plotter',     opts: ['iDraw A3', 'AxiDraw'], def: 0, display: true }
];

const ui = {};
for (const d of CONTROL_DEFS) ui[d.key] = d.def;
const lettering = { font: LETTER_FONTS[0].id, capMm: 2.2 };
let letterFont = null;
const state = { seed: 1, date: new Date(), front: null, message: null };
const ctrlButtons = {};

function genOpts(over) {
    return Object.assign({
        density: ui.density, depth: ui.depth, wave: ui.wave, waveAngle: ui.waveAngle, invert: !!ui.invert,
        growth: ui.growth, bezier: !!ui.bezier, crosshatch: !!ui.crosshatch, highways: !!ui.highways,
        skipSparse: !!ui.skipSparse, wobble: !!ui.wobble
    }, over || {});
}

function frontGridBox() { return { x0: FRONT.x0 + 2, y0: FRONT.y0 + 2, x1: FRONT.x1 - 2, y1: FRONT.y1 - 2 }; }

// Lay the card out at the chosen size and fit the canvas to it.
function applyCard() {
    setCardSize(CARD_KEYS[ui.card]);
    W = CARD.W; H = CARD.H;
    const w = Math.round(W * PX_PER_MM), h = Math.round(H * PX_PER_MM);
    if (width !== w || height !== h) resizeCanvas(w, h);
}

// What the Plot and Serial Plot panels open with: 1:1 on a sheet the size of the card; Serial Plot
// also takes the chosen plotter (the Plot panel keeps its own plotter choice).
function plotOptions() { return { actualSize: true, paper: CARD_KEYS[ui.card], machine: PLOTTER_KEYS[ui.plotter] }; }

function regenerate(newSeed) {
    applyCard();
    if (newSeed) state.seed = Math.floor(Math.random() * 1e9);
    state.date = new Date();
    randomSeed(state.seed); noiseSeed(state.seed);
    state.front = generateScript(squareGrid(frontGridBox(), FRONT_ROWS), genOpts());
    // the message: the same hand, line by line. Each line is one row of cells at full density;
    // Field Script's word-weight noise makes the words and the gaps; the last line runs short.
    randomSeed(state.seed + 1); noiseSeed(state.seed + 1);
    const marks = [], threads = [];
    const MESSAGE_LINES = Math.max(3, Math.round((MESSAGE.y1 - MESSAGE.y0) / MESSAGE_PITCH));
    const pitch = (MESSAGE.y1 - MESSAGE.y0) / MESSAGE_LINES, lineH = pitch * 0.62, width = MESSAGE.x1 - MESSAGE.x0;
    for (let i = 0; i < MESSAGE_LINES; i++) {
        const frac = i === MESSAGE_LINES - 1 ? random(0.35, 0.65) : random(0.82, 1);
        const cols = Math.max(2, Math.floor(width * frac / lineH));
        const grid = { x0: MESSAGE.x0, y0: MESSAGE.y0 + i * pitch + (pitch - lineH) / 2, size: lineH, cols, rows: 1 };
        const g = generateScript(grid, genOpts({ wave: 0, depth: 1, density: 0, wordGap: 0.42, highways: false, growth: 0, invert: false, crosshatch: false }));
        marks.push(...g.marks.filter(m => m.pts.every(allowedOnBack)));
        threads.push(...g.threads.filter(t => t.every(allowedOnBack)));
    }
    state.message = { marks, threads };
    updateSeedDisplay();
    renderAll();
}

// --- the back's lettering -----------------------------------------------------------------------

function fmtDate(d) { return `${d.getMonth() + 1}.${d.getDate()}.${String(d.getFullYear()).slice(-2)}`; }
function letterLines() { return [`Field Script · seed ${state.seed}`, fmtDate(state.date)]; }

function letteringStrokes() {
    if (!letterFont) return [];
    const room = MESSAGE_RIGHT - MESSAGE.x0;
    let cap = lettering.capMm;
    for (const t of letterLines()) { const w = textWidthMm(letterFont, t, cap); if (w > room) cap *= room / w; }
    const lines = letterLines(), out = [];
    lines.forEach((t, i) => {
        const base = LETTER_BASE - (lines.length - 1 - i) * cap * 1.9;
        for (const st of layoutText(letterFont, t, cap, MESSAGE.x0 + textWidthMm(letterFont, t, cap) / 2, base)) out.push(st);
    });
    return fitToBack(out);
}

// --- what each side draws, by colour --------------------------------------------------------------

function boxPath(b) { return [{ x: b.x0, y: b.y0 }, { x: b.x1, y: b.y0 }, { x: b.x1, y: b.y1 }, { x: b.x0, y: b.y1 }, { x: b.x0, y: b.y0 }]; }

// { black: [pts...], red: [pts...] }
function sideStrokes(side) {
    const black = [], red = [];
    const threadsTo = ui.threads === 2 ? red : black;
    if (side === 'front') {
        if (ui.border === 0) black.push(boxPath(FRONT));
        for (const m of state.front.marks) black.push(m.pts);
        if (ui.threads) for (const t of state.front.threads) threadsTo.push(t);
    } else {
        if (ui.message === 0) {
            for (const m of state.message.marks) black.push(m.pts);
            if (ui.threads) for (const t of state.message.threads) threadsTo.push(t);
        }
        black.push(...letteringStrokes());
    }
    return { black, red, threadsTo };
}

// --- screen -------------------------------------------------------------------------------------

function polyline(pts) { beginShape(); for (const p of pts) vertex(p.x, p.y); endShape(); }

function drawZones() {
    noFill(); stroke(0, 0, 0, 45); strokeWeight(0.15);
    drawingContext.setLineDash([1.2, 1.2]);
    line(W / 2, 4, W / 2, H - 4);
    rect(W - 26, 4, 22, 25);
    rect(BARCODE.left, BARCODE.top, W - BARCODE.left, H - BARCODE.top);
    drawingContext.setLineDash([]);
    noStroke(); fill(0, 0, 0, 70); textFont('monospace'); textSize(2.2);
    text('address', W / 2 + 6, H / 2);
    text('stamp', W - 23.5, 17);
    text('barcode strip (keep clear)', BARCODE.left + 30, H - 6.5);
    noFill();
}

function renderAll() {
    if (!state.front) return;
    push();
    scale(PX_PER_MM);
    background(PAPER);
    noFill();
    const side = ui.view === 0 ? 'front' : 'back';
    if (side === 'back' && ui.zones === 0) drawZones();
    const s = sideStrokes(side);
    stroke(INK); strokeWeight(0.2);
    for (const st of s.black) if (st.length !== 2 || !isThread(st, side)) polyline(st);
    // threads: thin, as in Field Script
    if (ui.threads) {
        const th = side === 'front' ? state.front.threads : (ui.message === 0 ? state.message.threads : []);
        if (ui.threads === 2) stroke(RED); else stroke(0, 0, 0, 110);
        strokeWeight(0.12);
        for (const t of th) polyline(t);
    }
    pop();
}

// thread segments are drawn separately on screen (lighter); they are 2-point arrays held by reference
function isThread(st, side) {
    const th = side === 'front' ? state.front.threads : state.message.threads;
    return th.includes(st);
}

// --- SVG ----------------------------------------------------------------------------------------

function pathD(pts) { return 'M ' + pts.map(p => `${p.x.toFixed(3)} ${p.y.toFixed(3)}`).join(' L '); }

function svgGroup(id, color, paths) {
    if (!paths.length) return '';
    return `  <g id="${id}" inkscape:groupmode="layer" inkscape:label="${id}" stroke="${color}" stroke-width="0.3" fill="none" stroke-linecap="round" stroke-linejoin="round">\n` +
        paths.map(d => `    <path d="${d}"/>\n`).join('') + '  </g>\n';
}

function buildSVG(side = currentSide()) {   // no side given: the one in view
    const s = sideStrokes(side);
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
        `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" ` +
        `width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">\n` +
        `  <title>Field Script Postcard · ${CARD_KEYS[ui.card]} · seed ${state.seed} · ${fmtDate(state.date)} · ${side}</title>\n` +
        `  <rect width="${W}" height="${H}" fill="${PAPER}"/>\n` +
        svgGroup('Black', INK, s.black.map(pathD)) + svgGroup('Red', RED, s.red.map(pathD)) + '</svg>\n';
}

function currentSide() { return ui.view === 0 ? 'front' : 'back'; }
function plotSVG() { return buildSVG(currentSide()); }

function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function exportSVG() { downloadBlob(new Blob([plotSVG()], { type: 'image/svg+xml' }), `field-script-postcard-${CARD_KEYS[ui.card]}-seed${state.seed}-${currentSide()}.svg`); }

function exportPNG(k) {
    pixelDensity(k);
    renderAll();
    saveCanvas(`field-script-postcard-${CARD_KEYS[ui.card]}-seed${state.seed}-${currentSide()}-${k}x`, 'png');
    pixelDensity(1);
    renderAll();
}

// --- controls -----------------------------------------------------------------------------------

function syncControlButtons() {
    for (const d of CONTROL_DEFS) if (ctrlButtons[d.key]) ctrlButtons[d.key].value = String(ui[d.key]);
    const f = document.getElementById('letterFont'); if (f) f.value = lettering.font;
}

function randomizeAll() {
    ui.density = Math.floor(Math.random() * 3);
    ui.depth = 1 + Math.floor(Math.random() * 7);
    ui.wave = Math.floor(Math.random() * 4);
    ui.waveAngle = Math.floor(Math.random() * 6);
    ui.invert = Math.random() > 0.6 ? 1 : 0;
    ui.growth = Math.floor(Math.random() * 3);
    ui.bezier = Math.random() > 0.5 ? 1 : 0;
    ui.crosshatch = Math.random() > 0.7 ? 1 : 0;
    ui.highways = Math.random() > 0.2 ? 1 : 0;
    ui.skipSparse = Math.random() > 0.3 ? 1 : 0;
    ui.wobble = Math.random() > 0.6 ? 1 : 0;
    if (ui.invert && ui.skipSparse && ui.depth <= 3) ui.skipSparse = 0;   // Field Script's empty-interior guard
    syncControlButtons();
    regenerate(true);
}

function makeRow(label, control) {
    const row = document.createElement('div');
    row.className = 'ctrl';
    const lab = document.createElement('span');
    lab.className = 'ctrl-name';
    lab.textContent = label;
    row.append(lab, control);
    return row;
}

function sectionLabel(text) {
    const el = document.createElement('div');
    el.className = 'section-label';
    el.textContent = text;
    return el;
}

async function setLetterFont(name) {
    try { letterFont = await loadLetterFont(name); lettering.font = name; }
    catch (e) { console.warn('Font not loaded:', e.message); }
    syncControlButtons();
    renderAll();
}

function setupControls() {
    const panel = document.getElementById('controls');
    let plotterRow = null;   // goes last, under its own heading
    for (const d of CONTROL_DEFS) {
        if (d.key === 'threads') panel.append(sectionLabel('Display'));
        if (d.key === 'message') panel.append(sectionLabel('Back'));
        const sel = document.createElement('select');
        sel.className = 'ctrl-val ctrl-select';
        sel.setAttribute('aria-label', d.label);
        d.opts.forEach((o, i) => sel.add(new Option(o, String(i))));
        sel.value = String(ui[d.key]);
        sel.addEventListener('change', () => { ui[d.key] = +sel.value; if (d.display) renderAll(); else regenerate(false); });
        ctrlButtons[d.key] = sel;
        if (d.key === 'plotter') plotterRow = makeRow(d.label, sel); else panel.append(makeRow(d.label, sel));
    }
    const font = document.createElement('select');
    font.id = 'letterFont';
    font.className = 'ctrl-val ctrl-select';
    font.setAttribute('aria-label', 'Lettering font');
    for (const f of LETTER_FONTS) font.add(new Option(f.label, f.id));
    font.addEventListener('change', () => setLetterFont(font.value));
    panel.append(makeRow('Font', font));

    panel.append(sectionLabel('Serial plot'), plotterRow);
    document.getElementById('btn-random').addEventListener('click', randomizeAll);
    document.getElementById('btn-refresh').addEventListener('click', () => regenerate(true));
    document.getElementById('btn-svg').addEventListener('click', exportSVG);
    document.getElementById('btn-png').addEventListener('click', () => exportPNG(1));
    document.getElementById('btn-png5').addEventListener('click', () => exportPNG(5));
    setupPresets();
    syncControlButtons();
}

// --- presets ------------------------------------------------------------------------------------

function readPresets() { try { return JSON.parse(localStorage.getItem(PRESETS_KEY) || '{}') || {}; } catch (e) { return {}; } }
function writePresets(p) { try { localStorage.setItem(PRESETS_KEY, JSON.stringify(p)); } catch (e) { alert('Could not save presets: ' + e.message); } }

function getPreset() {
    const settings = {};
    for (const d of CONTROL_DEFS) if (d.key !== 'view') settings[d.key] = d.opts[ui[d.key]];
    return { seed: state.seed, settings, font: lettering.font };
}

async function applyPreset(p) {
    if (!p || typeof p !== 'object') return false;
    for (const d of CONTROL_DEFS) { const i = d.opts.indexOf(p.settings && p.settings[d.key]); if (i >= 0) ui[d.key] = i; }
    if (p.font) { try { letterFont = await loadLetterFont(p.font); lettering.font = p.font; } catch (e) { /* keep */ } }
    if (Number.isFinite(+p.seed)) state.seed = +p.seed;
    syncControlButtons();
    regenerate(false);
    return true;
}

function updatePresetDropdown(selected) {
    const sel = document.getElementById('savedPresets');
    sel.innerHTML = '<option value="">load preset…</option>';
    for (const name of Object.keys(readPresets())) sel.add(new Option(name, name));
    sel.value = selected || '';
}

function presetName() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return `Field Script Postcard · seed ${state.seed} · ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function updateSeedDisplay() { const el = document.getElementById('seedDisplay'); if (el) el.textContent = state.seed; }

function setupPresets() {
    const sel = document.getElementById('savedPresets');
    document.getElementById('btn-preset-save').addEventListener('click', () => {
        const name = prompt('Name for this preset:', presetName());
        if (!name) return;
        const all = readPresets();
        if (all[name] && !confirm(`Replace the preset "${name}"?`)) return;
        all[name] = getPreset();
        writePresets(all);
        updatePresetDropdown(name);
    });
    sel.addEventListener('change', () => { const p = readPresets()[sel.value]; if (p) applyPreset(p); });
    document.getElementById('btn-preset-delete').addEventListener('click', () => {
        const name = sel.value;
        if (!name) { alert('Select a preset to delete first.'); return; }
        if (!confirm(`Delete the preset "${name}"?`)) return;
        const all = readPresets();
        delete all[name];
        writePresets(all);
        updatePresetDropdown();
    });
    document.getElementById('btn-preset-export').addEventListener('click', () => {
        const all = readPresets();
        if (!Object.keys(all).length) { alert('No presets to export yet. Save one first.'); return; }
        downloadBlob(new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' }), `Field_Script_Postcard_presets_${Date.now()}.json`);
    });
    const file = document.getElementById('presetFile');
    document.getElementById('btn-preset-import').addEventListener('click', () => file.click());
    file.addEventListener('change', (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const imported = JSON.parse(reader.result);
                if (!imported || typeof imported !== 'object' || Array.isArray(imported)) throw new Error('not a presets file');
                const all = readPresets();
                let count = 0;
                for (const name of Object.keys(imported)) {
                    const p = imported[name];
                    if (!p || typeof p !== 'object' || !('seed' in p)) continue;
                    let finalName = name;
                    while (all[finalName]) finalName += ' (imported)';
                    all[finalName] = p;
                    count++;
                }
                writePresets(all);
                updatePresetDropdown();
                alert(`Imported ${count} preset(s).`);
            } catch (err) { alert('Could not import: the file is not a Field Script Postcard presets file.'); }
        };
        reader.readAsText(f);
        e.target.value = '';
    });
    updatePresetDropdown();
}

// --- p5 -----------------------------------------------------------------------------------------

function setup() {
    const c = createCanvas(Math.round(W * PX_PER_MM), Math.round(H * PX_PER_MM));   // regenerate() refits it
    c.parent('canvas-container');
    pixelDensity(1);
    noLoop();
    setupControls();
    regenerate(true);
    setLetterFont(lettering.font);
}

function draw() {}

function mousePressed() {
    if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) regenerate(true);
}
