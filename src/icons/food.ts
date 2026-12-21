/** A single wheat stalk. The bound sheaf reuses it at three angles. */
const stalk = `
<path fill="#764922" d="M3 19V13L0 10V8h1L0 7V4h2V2l2-2 2 3v1h2v3L7 8h1v2l-3 3v6z"/>
<path fill="#f3a819" d="M3 18v-6l-2-2V8l3 2 3-2v2l-3 3v5zM1 5l3 1 3-1v2L4 9 1 7zm2-1V2h2v3z"/>
<path fill="#ffe266" d="M1 5l2 1v2L1 7zm0 3 2 2v1l-2-1zm2-6h1v2H3zm2 5 2-2v2H5z"/>`;

const pail = `
<path fill="#452f2c" d="M2 7l4-2h10l4 2-2 14-4 2H8l-4-2z"/>
<path fill="#a55320" d="M3 8h16l-2 12-4 2H8l-3-2z"/>
<path fill="#e08a37" d="M4 10l5 2v9l-3-1zm7 2h3l-1 9h-2z"/>
<path fill="#ffc561" d="M5 10l2 1 1 9H7z"/>
<path fill="#69402c" d="M9 10h1v12H9zm6 0h1l-1 11h-1z"/>
<path fill="#3c4445" d="M3 12l5 1h6l5-1v2l-5 1H8l-5-1zm1 5 4 1h6l4-1v2l-4 1H8l-4-1z"/>
<path fill="#a2a19a" d="M4 12l5 1v1l-5-1zm1 5 4 1v1l-4-1z"/>`;

