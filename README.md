# Field Script · Postcard

A postcard edition of [Field Script](https://github.com/lukaszlysakowski/field-script) for the
Plotter Postcard Exchange (#ptpx): a letter no one can read. A 4 × 6 in card (or 5 × 7 in, which mails at the letter rate), plotted on both sides.

**Try it live:** [Ember Days Postcard](https://lukaszlysakowski.github.io/ember-days-postcard/) · [Field Script Postcard](https://lukaszlysakowski.github.io/field-script-postcard/)

- **Front:** a Field Script composition in its frame: recursive subdivision driven by a density
  wave, word-weight noise turning order into disorder within each "word", highways crossing the
  strata, and threads joining consecutive marks (black, red or off).
- **Back:** lines of the same writing (six on a 4 × 6, eight on a 5 × 7) in the message half, where a letter goes, with the
  colophon (seed and date) underneath. The address half, stamp corner and USPS barcode strip (the
  bottom 5/8 in, from the right edge across 4 3/4 in) stay clear.

Each side plots at actual size from the card's corner (*plot* or *serial plot*; the **Card** and
**Plotter** dropdowns set the Serial Plot panel's paper and machine): put the card at
the plotter's home corner against two tape stops, plot the front, flip it, plot the back. The two
sides don't need to line up with each other, so there is no registration step.

Files: `postcard.js` (card geometry and post zones), `script.js` (Field Script's generator in
millimetres on any grid of square cells), `lettering.js` + `fonts/`. Tests: `npm test`.
