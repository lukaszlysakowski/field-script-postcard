const test = require('node:test');
const assert = require('node:assert');
const pc = require('../postcard.js');

const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg}: ${a} vs ${b}`);

test('card is 6 x 4 in with the front frame 6 mm in', () => {
    near(pc.CARD.W, 152.4, 1e-9, 'W');
    near(pc.CARD.H, 101.6, 1e-9, 'H');
    near(pc.FRONT.x0, 6, 1e-9, 'x0'); near(pc.FRONT.y1, 95.6, 1e-9, 'y1');
});

test('back zones: message half allowed, address, barcode strip and edges not', () => {
    assert.ok(pc.allowedOnBack({ x: 20, y: 30 }));
    assert.ok(!pc.allowedOnBack({ x: 100, y: 30 }), 'address half');
    assert.ok(!pc.allowedOnBack({ x: 50, y: 95 }), 'barcode strip');
    assert.ok(pc.allowedOnBack({ x: 20, y: 95 }), 'left of the strip');
    assert.ok(!pc.allowedOnBack({ x: 1, y: 30 }), 'card edge');
});

test('the message box lies wholly in the allowed area, above the lettering', () => {
    const m = pc.MESSAGE;
    for (const p of [{ x: m.x0, y: m.y0 }, { x: m.x1, y: m.y0 }, { x: m.x0, y: m.y1 }, { x: m.x1, y: m.y1 }]) assert.ok(pc.allowedOnBack(p), JSON.stringify(p));
    assert.ok(m.y1 < pc.LETTER_BASE - 4, 'room for the colophon');
});

test('grid fits whole square cells into a box, centred', () => {
    const g = pc.squareGrid({ x0: 0, y0: 0, x1: 150, y1: 100 }, 4);
    assert.strictEqual(g.rows, 4);
    assert.strictEqual(g.cols, 6);
    near(g.size, 25, 1e-9, 'size');
    near(g.x0, 0, 1e-9, 'x0');
    const g2 = pc.squareGrid({ x0: 0, y0: 0, x1: 160, y1: 100 }, 4);
    near(g2.x0, 5, 1e-9, 'centred');
});

test('fitToBack keeps strokes wholly inside the allowed area', () => {
    const kept = pc.fitToBack([[{ x: 10, y: 10 }, { x: 20, y: 20 }], [{ x: 60, y: 10 }, { x: 90, y: 10 }]]);
    assert.strictEqual(kept.length, 1);
});

test('5 x 7 in card: zones measured from the right and bottom edges; back to 4 x 6', () => {
    assert.strictEqual(pc.setCardSize('5x7'), '5x7');
    near(pc.CARD.W, 177.8, 1e-9, 'W'); near(pc.CARD.H, 127, 1e-9, 'H');
    near(pc.FRONT.x1, 171.8, 1e-9, 'front x1');
    near(pc.BARCODE.left, 177.8 - 120.65, 1e-9, 'strip left'); near(pc.BARCODE.top, 127 - 15.875, 1e-9, 'strip top');
    near(pc.MESSAGE_RIGHT, 84.9, 1e-9, 'message half');
    assert.ok(!pc.allowedOnBack({ x: 100, y: 120 }), 'barcode strip');
    assert.ok(pc.allowedOnBack({ x: 80, y: 100 }), 'message half, lower');
    for (const k of ['x0', 'x1']) for (const y of [pc.MESSAGE.y0, pc.MESSAGE.y1]) assert.ok(pc.allowedOnBack({ x: pc.MESSAGE[k], y }));
    assert.strictEqual(pc.setCardSize('nope'), '4x6', 'unknown sizes fall back to 4 x 6');
    near(pc.CARD.W, 152.4, 1e-9, 'W again');
});
