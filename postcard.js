// Field Script Postcard — the card: 6 × 4 in, landscape, in millimetres. The front is framed 6 mm
// in. On the back, the message half (left) carries the writing and the colophon; the address
// half, stamp corner and USPS barcode strip (DMM 202.5.1.1: bottom 5/8 in, from the right edge
// across 4 3/4 in) stay clear.

(function (root) {
    const CARD = { W: 152.4, H: 101.6 };
    const FRONT = { x0: 6, y0: 6, x1: CARD.W - 6, y1: CARD.H - 6 };
    const MESSAGE_RIGHT = CARD.W / 2 - 4;
    const BARCODE = { left: CARD.W - 4.75 * 25.4, top: CARD.H - 0.625 * 25.4 };
    const EDGE = 2;
    const LETTER_BASE = BARCODE.top - 3;                       // the colophon's baseline
    const MESSAGE = { x0: 9, y0: 12, x1: MESSAGE_RIGHT - 3, y1: LETTER_BASE - 9 };

    function allowedOnBack(p) {
        if (p.x < EDGE || p.y < EDGE || p.y > CARD.H - EDGE || p.x > MESSAGE_RIGHT) return false;
        if (p.x > BARCODE.left - 1 && p.y > BARCODE.top - 1) return false;
        return true;
    }

    // Whole square cells, `rows` high, as many columns as fit, centred in the box.
    function squareGrid(box, rows) {
        const size = (box.y1 - box.y0) / rows;
        const cols = Math.max(1, Math.floor((box.x1 - box.x0) / size + 1e-9));
        const x0 = box.x0 + ((box.x1 - box.x0) - cols * size) / 2;
        return { x0, y0: box.y0, size, cols, rows };
    }

    function fitToBack(strokes) { return strokes.filter(st => st.every(allowedOnBack)); }

    const api = { CARD, FRONT, MESSAGE, MESSAGE_RIGHT, BARCODE, LETTER_BASE, allowedOnBack, squareGrid, fitToBack };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else Object.assign(root, api);
})(typeof window !== 'undefined' ? window : this);
