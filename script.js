// Field Script Postcard — the writing. Field Script's generator (recursive subdivision driven by a
// density wave, word-weight noise giving order → disorder within each "word", highways crossing the
// strata, threads joining consecutive marks), ported from a square canvas in pixels to any grid of
// square cells in millimetres. Uses p5's seeded random() and noise().

const DENSITY_OPTIONS = [
    { name: 'Light',  maxLines: 1, skipChance: 0.40 },
    { name: 'Medium', maxLines: 2, skipChance: 0.20 },
    { name: 'Dense',  maxLines: 4, skipChance: 0.05 }
];
const DEPTH_OPTIONS = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 30, 40, 60, 100];
const WAVE_OPTIONS = [
    { name: 'None',   freqMin: 0,   freqMax: 0 },
    { name: 'Sparse', freqMin: 0.8, freqMax: 1.5 },
    { name: 'Medium', freqMin: 1.5, freqMax: 3 },
    { name: 'Busy',   freqMin: 3,   freqMax: 5 }
];
const WAVE_ANGLES = ['Diagonal', 'Horizontal', 'Vertical', 'Radial', 'Square', 'Chaotic'];
const GROWTH_OPTIONS = ['Serpentine', 'Radial', 'Spiral'];
const BEZIER_STEPS = 10;