/** Food and drink. Gradations use discrete highlights rather than filters. */
export const food = {
  pigs: `
    <path fill="#693037" d="M2 8l2-4 4 2h3l4-2 1 3 4 1 2-1-2-2 1-1 2 2v3l-2 1 1 2v4l-2 2v3h-4v-3h-3v2H9v-2H8v3H4v-4l-3-2v-5l2-1z"/>
    <path fill="#c35a52" d="M3 7l1-2 4 2h4l3-2-1 4 4-1 2 2 1 5-2 2v3h-2v-3l-5-1v3h-2v-3l-3 1v3H5v-4l-3-2 1-4 2-1z"/>
    <path fill="#ed8672" d="M3 12l3-3-1-3 4 1 4-1-1 4 4-2 3 2 1 3-3 2-5-1-4 2-4-1z"/>
    <path fill="#ffb28e" d="M4 10l4-3h3l-2 2H7l-4 4zm10 0 2-2 3 2z"/>
    <path fill="#4a2d32" d="M5 10h1v2H5zm5 0h1v2h-1zM1 13l2-1h5l2 2-1 3H3l-2-2z"/>
    <path fill="#ffaca0" d="M2 13h6l1 2-1 1H3z"/>
    <path fill="#9e3e52" d="M4 14h1v2H4zm3 0h1v2H7z"/>`,
  grain: `
    <g transform="translate(2 3) rotate(-23 5 6)">${stalk}</g>
    <g transform="translate(14 3) rotate(23 3 6)">${stalk}</g>
    <g transform="translate(8 1)">${stalk}</g>
    <path fill="#783a22" d="M7 14h10v4l-2 1 2 3H7l2-3-2-1z"/>
    <path fill="#d75424" d="M8 15h8v2H8z"/>
    <path fill="#f7be35" d="M9 19h2v2H9zm4 0h1v2h-1zM8 15h3v1H8z"/>`,
  flour: `
    <path fill="#564033" d="M5 4l3-3 4 1 4-1 3 3-3 3 4 5 2 7-3 3H5l-3-3 1-6 5-6z"/>
    <path fill="#bf9568" d="M7 4l2-2 4 1 3-1 2 2-4 3 5 6 2 6-3 2H5l-2-2 2-7 4-5z"/>
    <path fill="#ebd5a5" d="M8 3h7l-2 3h-3zM4 19l1-7 5-5h3l5 7-1 4-6 2z"/>
    <path fill="#fff1d2" d="M5 14l5-6h2l-4 6v5H5zM8 4h3v2h-1z"/>
    <path fill="#8d4a25" d="M8 5h8v3H8zm3 7h3v1h-3zm1 1h1v5h-1zm-2 1h1v2h-1zm4 0h1v2h-1z"/>
    <path fill="#c16a2a" d="M8 6h5v1H8zM7 18h10v1H7z"/>`,
  fish: `
    <path fill="#213748" d="M1 18l3-6 5-4V5l6-1-1 2 3 1 2-3 4-3-1 5 1 5-5-2-4 6-3 1-3 5-1-2-5 1z"/>
    <path fill="#33738c" d="M2 18l3-6 6-4V6l3-1-2 2 6 1 3-5-1 4 2 3-5-2-3 6-4 1-2 4v-2l-4 2z"/>
    <path fill="#66c0bc" d="M3 16l2-4 6-4h5l-3 4-6 5z"/>
    <path fill="#d6e5c4" d="M2 18l4-3 4-1 6-5-3 5-4 2-5 3z"/>
    <path fill="#ffeed2" d="M4 14h3v3H4zm4-3h2v1H8zm5-2h2v1h-2z"/>
    <path fill="#1e3d4d" d="M5 14h2v2H5zm3-3 2 2v2H9zm3-1h1v1h-1z"/>
    <path fill="#ef8e4a" d="M9 16l4-2-4 4zM20 5l2-2-1 4z"/>`,
  ham: `
    <path fill="#57332a" d="M1 15l4-6 4-3h5l3-2V2l3-1 2 1 1 4-2 2h-2l-2 4-2 5-5 4-5 1-4-4z"/>
    <path fill="#f0d7a5" d="M14 8l4-4V2h3v2h1v2h-3l-4 5z"/>
    <path fill="#a43624" d="M2 14l4-5 4-3 4 1 3 3-2 5-5 5-5 1-3-4z"/>
    <path fill="#d8582c" d="M3 14l3-5 4-3 4 1 1 2-5 2-4 5z"/>
    <path fill="#ffaf56" d="M6 11l4-4h3l-5 3-1 2z"/>
    <path fill="#ffb592" d="M2 15l2-3h4l4 3v3l-3 3H5l-3-3z"/>
    <path fill="#df5347" d="M3 15l2-2h3l3 3-2 4H5l-2-2z"/>
    <path fill="#fff3bf" d="M5 16h3v3H5zM19 2h2v2h-2z"/>`,
  bread: `
    <path fill="#633820" d="M1 14l3-5 5-4 6-2 5 1 3 4-1 5-5 5-7 3H5l-4-3z"/>
    <path fill="#b85b21" d="M2 14l3-5 5-4 6-1 4 1 2 4-2 5-5 4-7 2-4-1-2-3z"/>
    <path fill="#e8902b" d="M2 14l4-6 7-4h4l4 4-2 4-6 5-8 1-3-2z"/>
    <path fill="#ffbc46" d="M3 13l4-5 6-4h4l3 3-3 3-8 5-6 1z"/>
    <path fill="#9d451b" d="M6 10l4 1 2 4-3-2-4-1zm4-3 4 2 1 3-3-2-4-1zm4-2 4 2v3l-2-3-4-1z"/>
    <path fill="#ffe085" d="M5 9h3l3 3-6-2zM9 7l2-1 4 3zm4-3h3l2 3zM3 14h3v2H3z"/>`,
  water:
    pail +
    `
    <path fill="#2c6589" d="M3 8l3-2h10l3 2-4 3H7z"/>
    <path fill="#43bdd2" d="M4 8l3-2h9l2 2-2 2H7z"/>
    <path fill="#e2fbf9" d="M5 8l4-2h3L8 9zm10 0h2v1h-2z"/>
    <path fill="#363845" d="M2 9V5l4-4h9l4 4v4h-1V6l-4-4H7L3 6v3z"/>
    <path fill="#384454" d="M8 1h6v2H8z"/>
    <path fill="#f3cc72" d="M8 1h4v1H8z"/>`,
  beer: `
    <path fill="#653921" d="M16 8h5l2 2v5l-4 4h-4v-3h3l2-2v-3h-4z"/>
    <path fill="#f7b037" d="M17 9h4l1 2v3l-4 4h-1l4-4v-4h-4z"/>
    <g transform="translate(1 0) scale(.87 .95)">${pail}</g>
    <path fill="#663a22" d="M1 6l2-3h3l1-2h5l2 2h3l2 3v4h-5V8h-3v4l-2 2-2-2V9H3z"/>
    <path fill="#f5c762" d="M2 6l2-2h3l1-2h4l2 2h3l1 2v3h-3l-2-2h-3v5H8V8H4z"/>
    <path fill="#fff3c8" d="M2 6l2-2h3l2-2h2l2 2h3l2 2-4 1-2-2-3 2v3H8V7H3z"/>
    <path fill="#fff" d="M4 4h2v2H4zm4-2h4v2H8z"/>`,
};
