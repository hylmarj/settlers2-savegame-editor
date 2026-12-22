import { svgImage } from './vector';

/** Reusable scenery. Anchors are at the base of each object. */
const scenery = `
<defs>
  <g id="fir">
    <path fill="#24443a" d="M-1 0v-5l-7 1 4-7h-3l4-6h-2l5-12 5 12H3l4 6H4l4 7-6-1v5z"/>
    <path fill="#83502c" d="M0-9h1v9H0z"/>
    <path fill="#2c6550" d="M0-27l4 9-2-1 3 6-2-1 3 7-6-2-6 2 3-7-2 1 3-6-2 1z"/>
    <path fill="#3c8b53" d="M0-27l-3 8 2-1-4 7 3-1-4 7 5-2 1-3 2 1-2-5 2 1-2-5 2 1z"/>
    <path fill="#79b44a" d="M0-27v6l-3 2zM-1-19v3l-4 3zM-2-13v3l-4 3z"/>
  </g>
  <g id="rock">
    <path fill="#424c49" d="M-5-1l2-4 4-2 4 3v3L2 0h-6z"/>
    <path fill="#939997" d="M-4-2l2-3 3-1 3 2-2 3h-5z"/>
    <path fill="#e1daba" d="M-4-2l2-3 3-1 2 2-4 1-1 2z"/>
  </g>
  <g id="bush">
    <path fill="#2e5a36" d="M-7-2v-3h2v-2h3v-2h5v3h3v2h2v3L2 0z"/>
    <path fill="#579239" d="M-7-3v-2h3v-2h3v-2h3v3h3v2l-4 2h-4z"/>
    <path fill="#a2c948" d="M-4-5v-2h4v-1h2v2H0v1zm-2 2v-1h2v1z"/>
    <path fill="#cad75b" d="M1-4h2v1H1z"/>
  </g>
  <g id="flowers">
    <path fill="#528143" d="M-3-3l2 1v-3l2 4 2-3-1 4h-5z"/>
    <path fill="#f3ce48" d="M-3-4h2v1h-2zM1-2h2v1H1z"/>
    <path fill="#fff3ba" d="M0-5h1v2H0zM3-4h2v1H3z"/>
  </g>
  <g id="tuft">
    <path fill="#609039" d="M-4-2l3 1v-3l2 3 3-2-2 3h-4z"/>
    <path fill="#d2df64" d="M-4-4l2 2v-2l2 3h-2z"/>
  </g>
  <g id="brick">
    <path fill="#afaa9b" d="M0 0h4v2H0zm3 3h3v1H3z"/>
    <path fill="#998b7c" d="M5 0h2v1H5z"/>
    <path fill="#ffebbc" d="M0 2h4v1H0z"/>
  </g>
  <g id="slit">
    <path fill="#fff2c7" d="M-2 1v-7l2-2 2 2v7z"/>
    <path fill="#72584a" d="M-2 0v-6l2-2 2 2v1H0v5z"/>
    <path fill="#2c3336" d="M-1 0v-6l1-1 1 1v6z"/>
  </g>
  <g id="pennant">
    <path fill="#352f32" d="M0 0v-21h1V0z"/>
    <path fill="#cc8821" d="M-1-21h3v3h-3z"/>
    <path fill="#ffe67d" d="M-1-21h2v1h-2z"/>
    <path fill="#153c77" d="M1-18l7-1 7 2 7-1-4 4 4 3-7 2-7-2-7 1z"/>
    <path fill="#1260b5" d="M1-18l7-1 7 2 6-1-4 4 3 2-5 1-7-2-7 1z"/>
    <path fill="#36a4e7" d="M1-18l7-1 7 2 5-1-1 2-4 1-7-2-7 1z"/>
    <path fill="#f8d45a" d="M5-15h1v-2h1v2h2v1H7v2H6v-2H5z"/>
  </g>
  <g id="tower">
    <path fill="#3d393b" d="M-11-3v-6h1v-22h-2v-5L0-56l13 20v5h-2v21l1 7L4 0h-7z"/>
    <path fill="#777779" d="M-10-4v-4h1v-23H9v23h1v4L4-2h-7z"/>
    <path fill="#aaa294" d="M-10-5v-3h1v-21H5v22L3-3h-6z"/>
    <path fill="#ded1ab" d="M-9-8v-20H3v21l-5 1z"/>
    <path fill="#ffebbf" d="M-8-10v-16h4v17z"/>
    <path fill="#5a5554" d="M-10-30H9v6H6v-2H1v3h-3v-3h-4v2h-2v-2h-2zM5-15h4v2H5zM7-11h2v2H7zM5-6l5-2v2L5-4z"/>
    <use xlink:href="#brick" x="-7" y="-13"/>
    <path fill="#9e8d80" d="M0-21h3v2H0zm-9-2h2v3h-2zM-3-8h4v1h-4z"/>
    <use xlink:href="#slit" x="-4" y="-15"/>
    <path fill="#33343d" d="M6-17v-6l1-1 1 1v5z"/>
    <path fill="#50423c" d="M-12-36h25v4L6-29H-4l-8-3z"/>
    <path fill="#dcb487" d="M-11-35h21v2l-7 2h-7l-7-2z"/>
    <path fill="#7c3023" d="M-14-35L0-57l14 22-7 2H-7z"/>
    <path fill="#c74a25" d="M-12-36L0-55l6 20H-5z"/>
    <path fill="#eb762e" d="M-12-36L0-55l-5 20z"/>
    <path fill="#ffb24c" d="M-12-36L0-55l-6 13h-2l-2 5zM-6-38h4v1h-4zm3-7h3v1h-3z"/>
    <path fill="#a3371b" d="M-9-39h3v1h-3zm6-3h6v1h-6zm4 5h4v1H1zm-3-10h3v1h-3z"/>
    <path fill="#54332b" d="M-1-59h3v4h-3z"/>
    <path fill="#f4b52c" d="M-1-59h2v3h-2z"/>
  </g>
  <g id="barrel">
    <path fill="#432c24" d="M-4-1l-1-5 1-5 4-1 4 1 1 5-1 5-3 1h-2z"/>
    <path fill="#9e5429" d="M-3-2l-1-4 1-4h6l1 4-1 4-3 1z"/>
    <path fill="#e18c3a" d="M-3-3v-6h1v7zm3-6h1v7H0z"/>
    <path fill="#ffcd64" d="M-3-11h6v1h-6z"/>
    <path fill="#373539" d="M-4-9l4 1 4-1v2l-4 1-4-1zm0 5h8v1h-8z"/>
    <path fill="#b9b2a1" d="M-4-9h3v1h-3zm0 5h3v1h-3z"/>
  </g>
  <g id="wheel">
    <path fill="#352d29" d="M-4-2v-3l2-2h3l2 2v3L1 0h-3z"/>
    <path fill="#c07d39" d="M-3-2v-3l1-1h3l1 1v3L1-1h-3z"/>
    <path fill="#594032" d="M-2-5h3v3h-3z"/>
    <path fill="#ffdc82" d="M-2-4h2v1h-2z"/>
  </g>
</defs>`;

