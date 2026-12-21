/** One log laid from the front left towards the back right. */
const log = `
<path fill="#422d26" d="M0 5l9-5h4l3 3v3l-9 6H2L0 10z"/>
<path fill="#9d5225" d="M2 5l8-4h3l2 3v1l-9 6H2z"/>
<path fill="#cc7833" d="M3 5l8-4 3 2-8 5z"/>
<path fill="#ec9a48" d="M4 5l7-4h2L6 6z"/>
<path fill="#6a3220" d="M6 9l8-5h1l-8 6zM8 5l4-2v1L8 6z"/>
<path fill="#e1a052" d="M1 6l2-1h2l2 2v3l-2 1H3L1 9z"/>
<path fill="#ffda88" d="M1 6l2-1h2l2 2v1H5l-1-2H2v3H1z"/>
<path fill="#9f582f" d="M3 7h2v2H3z"/>`;

const board = `
<path fill="#482c22" d="M0 8L14 0l6 2v4L6 14l-6-2z"/>
<path fill="#bd6329" d="M6 11l13-8v2L6 13z"/>
<path fill="#d08a3b" d="M1 9l4 2v2l-4-2z"/>
<path fill="#eda74c" d="M1 8l13-7 4 1-12 8z"/>
<path fill="#ffdb7b" d="M2 8l12-7h2L5 8h3l-2 2z"/>
<path fill="#c47d38" d="M9 6l5-3h1L10 6z"/>`;

const rock = `
<path fill="#33343d" d="M0 7l2-5 5-2 4 2 2 5-3 4H4z"/>
<path fill="#757782" d="M1 6l2-4 3-1 5 2 1 4-2 3H4z"/>
<path fill="#acaea8" d="M1 7l2-4 4-2 4 2-4 3-3 3z"/>
<path fill="#eee7d2" d="M2 5l1-2 4-2 4 2-5 1-3 3z"/>
<path fill="#4a505b" d="M5 9l3-3 2 4H5zm6-6 1 4-1 1-2-3z"/>`;

/** Two overlapping coal pieces have a cool blue ridge. */
const coal = `
<path fill="#151a25" d="M0 3l7-3 5 4-2 6-7 1-3-3z"/>
<path fill="#384054" d="M1 4l6-3 4 3-6 3-3 2z"/>
<path fill="#7188a2" d="M1 4l6-3 2 2-5 1-2 3z"/>
<path fill="#2a2b3f" d="M10 5L8 9 4 10l2-3z"/>`;

const coin = `
<path fill="#663915" d="M0 2l2-2h6l3 2v3L9 7H2L0 5z"/>
<path fill="#e88910" d="M1 2h9v2L8 6H3L1 5z"/>
<path fill="#ffd52a" d="M1 3l1-2h6l2 2-2 1H3z"/>
<path fill="#fff9ac" d="M1 2l2-1h4L4 2v2H2zm3 3h2v1H4z"/>
<path fill="#ac5515" d="M8 4h1v1H8zM4 2h3v1H4z"/>`;

/** Construction and metallurgy inventory art on the common 24 by 24 grid. */
export const materials = {
  logs: `
    <g transform="translate(2 7)">${log}</g>
    <g transform="translate(7 10)">${log}</g>
    <g transform="translate(5 2)">${log}</g>`,
  boards: `
    <g transform="translate(2 9)">${board}</g>
    <g transform="translate(1 5)">${board}</g>
    <g transform="translate(3 1)">${board}</g>`,
  stones: `
    <g transform="translate(6 3)">${rock}</g>
    <g transform="translate(11 10) scale(.94)">${rock}</g>
    <g transform="translate(1 11)">${rock}</g>`,
  coal: `
    <g transform="translate(8 3)">${coal}</g>
    <g transform="translate(1 9)">${coal}</g>
    <g transform="translate(11 11)">${coal}</g>`,
  ironOre: `
    <g transform="translate(1 8)">${rock}</g>
    <g transform="translate(10 10)">${rock}</g>
    <path fill="#492d28" d="M5 6l7-4 7 3 2 6-4 5-7-1-5-3z"/>
    <path fill="#b35029" d="M6 7l6-4 6 3 2 5-4 4-6-1-4-3z"/>
    <path fill="#e88037" d="M6 8l6-5 5 3-6 4-4 1zM4 14l3-2 2 2-2 3zm12 2h4l-2 2z"/>
    <path fill="#ffc273" d="M7 7l5-4 3 2-4 1-3 3zM4 14l3-2v2z"/>
    <path fill="#733d2f" d="M10 13l4-5 2 3-2 3zm8-5 2 4-3 2z"/>`,
  gold: `
    <path fill="#763c1b" d="M1 16l2-5 3-1 2-6 6-2 5 3 1 4 3 3-1 6-5 3H8l-6-2z"/>
    <path fill="#d57e04" d="M2 16l2-4 3-1 2-6 5-2 4 3 1 4 3 2-1 5-5 3H8l-5-2z"/>
    <path fill="#ffbc0a" d="M3 16l2-4 4 2-2-4 2-5 5-2 4 3-5 4v4l6-4 3 3-6 2-2 4-3-1-1-3-4 3z"/>
    <path fill="#ffe750" d="M4 12l4 1-5 3zM8 9l2-4 4-2 4 4-5-1-3 5zm5 5 6-4 1 2-5 2-2 3z"/>
    <path fill="#fffbb4" d="M10 5h4v1h-2v3h-2zM5 13h2v1H5zM17 12h2v1h-2z"/>
    <path fill="#ac5604" d="M7 18l3-3 1 4H7zm6-8 4-3v2l-4 4z"/>`,
  iron: `
    <path fill="#28323f" d="M1 15l3-6 11-6 6 3 2 7-13 8-9-3z"/>
    <path fill="#526172" d="M2 16l3-6 10-6 5 3 2 6-12 7-8-3z"/>
    <path fill="#95a7b2" d="M5 10l10-6 5 3-11 6-1 5-6-1zM14 11l6-4 2 5-4 3z"/>
    <path fill="#e2ece9" d="M4 10l11-6 5 3-9 5z"/>
    <path fill="#fff" d="M4 10l11-6-5 5 4 1-3 2zM4 12h1v3H3z"/>
    <path fill="#405163" d="M10 13l4-2-4 7h-1zm8-1 2-3 1 3-2 2z"/>`,
  coins: `
    <g transform="translate(10 11)">${coin}</g>
    <g transform="translate(10 8)">${coin}</g>
    <g transform="translate(10 5)">${coin}</g>
    <g transform="translate(10 2)">${coin}</g>
    <g transform="translate(2 14)">${coin}</g>
    <g transform="translate(2 11)">${coin}</g>
    <g transform="translate(2 8)">${coin}</g>
    <g transform="translate(12 15)">${coin}</g>`,
};
