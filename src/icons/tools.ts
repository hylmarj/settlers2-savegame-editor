/** A common hardwood shaft, running from the grip to the head. */
const shaft = `
<path fill="#482c22" d="M1 20L17 4l3 3L4 23H2z"/>
<path fill="#b46a2e" d="M2 20L17 5l2 2L4 22H3z"/>
<path fill="#edb350" d="M3 19L16 6l1 1L4 20z"/>`;

const grip = `
<path fill="#40281f" d="M1 19l4-4 4 4-4 4H2z"/>
<path fill="#b55f2c" d="M2 19l3-3 3 3-3 3H3z"/>
<path fill="#eba84d" d="M2 19l3-3 1 1-3 3z"/>`;

/** Tools share a warm wood palette against cool steel cutting edges. */
export const tools = {
  tongs: `
    <path fill="#25313c" d="M1 19l10-9 1-6 6-3h3l-5 5v2l2 1 5-4v4l-3 4-6 1-6 9H5l4-9-6 8z"/>
    <path fill="#6d8491" d="M2 19l11-9V5l6-3-4 4v3l3 1 4-3-3 5-6 1-6 9H6l6-11-9 9z"/>
    <path fill="#b2c7cb" d="M13 5l5-3-4 4v4l-2 2-1-2zM3 18l7-7 1 1-8 7zM14 11l6-1-2 2z"/>
    <path fill="#283444" d="M10 10l2-2 3 1 1 3-2 2-3-1z"/>
    <path fill="#e2aa54" d="M12 10h2v2h-2z"/>`,
  axes:
    shaft +
    `
    <path fill="#202c39" d="M7 6l6-5 7 6 1 4 2 2-1 6-4 2-9-9 2-2z"/>
    <path fill="#697e8b" d="M9 6l4-4 6 6 1 4 2 2-1 4-3 2-8-8 2-2z"/>
    <path fill="#99afba" d="M9 6l4-4 6 6-4 3-2 4-3-3 2-2z"/>
    <path fill="#e7f2eb" d="M9 6l4-4 1 1-4 4zm2 6 2-2 3 6 3 3-1 1z"/>
    <path fill="#435466" d="M14 5l3 2-4 3-2-2zM16 12l4-2v3l-3 3z"/>`,
  saws: `
    <path fill="#24313e" d="M1 15L19 1l4 4-3 2v3l-3-1v3h-3v3h-3v3H8v3l-4 1-3-3z"/>
    <path fill="#7b93a3" d="M2 15L19 2l3 3-3 1v2l-3-1v4h-3v3h-3v3H7v2z"/>
    <path fill="#c6d6d6" d="M3 15L19 2l2 2L7 18z"/>
    <path fill="#fff" d="M6 13L19 2l1 1L7 13z"/>
    <path fill="#422a22" d="M1 15l4-4 7 7-5 5H3l-2-2z"/>
    <path fill="#bf6628" d="M2 15l3-3 6 6-5 4H3l-1-2z"/>
    <path fill="#f3a342" d="M2 16l3-4 2 3-3 3v3H2z"/>
    <path fill="#522b22" d="M4 17l2-2 2 3-2 2H4z"/>`,
  pickaxes:
    shaft +
    `
    <path fill="#303340" d="M1 5l6-3 7 1 3-2 4 4-2 3 3 5 1 7-2 3-3-8-8-8z"/>
    <path fill="#738598" d="M3 5l5-2 6 1 3-2 3 3-2 3 3 6 1 6-4-7-8-7z"/>
    <path fill="#a5bec7" d="M3 5l5-2 6 1 2 3 4 4 1 5-4-5-7-5z"/>
    <path fill="#eef9ea" d="M3 5l5-2 6 1-1 1-4-1zm15 4 2 2 1 5z"/>
    <path fill="#4a5162" d="M12 6l4-2 3 3-4 3z"/>
    <path fill="#dc8d3b" d="M15 5l2-3 3 3-3 2z"/>`,
  hammers:
    shaft +
    `
    <path fill="#29313a" d="M6 7l6-6h3l8 9v3l-6 6-3-2-1-3-6-4z"/>
    <path fill="#596b7b" d="M7 7l5-5h3l7 8v3l-5 5-2-2-1-3-6-4z"/>
    <path fill="#92a9b5" d="M7 7l5-5 6 6-4 5zm9 7 5-5 1 4-5 4z"/>
    <path fill="#dbe1da" d="M7 7l5-5h2l-5 6zm8 6 5-5 1 1-5 5z"/>
    <path fill="#3c4653" d="M11 8l3-3 3 3-3 3z"/>`,
  shovels:
    shaft +
    `
    <path fill="#36281e" d="M1 18l4-4 4 1 1 3-4 5H3l-2-2z"/>
    <path fill="#c67932" d="M2 18l3-3 3 1 1 2-4 4H3l-1-2z"/>
    <path fill="#59402a" d="M3 19l3-3 1 2-2 3z"/>
    <path fill="#26313c" d="M8 7l4-4 6-2h5v5l-2 5-4 5-3-3-3 1-1-2 2-2z"/>
    <path fill="#788996" d="M9 7l4-4 9-1-1 7-4 6-3-3-3 1 2-3z"/>
    <path fill="#bed0d1" d="M9 7l5-4 8-1-7 8-2 1z"/>
    <path fill="#ecf1e7" d="M9 7l5-4 8-1-4 2h-4l-4 4z"/>
    <path fill="#485768" d="M13 11l6-6-3 5-4 3z"/>`,
  crucibles: `
    <path fill="#38272b" d="M1 5l8-3h7l7 3v3l-3 2-3 10-4 2H8l-4-3z"/>
    <path fill="#8d4a36" d="M2 7h20l-3 3-3 9-4 2H8l-3-3z"/>
    <path fill="#c17449" d="M3 8l8 1-1 11-4-1z"/>
    <path fill="#f0af58" d="M4 10l3 1 1 8-2-2z"/>
    <path fill="#553535" d="M2 6l6-3h8l6 3-3 3-7 2-8-1zM13 13l4-1-3 7z"/>
    <path fill="#fc9425" d="M3 6l5-2h8l5 2-5 2-6 1-5-1z"/>
    <path fill="#ffe574" d="M5 6h4l3-2 5 2-4 2H6z"/>
    <path fill="#fff" d="M8 5h4v1H8z"/>`,
  rods: `
    <path fill="none" stroke="#243842" d="M4 20Q5 1 18 2v14"/>
    <path fill="#522e23" d="M1 22l3-11 5-7 6-3h5v2h-5l-5 3-3 7-2 10z"/>
    <path fill="#d58a32" d="M2 21l3-10 5-7 6-2-5 3-5 7-2 10z"/>
    <path fill="#f6c461" d="M4 16l1-5 5-7-4 8z"/>
    <path fill="#843221" d="M16 11l2-3 2 3-1 2h-2z"/>
    <path fill="#e34b20" d="M17 10h2v2h-2z"/>
    <path fill="#30495d" d="M17 14h2v5l-3 3h-3l-2-3v-4l4 4-2-1 1 2h2l1-1z"/>
    <path fill="#2f4757" d="M4 18l1-4 3-1 2 2v3l-3 1z"/>
    <path fill="#b6d2cf" d="M6 15h2v2H6z"/>`,
  scythes: `
    <path fill="#4e2f24" d="M1 20l5-6 4-1 4-5 2-7h4l-3 9-5 6-5 1-4 6zM9 11l2-2 3 4-2 2z"/>
    <path fill="#c38037" d="M2 20l4-5 5-1 4-6 2-6h2l-3 8-5 5-4 1-4 5z"/>
    <path fill="#243343" d="M1 10l4-6 5-2h9l4 3-2 4-8-2-6 1-6 6z"/>
    <path fill="#70889b" d="M2 10l4-5 4-2h9l3 2-1 3-7-2H8z"/>
    <path fill="#c0d7d9" d="M2 11l4-6 6-1 6 1 1 2-6-1-6 1z"/>
    <path fill="#effbf6" d="M2 11l5-5 4-1-4 2zM18 5h3v1h-3z"/>`,
  cleavers:
    grip +
    `
    <path fill="#25313b" d="M4 15L18 1l5 6v3l-6 7-5 3-4-3-2 1z"/>
    <path fill="#778b98" d="M5 15L18 2l4 6-1 3-5 6-4 2-4-3-2 1z"/>
    <path fill="#adc4ca" d="M6 14L18 2l3 5-11 9z"/>
    <path fill="#ecf2e7" d="M11 18l5-3 6-8-1 4-5 6-4 2zM7 13l8-8-4 6z"/>
    <path fill="#23323b" d="M17 5h2v2h-2z"/>`,
  rollingPins: `
    <path fill="#603420" d="M1 20l4-4-1-3 9-9 3 1 4-4 3 2-4 5 1 3-9 9-3-1-4 4z"/>
    <path fill="#ad5426" d="M2 20l4-4L21 2l1 1-4 5 1 3-8 8-4-1-3 4z"/>
    <path fill="#e09745" d="M5 13l8-8 3 1 2 4-8 8-4-2z"/>
    <path fill="#ffcc72" d="M5 13l8-8 2 1-8 9zM3 20l3-3 1 1-3 3zM17 5l3-3 1 1-3 3z"/>
    <path fill="#fff1b1" d="M6 12l6-6-4 6z"/>
    <path fill="#c8772c" d="M8 16l8-8 1 2-7 7z"/>`,
};