/** Layered terrain leaves the area around the island transparent. */
const terrain = `
<path fill="#293d39" opacity=".14" d="M5 86l32-14 145-8 49 19-25 16-55 15-46 4-63-11z"/>
<path fill="#5a4232" d="M5 78l6-5 17-5 17-9 24-4 9-6 71-5 22 5 19 9 10 5 14 2 19 12-1 6-6 5-7 2-3 4-13 2-9 3-7 4-19 2-5 4-21 1-8 4h-12l-8 2-17-2-6-2-19-2-21-6-5-1-16-2-7-5-10-1-13-7z"/>
<path fill="#976338" d="M6 80l56-3 170 1-3 6-9 3-7 5-10 2-13 4-9 3-17 1-6 5-19 1-5 4-21 2-26-5-19-2-22-6-10-1-10-6-11-2-11-6z"/>
<path fill="#704a34" d="M16 84l7 3 2 8-7-4zm14 3 7 2 3 11-2-1-1-5-5-1zm17 4 11 2-4 8-5-1zm13 3 5 3 2 7-4-1zm18 4 5 4-2 5-4-3zm16 4 11 1-3 9-7-3zm19 1 6-1-1 11-4 1zm16 1 12-3-5 9-3 1-1-6zm16-4 12-2-3 9-7-1zm25-4 10-2-6 7-6 1zm24-7 6-1-2 7-3 2zm20-8 10-3-4 9-4 2z"/>
<path fill="#cb8e4d" d="M18 88h3v2h-3zm21 6h4v1h-4zm14 4h4v2h-4zm18 3h4v2h-4zm20 5h3v2h-3zm16 4h5v2h-5zm17 0h6v2h-6zm17-6h3v2h-3zm19-3h4v2h-4zm24-4h5v1h-5zm21-7h5v2h-5z"/>
<path fill="#4a6736" d="M4 78l8-5 15-7 18-9 18-5 34-10 41-4 15 3 21 5 17 10 10 6 14 2 20 12-4 6-9 2-8 4-13 3-12 6-24 3-8 4-19 1-16 5-20-2-15-3-27-4-18-6-13-2-7-4-12-2z"/>
<path fill="#80ac3c" d="M5 77l39-19 32-9 29-8 27-4 22 4 19 5 15 9 13 7 15 2 18 11-5 5-10 2-8 5-10 2-13 5-23 3-6 4-21 2-18 5-20-2-32-7-18-4-12-4-12-2-5-4-11-1z"/>
<path fill="#a5c749" d="M13 78l38-19 47-13 68 2 27 13 26 6 8 7-8 4-21 6-16 7-13 1-14 7-22 2-11 5-19-2-42-10-22-4-15-7z"/>
<path fill="#739430" d="M23 77l28-11 99-17 43 15 30 10-13 4-29-1-20 5-9 1-15-2-29 6-29-5-20 3-14-5z"/>
<path fill="#b5d150" d="M17 79l25-6 9 5-7 3-6 4-9-3zm21 5 23 2 12 3 15 1 4 7-14-1-10-2-15-1zm111 8 34-7-6 5-13 2-11 5z"/>
<path fill="#b38642" d="M80 77l18-1 4 6 15 3 17-2 21-10 14 1-19 10-11 3-10 1-15 2 4 3 12 1 7 4 2 5-14 4v-4l-8-4-11-1-12-5-1-5z"/>
<path fill="#e3b65b" d="M81 77h15l5 6 16 3 17-2 22-11 10 2-15 7-10 3-12 2-19 2 5 4 13 2 6 2 4 6-11 3-1-4-6-3-15-2-11-5-1-5z"/>
<path fill="#f7d17c" d="M84 79h10l4 6 12 2-8 3 6 3 16 3 7 2 5 5-6 1-6-5-9-2-12-1-7-4v-5zm47 6 26-11h5l-20 9z"/>
<path fill="#be934c" d="M86 81h4v1h-4zm12 8h4v2h-4zm6 3h2v1h-2zm10 3h4v1h-4zm11 3h4v2h-4zm3 4h2v1h-2zm5-1h2v1h-2zm-11-15h4v1h-4zm21-4h3v1h-3z"/>
`;

