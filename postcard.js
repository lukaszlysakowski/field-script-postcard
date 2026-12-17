// Field Script Postcard — the card: 6 × 4 or 7 × 5 in, landscape, in millimetres. The front is framed 6 mm
// in. On the back, the message half (left) carries the writing and the colophon; the address
// half, stamp corner and USPS barcode strip (DMM 202.5.1.1: bottom 5/8 in, from the right edge
// across 4 3/4 in) stay clear.

(function (root) {
    const IN = 25.4;
    // Card sizes, landscape, in mm. 4 × 6 in is a postcard; 5 × 7 in mails at the letter rate but
    // keeps the same barcode strip, so the back's zones are measured from the right and bottom edges.
    const CARD_SIZES = { '4x6': { W: 152.4, H: 101.6 }, '5x7': { W: 177.8, H: 127 } };
    const CARD = {}, FRONT = {}, MESSAGE = {}, BARCODE = {};
    const EDGE = 2;
    let MESSAGE_RIGHT, LETTER_BASE, cardSize;

    // Lay the card out at one of CARD_SIZES. The objects change in place; the two numbers are
    // re-exported, so read them after calling this.
    function setCardSize(key) {
        cardSize = CARD_SIZES[key] ? key : '4x6';
        Object.assign(CARD, CARD_SIZES[cardSize]);
        Object.assign(FRONT, { x0: 6, y0: 6, x1: CARD.W - 6, y1: CARD.H - 6 });
        MESSAGE_RIGHT = CARD.W / 2 - 4;
        Object.assign(BARCODE, { left: CARD.W - 4.75 * IN, top: CARD.H - 0.625 * IN });
        LETTER_BASE = BARCODE.top - 3;                         // the colophon's baseline
        Object.assign(MESSAGE, { x0: 9, y0: 12, x1: MESSAGE_RIGHT - 3, y1: LETTER_BASE - 9 });
        Object.assign(api, { MESSAGE_RIGHT, LETTER_BASE, cardSize });
        if (!(typeof module !== 'undefined' && module.exports)) Object.assign(root, { MESSAGE_RIGHT, LETTER_BASE, cardSize });
        return cardSize;
    }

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

    const api = { CARD_SIZES, CARD, FRONT, MESSAGE, BARCODE, setCardSize, allowedOnBack, squareGrid, fitToBack };
    setCardSize('4x6');
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else Object.assign(root, api);
})(typeof window !== 'undefined' ? window : this);