// grid: { x0, y0, size, cols, rows } in mm. o: { density, depth, wave, waveAngle, invert, growth,
// bezier, crosshatch, highways, skipSparse, wobble, wordGap? } (indices / booleans as in Field Script;
// wordGap: word-weight below which a cell is a space, default 0.12).
// Returns { marks: [{ pts, highway, density }], threads: [[p, q]] } in mm.
function generateScript(grid, o) {
    // Field Script's reference: a canvas whose inner frame (92%) holds 4 × 4 root cells, ~850 px.
    const cs = grid.size * 4 / 0.92;
    const PX = 850 / cs;                       // reference pixels per mm, for the noise scales
    const X0 = grid.x0, Y0 = grid.y0, GW = grid.cols * grid.size, GH = grid.rows * grid.size;
    const cells = [];
    const density = DENSITY_OPTIONS[o.density], wave = WAVE_OPTIONS[o.wave], maxDepth = DEPTH_OPTIONS[o.depth];
    const growthCenter = { x: X0 + GW / 2 + random(-GW * 0.1, GW * 0.1), y: Y0 + GH / 2 + random(-GH * 0.1, GH * 0.1) };
    const waveFreq = random(wave.freqMin, wave.freqMax);
    const phaseOffset = random(TWO_PI);
    const noiseScale = random(3, 8);
    const noiseOffset = random(1000);
    const wordNoiseOffset = random(500);

    function densityAt(x, y) {
        const lx = x - X0, ly = y - Y0, cx = GW / 2, cy = GH / 2;
        let d;
        if (o.waveAngle === 5) {
            d = noise(noiseOffset + lx * noiseScale / cs, noiseOffset + ly * noiseScale / cs);
            if (waveFreq > 0) d = pow(d, map(waveFreq, 0, 5, 2, 0.5));
        } else {
            let t;
            if (o.waveAngle === 0) t = (lx + ly) / (cs * 2);
            else if (o.waveAngle === 1) t = lx / cs;
            else if (o.waveAngle === 2) t = ly / cs;
            else if (o.waveAngle === 3) t = dist(lx, ly, cx, cy) / (cs * 0.7);
            else t = max(abs(lx - cx), abs(ly - cy)) / (cs * 0.5);
            d = waveFreq === 0 ? 1 : (sin(t * TWO_PI * waveFreq + phaseOffset) + 1) / 2;
        }
        return o.invert ? 1 - d : d;
    }

    function wordWeight(x, y) {
        const px = x * PX, py = y * PX;
        const coarse = noise(px * 0.008 + wordNoiseOffset, py * 0.003 + wordNoiseOffset + 50);
        const fine = noise(px * 0.025 + wordNoiseOffset + 100, py * 0.006 + wordNoiseOffset + 150);
        return coarse * 0.7 + fine * 0.3;
    }

    function subdivide(x, y, size, depth) {
        const mx = x + size / 2, my = y + size / 2;
        const d = densityAt(mx, my);
        if (depth < maxDepth && size > cs / 64 && random() < d * 0.85) {
            const h = size / 2;
            const w = size * 0.08 * noise(x * PX * 0.01, y * PX * 0.01, depth * 0.5);
            const sx = constrain(h + w * (random() > 0.5 ? 1 : -1), h * 0.65, h * 1.35);
            const sy = constrain(h + w * (random() > 0.5 ? 1 : -1), h * 0.65, h * 1.35);
            subdivide(x, y, sx, depth + 1);
            subdivide(x + sx, y, size - sx, depth + 1);
            subdivide(x, y + sy, sx, depth + 1);
            subdivide(x + sx, y + sy, size - sx, depth + 1);
        } else {
            cells.push({ x, y, size, depth, density: d, distFromCenter: dist(mx, my, growthCenter.x, growthCenter.y) });
        }
    }

    function bezierPts(x1, y1, cx1, cy1, cx2, cy2, x2, y2) {
        const pts = [];
        for (let k = 0; k <= BEZIER_STEPS; k++) {
            const t = k / BEZIER_STEPS, a = (1 - t) ** 3, b = 3 * t * (1 - t) ** 2, c = 3 * t * t * (1 - t), e = t ** 3;
            pts.push({ x: a * x1 + b * cx1 + c * cx2 + e * x2, y: a * y1 + b * cy1 + c * cy2 + e * y2 });
        }
        return pts;
    }

    function glyphs(cell) {
        const s = cell.size, xo = cell.x, yo = cell.y, m = s * 0.12, cx = xo + s / 2, cy = yo + s / 2;
        const angle = atan2(growthCenter.y - cy, growthCenter.x - cx);
        const nz = noise(cx * PX * 0.005, cy * PX * 0.005);
        const tb = constrain(s * 0.1 * sin(angle + nz * 0.4 - 0.2), -s * 0.2, s * 0.2);
        const sizeRatio = s / (cs / 16);
        const maxStrokes = max(1, floor(density.maxLines / max(1, sizeRatio)));
        const n = max(1, floor(random(1, maxStrokes + 1) * cell.density * cell.wordWeight));
        const out = [];
        const push = pts => out.push({ pts, density: cell.density });

        if (o.bezier) {
            const baseType = floor(noise(cx * PX * 0.006, cy * PX * 0.006) * 8);
            for (let a = 0; a < n; a++) {
                const gt = (baseType + a) % 8;
                let x1, y1, cx1, cy1, cx2, cy2, x2, y2;
                if (gt === 0) {
                    x1 = xo + random(m * 1.2, s - m * 1.2); y1 = yo + m;
                    x2 = constrain(x1 + random(-s * 0.15, s * 0.15) + tb * 0.5, xo + m, xo + s - m); y2 = yo + s - m;
                    cx1 = constrain(x1 + tb * 0.3 + random(-s * 0.15, s * 0.15), xo + m * 0.5, xo + s - m * 0.5); cy1 = yo + s * 0.30;
                    cx2 = constrain(x2 - tb * 0.3 + random(-s * 0.15, s * 0.15), xo + m * 0.5, xo + s - m * 0.5); cy2 = yo + s * 0.70;
                } else if (gt === 1) {
                    x1 = xo + random(m, s - m); y1 = yo + m;
                    x2 = xo + s * (x1 < cx ? 0.78 : 0.22); y2 = yo + s - m * 0.6;
                    cx1 = constrain(x1 + tb * 0.2, xo + m, xo + s - m); cy1 = yo + s * 0.35;
                    cx2 = constrain(x2 + (x1 < cx ? s * 0.18 : -s * 0.18), xo + m, xo + s - m); cy2 = yo + s * 0.65;
                } else if (gt === 2) {
                    x1 = xo + random(m, s * 0.45); y1 = yo + s * 0.55 + random(0, s * 0.18);
                    x2 = xo + random(s * 0.55, s - m); y2 = y1 + random(-s * 0.08, s * 0.08);
                    cx1 = constrain(x1 + (x2 - x1) * 0.25 + tb * 0.2, xo + m, xo + s - m); cy1 = yo + m * 0.8;
                    cx2 = constrain(x2 - (x2 - x1) * 0.25 - tb * 0.2, xo + m, xo + s - m); cy2 = yo + m * 0.8;
                } else if (gt === 3) {
                    x1 = xo + random(m, s - m); y1 = yo + m; x2 = xo + random(m, s - m); y2 = yo + s - m;
                    cx1 = constrain(xo + s * 0.82 + tb * 0.25, xo + m, xo + s - m); cy1 = yo + s * 0.22;
                    cx2 = constrain(xo + s * 0.18 - tb * 0.25, xo + m, xo + s - m); cy2 = yo + s * 0.78;
                } else if (gt === 4 || gt === 5) {
                    const rr = gt === 4 ? cos(angle) > 0 : cos(angle) <= 0;
                    x1 = xo + (rr ? m * 1.5 : s - m * 1.5); y1 = yo + s * 0.22; x2 = x1; y2 = yo + s * 0.78;
                    const ax = rr ? xo + s * 0.88 : xo + s * 0.12;
                    cx1 = ax; cy1 = yo + m * 0.9; cx2 = ax; cy2 = yo + s - m * 0.9;
                } else if (gt === 6) {
                    x1 = xo + s * 0.5; y1 = yo + m; x2 = x1 + random(-s * 0.06, s * 0.06); y2 = yo + m + random(s * 0.02, s * 0.1);
                    cx1 = constrain(xo + s * 0.88 + tb * 0.15, xo + m, xo + s - m); cy1 = yo + s * 0.22;
                    cx2 = constrain(xo + s * 0.12 - tb * 0.15, xo + m, xo + s - m); cy2 = yo + s * 0.72;
                } else {
                    x1 = xo + m; y1 = yo + m; x2 = xo + s - m; y2 = yo + s - m;
                    cx1 = constrain(xo + s * 0.65 + tb * 0.25, xo + m, xo + s - m); cy1 = yo + s * 0.10;
                    cx2 = constrain(xo + s * 0.10 - tb * 0.25, xo + m, xo + s - m); cy2 = yo + s * 0.78;
                }
                random(0.35, 1.7);   // Field Script drew a stroke weight here; kept so seeds line up
                push(bezierPts(x1, y1, cx1, cy1, cx2, cy2, x2, y2));
            }
        } else {
            // Schotter: word-centre cells get ordered vertical marks, word edges scatter and rotate.
            const disorder = 1.0 - cell.wordWeight;
            const maxAngle = HALF_PI * 0.65;
            const leanBase = s * 0.12 * sin(angle + nz * 0.4 - 0.2) * cell.wordWeight;
            for (let a = 0; a < n; a++) {
                const randAngle = random(-maxAngle, maxAngle) * disorder;
                const heightFrac = 0.5 + cell.wordWeight * 0.45 + random(-0.12, 0.12) * disorder;
                const lineLen = s * constrain(heightFrac, 0.2, 0.95);
                const spread = m * 1.2 + (s - m * 2.4) * (disorder * random() + (1 - disorder) * (a / max(1, n - 1)));
                const midX = xo + spread + leanBase * noise(a * 0.3, cx * PX * 0.01);
                const midY = yo + s * 0.5 + random(-s * 0.06, s * 0.06) * disorder;
                const x1 = midX + sin(randAngle) * lineLen * 0.5, y1 = midY - cos(randAngle) * lineLen * 0.5;
                const x2 = midX - sin(randAngle) * lineLen * 0.5, y2 = midY + cos(randAngle) * lineLen * 0.5;
                random(0.35, 1.5);
                push(a % 2 === 0 ? [{ x: x1, y: y1 }, { x: x2, y: y2 }] : [{ x: x2, y: y2 }, { x: x1, y: y1 }]);
            }
        }
        if (o.crosshatch && cell.depth >= 3) {
            const cross = max(1, floor(n * 0.5));
            for (let a = 0; a < cross; a++) {
                const y1 = yo + random(m, s - m), y2 = yo + random(m, s - m), x1 = xo + m, x2 = xo + s - m;
                random(0.3, 1.4);
                push(a % 2 === 0 ? [{ x: x1, y: y1 }, { x: x2, y: y2 }] : [{ x: x2, y: y2 }, { x: x1, y: y1 }]);
            }
        }
        return out;
    }

    function highways() {
        if (!o.highways) return [];
        const out = [];
        const count = floor(random(4, 9) * Math.max(1, grid.cols / 4) * (grid.rows / 4));
        for (let h = 0; h < count; h++) {
            const hx = X0 + random(GW * 0.04, GW * 0.96);
            const column = cells.filter(c => { const tol = c.size * 0.15; return hx >= c.x - tol && hx <= c.x + c.size + tol && c.density >= 0.20; });
            if (column.length < 2) continue;
            column.sort((a, b) => a.y - b.y);
            const groups = [];
            let cur = [column[0]];
            for (let i = 1; i < column.length; i++) {
                const gap = column[i].y - (column[i - 1].y + column[i - 1].size);
                if (gap < cs * 0.04) cur.push(column[i]);
                else { if (cur.length >= 2) groups.push(cur); cur = [column[i]]; }
            }
            if (cur.length >= 2) groups.push(cur);
            for (const g of groups) {
                const y1 = g[0].y, y2 = g[g.length - 1].y + g[g.length - 1].size, midY = (y1 + y2) / 2;
                const angle = atan2(growthCenter.y - midY, growthCenter.x - hx);
                const span = y2 - y1;
                const lean = span * 0.055 * sin(angle + noise(hx * PX * 0.005, midY * PX * 0.005) * 0.4);
                const jit = span * 0.008;
                const x1 = hx + lean * 0.5 + random(-jit, jit), x2 = hx - lean * 0.5 + random(-jit, jit);
                const avg = g.reduce((s, c) => s + c.density, 0) / g.length;
                random(0.7, 1.0);
                out.push({ pts: [{ x: x1, y: y1 }, { x: x2, y: y2 }], highway: true, density: avg });
            }
        }
        return out;
    }

    for (let r = 0; r < grid.rows; r++) for (let c = 0; c < grid.cols; c++) subdivide(X0 + c * grid.size, Y0 + r * grid.size, grid.size, 0);

    if (o.growth === 0) {
        const rowH = cs / 36;
        cells.sort((a, b) => {
            const rA = floor((a.y + a.size * 0.5) / rowH), rB = floor((b.y + b.size * 0.5) / rowH);
            return rA !== rB ? rA - rB : (a.x + a.size * 0.5) - (b.x + b.size * 0.5);
        });
    } else if (o.growth === 1) {
        cells.sort((a, b) => a.distFromCenter - b.distFromCenter);
    } else {
        const band = cs * 0.08;
        cells.sort((a, b) => {
            const angA = atan2(a.y + a.size / 2 - growthCenter.y, a.x + a.size / 2 - growthCenter.x);
            const angB = atan2(b.y + b.size / 2 - growthCenter.y, b.x + b.size / 2 - growthCenter.x);
            const bA = floor(a.distFromCenter / band), bB = floor(b.distFromCenter / band);
            if (bA !== bB) return bA - bB;
            return bA % 2 === 0 ? angA - angB : angB - angA;
        });
    }

    const field = [];
    for (const cell of cells) {
        if (random() < density.skipChance) continue;
        const sizeRatio = cell.size / (cs / 16);
        if (cell.density < 0.35 * max(1, sizeRatio * 0.55)) continue;
        const ww = wordWeight(cell.x + cell.size / 2, cell.y + cell.size / 2);
        if (ww < (o.wordGap || 0.12)) continue;
        cell.wordWeight = ww;
        field.push(...glyphs(cell));
    }

    // wobble: Field Script's ±4 px hand tremor, in mm
    const wob = (p, sd) => !o.wobble ? p : {
        x: p.x + (noise(p.x * PX * 0.01, p.y * PX * 0.01, sd) - 0.5) * 8 / PX,
        y: p.y + (noise(p.x * PX * 0.01 + 100, p.y * PX * 0.01 + 100, sd) - 0.5) * 8 / PX
    };
    const marks = [...highways(), ...field].map((mk, i) => ({ ...mk, pts: mk.pts.map((p, k) => wob(p, i * 0.1 + k * 0.05)) }));

    const threads = [];
    for (let i = 0; i < marks.length - 1; i++) {
        const a = marks[i], b = marks[i + 1];
        if (a.highway || b.highway) continue;
        if (o.skipSparse && (a.density + b.density) / 2 <= 0.5) continue;
        threads.push([a.pts[a.pts.length - 1], b.pts[0]]);
    }
    return { marks, threads };
}