/** The keep, bridge and outer towers share a common horizon. */
const castle = `
<g transform="translate(89 0)">
  <use xlink:href="#pennant" x="0" y="23"/>
  <path fill="#36383c" d="M-17 68V42h-2v-5L0 15l19 22v6h-2v24z"/>
  <path fill="#8d8a85" d="M-15 39h30v29h-30z"/>
  <path fill="#ded0ac" d="M-15 39H6v27h-21z"/>
  <path fill="#f7ebc7" d="M-14 40h6v24h-6z"/>
  <path fill="#595754" d="M-17 40h34v3l-12 3h-12l-10-2zM7 47h3v2H7zm5 5h3v2h-3zm-4 4h4v2H8z"/>
  <use xlink:href="#slit" x="-11" y="54"/>
  <use xlink:href="#slit" x="1" y="54"/>
  <use xlink:href="#brick" x="-7" y="48"/>
  <use xlink:href="#brick" x="-14" y="56"/>
  <path fill="#302e36" d="M10 53v-5l2-2 1 1v6z"/>
  <path fill="#762f25" d="M-20 38L0 14l21 24-12 4H-9z"/>
  <path fill="#d44d25" d="M-18 38L0 16l8 24H-7z"/>
  <path fill="#ef7934" d="M-18 38L0 16l-7 24z"/>
  <path fill="#ffc056" d="M-18 38L0 16l-5 10h-2l-3 5h-2l-3 6zM-8 35h5v1h-5zm3-7h4v1h-4z"/>
  <path fill="#a8351b" d="M-7 32h6v1h-6zm6 4h6v1h-6zm-1-10h4v1h-4zm2 5h4v1H0zm-11 6h4v1h-4z"/>
  <path fill="#a8461f" d="M9 32h4l4 4-7 1zm-5-9 6 8H8z"/>
  <path fill="#f4c740" d="M-1 14h3v3h-3z"/>
</g>
<path fill="#423a37" d="M51 79l23-8 45-4 10 4-15 6-40 5z"/>
<path fill="#564c41" d="M55 75V52l18 1h53v20l-28 4H70z"/>
<path fill="#b5a990" d="M63 74V54h51l-2 19-15 3H78z"/>
<path fill="#e4d4ab" d="M64 54h40v19H65z"/>
<path fill="#726958" d="M66 54h49v7H66z"/>
<use xlink:href="#tower" transform="translate(120 74) scale(.8)"/>
<path fill="#565354" d="M66 53h5v3h3v-3h5v3h3v-3h5v3h3v-3h5v3h3v-3h5v3h3v-3h5v3h3v-3h3v6H66z"/>
<path fill="#ffe6ad" d="M66 53h4v3h4v-3h4v3h4v-3h4v3h4v-3h4v3h4v-3h4v3h4v-3h4v3h4v-3h3v5H66z"/>
<use xlink:href="#brick" x="99" y="63"/>
<use xlink:href="#brick" x="71" y="69"/>
<use xlink:href="#brick" x="101" y="69"/>
<path fill="#563f33" d="M76 78V67l2-5 5-3h8l5 3 3 5v11z"/>
<path fill="#ae9571" d="M77 77V67l2-4 5-3h6l5 3 3 4v10z"/>
<path fill="#f2d9a8" d="M77 76v-5h3v5zm0-6v-3l1-2 3 2-1 3zm2-6 4-3 2 4-3 1zm5-4h6v5h-5zm7 1 4 2-2 3-3-1zm5 4 2 3v2h-3l-1-4zm-1 6h3v5h-3z"/>
<path fill="#402a23" d="M80 78V67l3-3 3-1h3l4 2 2 3v10z"/>
<path fill="#965128" d="M81 78V68l3-3h2v13zm8-13 4 2 1 3v8h-5z"/>
<path fill="#d88739" d="M82 68h1v10h-1zm2-2h1v12h-1zm6 0h1v12h-1z"/>
<path fill="#49352d" d="M81 70h5v1h-5zm8 0h5v1h-5zm-8 5h5v1h-5zm8 0h5v1h-5z"/>
<path fill="#ffca4b" d="M84 72h2v2h-2zm5 0h2v2h-2z"/>
<use xlink:href="#tower" transform="translate(60 81) scale(.9)"/>
<path fill="#183c70" d="M104 60h6v12l-3-2-3 2zM53 57h7v13l-3-2-4 2z"/>
<path fill="#2189cf" d="M104 61h3v8l-3 2zM53 58h4v9l-4 1z"/>
<path fill="#fbcc52" d="M105 64h1v-2h1v2h2v1h-2v2h-1v-2h-1zM54 61h2v-2h1v2h2v1h-2v2h-1v-2h-2z"/>
`;

