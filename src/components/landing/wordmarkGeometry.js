// EXOVAULT drawn on a 200-unit cap height. The O is centred on (432, 100) and holds the vault dial.
export const DIAL = { x: 432, y: 100, outer: 104, hole: 56, door: 50 };

export const LETTERS = [
  { id: "E", x: 0, d: "M0 0H128V46H50V77H118V123H50V154H128V200H0Z" },
  { id: "X", x: 140, d: "M0 0H62L92 54L122 0H184L124 99L186 200H124L92 144L60 200H-2L60 99Z" },
  { id: "O", x: 0 },
  { id: "V", x: 540, d: "M0 0H56L92 122L128 0H184L118 200H66Z" },
  { id: "A", x: 672, d: "M66 0H118L184 200H128L117 164H67L56 200H0ZM92 78L79 122H105Z" },
  {
    id: "U",
    x: 864,
    d: "M0 0H50V116C50 141 62 155 82 155C102 155 114 141 114 116V0H164V118C164 171 132 204 82 204C32 204 0 171 0 118Z",
  },
  { id: "L", x: 1042, d: "M0 0H50V154H122V200H0Z" },
  { id: "T", x: 1126, d: "M0 0H154V46H102V200H52V46H0Z" },
];

/** One line on wide screens; EXO above VAULT on narrow ones, so the name always fills the width. */
export const LAYOUTS = {
  wide: { x: -16, y: -8, w: 1312, h: 216, second: "" },
  stacked: { x: -14, y: -8, w: 564, h: 378, second: "translate(0 222) scale(0.7243) translate(-540 0)" },
};