/** Warehouses and loading yard on the right of the keep. */
const warehouse = `
<path fill="#626f31" d="M133 71l18-11 38 6 13 10-19 6-16-2z"/>
<path fill="#48322b" d="M141 71V51l12-15 33 4v31l-16 7z"/>
<path fill="#e1b979" d="M143 70V53l11-15 14 18v19z"/>
<path fill="#95643c" d="M171 75V55l13-4v18z"/>
<path fill="#71432a" d="M146 56l10-17v17l11 1v2l-11-1v15l-2-1V58l-9-1v-3l9 1V45zm-3 5 25 4v2l-25-4z"/>
<path fill="#422a22" d="M148 71V59l15 2v13zM145 58l21 3v2l-21-3zM174 73V55l2-1v10l6-12v5l-6 13v2zM171 64l13-5v2l-13 5zM150 49h3v5h-3zm7 0 4 5h-4z"/>
<path fill="#995326" d="M148 72V60h3v12zm10-11h4v13l-4-1z"/>
<path fill="#f3ac4b" d="M149 61h1v9h-1zm11 1h1v10h-1z"/>
<path fill="#512a21" d="M135 54l17-21 25-4 17 20-23 11-18-22-15 18z"/>
<path fill="#9c3922" d="M153 35l23-5 16 19-21 8z"/>
<path fill="#d95023" d="M153 35l22-5 15 18-21 6z"/>
<path fill="#f08334" d="M137 54l15-20 24-5 1 2-23 5 2 3 21-5 1 2-20 5-6-4zM160 43l20-5 1 1-19 6zM165 48l19-6 2 2-19 6zM169 53l20-6 1 1-19 6z"/>
<path fill="#fdbd59" d="M138 51l14-18 25-4-1 2-23 4-10 12z"/>
<path fill="#9a3620" d="M160 35h3v1h-3zm5 3h5v2h-4zm10 3h4v2h-4zm-1 5h-3v-1h3zm-4 6h3v1h-3zm12-5h4v1h-4z"/>
<path fill="#5c4235" d="M170 36V24h8v13l-4 2z"/>
<path fill="#d8ae76" d="M171 26h3v11l-3-1zm0-4h6v2h-6z"/>
<path fill="#73503e" d="M169 23h10v3h-10zM171 28h3v1h-3zm1 4h3v1h-3z"/>
<path fill="#faeac4" d="M171 22h7v1h-7z"/>
<use xlink:href="#barrel" x="179" y="77"/>
<use xlink:href="#barrel" x="185" y="79"/>
<use xlink:href="#barrel" x="171" y="81"/>
<g transform="translate(143 89)">
  <path fill="#536029" d="M-14-2l9-3 18 2 3 2-9 3-18-1z"/>
  <use xlink:href="#wheel" x="7" y="-2"/>
  <path fill="#553423" d="M-10-10l13-4 9 2-2 8-11 2-7-2zm9 7 11 1 6 2v2L6 0h-7z"/>
  <path fill="#aa5922" d="M-8-9l7 1 10-3-1 6-9 2-6-2z"/>
  <path fill="#df8933" d="M-8-9l6 1v4l-5-2zm8 1 9-3v2l-9 3z"/>
  <path fill="#f8c064" d="M-10-10l7-1 4 1 10-3v2L0-8zM-7-6l6 1v1l-5-1z"/>
  <path fill="#765032" d="M-6-14h3v5h-3zm6-2h3v5H0zM5-14h2v3H5z"/>
  <path fill="#e4b26a" d="M-5-14l3-1h1l1 5-2 1-3-1zm5-1 3-1 2 4-4 1z"/>
  <use xlink:href="#wheel" x="0" y="1"/>
</g>`;

/** Layering the foreground last keeps the roads behind the tree line. */
const forest = `
<path fill="#44713a" d="M22 72l9-13 9-6 10-5 24-7 32-1 35 6 39 5 17 4 14 9 2 7-20-4-38-11-55-1-51 9-16 7z"/>
<use xlink:href="#fir" transform="translate(74 52) scale(1.13)"/>
<use xlink:href="#fir" transform="translate(106 51) scale(.93)"/>
<use xlink:href="#fir" x="129" y="55"/>
<use xlink:href="#fir" transform="translate(139 54) scale(1.16)"/>
<use xlink:href="#fir" transform="translate(147 52) scale(.9)"/>
<use xlink:href="#fir" transform="translate(48 63) scale(1.25)"/>
<use xlink:href="#fir" transform="translate(186 57) scale(1.22)"/>
<use xlink:href="#fir" x="198" y="64"/>
<use xlink:href="#fir" transform="translate(211 70) scale(1.04)"/>
<use xlink:href="#bush" x="197" y="67"/>
<use xlink:href="#rock" x="217" y="75"/>
<use xlink:href="#rock" transform="translate(222 76) scale(.6)"/>
<use xlink:href="#fir" transform="translate(34 70) scale(1.45)"/>
<use xlink:href="#fir" transform="translate(43 75) scale(1.12)"/>
<use xlink:href="#fir" transform="translate(21 76) scale(.84)"/>
<use xlink:href="#bush" x="27" y="76"/>
<use xlink:href="#rock" x="37" y="79"/>
<use xlink:href="#rock" transform="translate(32 80) scale(.63)"/>
<use xlink:href="#bush" x="50" y="82"/>`;

const meadow = `
<use xlink:href="#bush" transform="translate(112 78) scale(.84)"/>
<use xlink:href="#bush" x="126" y="76"/>
<use xlink:href="#fir" transform="translate(134 73) scale(.8)"/>
<use xlink:href="#fir" transform="translate(193 78) scale(.76)"/>
<use xlink:href="#bush" x="202" y="79"/>
<use xlink:href="#bush" x="191" y="84"/>
<use xlink:href="#tuft" x="174" y="89"/>
<use xlink:href="#flowers" x="186" y="90"/>
<use xlink:href="#flowers" x="211" y="81"/>
<use xlink:href="#flowers" x="106" y="82"/>
<use xlink:href="#flowers" x="45" y="85"/>
<use xlink:href="#tuft" x="67" y="85"/>
<use xlink:href="#rock" x="50" y="89"/>
<use xlink:href="#tuft" x="32" y="86"/>
<use xlink:href="#flowers" x="58" y="90"/>
<use xlink:href="#fir" transform="translate(72 95) scale(.67)"/>
<use xlink:href="#bush" x="78" y="97"/>
<use xlink:href="#rock" transform="translate(87 99) scale(.75)"/>
<use xlink:href="#tuft" x="98" y="100"/>
<use xlink:href="#flowers" x="110" y="104"/>
<use xlink:href="#tuft" x="145" y="99"/>
<use xlink:href="#rock" x="159" y="97"/>
<use xlink:href="#flowers" x="152" y="97"/>
<use xlink:href="#tuft" x="119" y="94"/>
<use xlink:href="#tuft" x="82" y="87"/>`;

/** Original 240 by 120 pixel illustration used on the welcome screen. */
export const village = svgImage(
  '0 0 240 120',
  scenery + terrain + forest + castle + warehouse + meadow,
);
