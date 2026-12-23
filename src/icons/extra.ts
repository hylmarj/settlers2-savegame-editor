import type { ExtraKey } from '../model/StockKey';
import { equipment } from './equipment';
import { food } from './food';
import { materials } from './materials';
import { tools } from './tools';

const grapes = `
  <path fill="#35213e" d="M5 5h10l4 4v5l-3 2-1 4-4 3-4-3v-4l-3-1-2-5z"/>
  <path fill="#744198" d="M6 6h5v5H5L3 9zm6 0h3l3 4-3 2h-3zm-7 6h5v4H7zm6 1h6l-3 4h-3zm-3 4h5v3l-2 2-3-2z"/>
  <path fill="#d2a4e7" d="M6 7h3v2H6zm7 2h2v1h-2zm-6 4h2v1H7zm5 1h2v1h-2zm-3 4h2v1H9z"/>
  <path fill="#284728" d="M10 6l3-5h2v2l4-1 4 5-7 1-3-3-1 2z"/>
  <path fill="#86b641" d="M15 4l4-1 2 3h-5z"/>`;

const wine = `
  <path fill="#322836" d="M8 1h8v8l4 4v9l-3 1H7l-3-1v-9l4-4z"/>
  <path fill="#641e47" d="M9 5h6v5l4 4v7H5v-7l4-4z"/>
  <path fill="#b63f53" d="M9 11h5l-3 10H6v-7z"/>
  <path fill="#ffe2aa" d="M9 2h6v2H9zm1 4h1v4h-1zm-2 7h2l-2 3H7z"/>
  <path fill="#df9e4a" d="M5 17h14v3H5z"/>
  <path fill="#ffdc8d" d="M6 17h6v2H6z"/>`;

const skins = `
  <path fill="#482c25" d="M1 4l5-3 4 3h4l4-3 5 3-4 5v6l4 5-5 3-4-3h-4l-4 3-5-3 4-5V9z"/>
  <path fill="#a95427" d="M3 5l3-3 4 3h4l4-3 3 3-3 4v6l3 4-3 2-4-2h-4l-4 2-3-2 3-4V9z"/>
  <path fill="#e9934c" d="M4 5l2-2 4 3h5l-3 3-2 7-5 3 2-4V8z"/>
  <path fill="#ffda91" d="M5 5l1-1 4 3-2 1zM7 16h2l-3 3H5z"/>`;

const leather = `
  <path fill="#422524" d="M2 5l11-4 8 3 2 4-3 4 3 4-13 7-9-5 2-7-2-3z"/>
  <path fill="#ad5126" d="M3 6l10-4 7 3 2 3-4 4 3 4-11 6-7-5 2-7z"/>
  <path fill="#ef9240" d="M3 6l10-4 6 3-11 5zM4 16l2-5 5 3 6-3 3 4-9 4z"/>
  <path fill="#6e3421" d="M9 10l11-5 2 3-4 3-8 3-3-2z"/>
  <path fill="#ffc360" d="M4 6l9-3 2 1-9 4zm5 4 2 1-1 2H8zm-5 6 6 3 7-3-7 5z"/>`;

const armor = `
  <path fill="#432a29" d="M1 5l7-4 2 4h4l2-4 7 4-3 6h-2l2 10-8 2-8-2 2-10H4z"/>
  <path fill="#a44c22" d="M2 6l5-3 3 4h4l3-4 5 3-3 4h-3l3 10-7 2-7-2 3-10H5z"/>
  <path fill="#dc7936" d="M3 6l4-2 4 5v11l-5-1 2-10H5zm10 3 4-5 3 2-2 3z"/>
  <path fill="#65311d" d="M7 14h10v3H7zM11 8h2v6h-2z"/>
  <path fill="#ffdc75" d="M10 14h4v3h-4zM5 6h2v2H5zm12 0h2v2h-2zM9 10h1v2H9zm5 0h1v2h-1z"/>`;

const donkey = `
  <path fill="#392f30" d="M4 1h3l4 6h2l3-6h3v6l-2 3 4 6v5l-4 2h-6l-2-3-4 2H1l4-8V9L3 6z"/>
  <path fill="#897269" d="M5 2h1l4 6h4l3-6h1v4l-2 4 4 7-3 4h-6l-2-3-6 3 4-8v-3L4 6z"/>
  <path fill="#cab49a" d="M9 9h6l1 5 3 3-7 2-2-6zm3 8h8v3l-3 2h-5z"/>
  <path fill="#302833" d="M11 11h2v3h-2zm3 7h2v2h-2zm4 0h1v1h-1zM6 8h3l-2 8H5z"/>
  <path fill="#ca5034" d="M10 16l8-2 1 2-8 2-5-5v-2z"/>
  <path fill="#ffe16f" d="M9 15h2v2H9z"/>`;

const sapling = `
  <path fill="#44392b" d="M10 22V10h4v12z"/>
  <path fill="#1e4737" d="M12 1l8 9h-3l6 8H1l6-8H4z"/>
  <path fill="#54873b" d="M12 3l6 6h-3l6 8H4l6-8H6z"/>
  <path fill="#abd64f" d="M12 3v6H7zm0 7v6H5z"/>`;

const spyglass = `
  <path fill="#2f3143" d="M1 17L16 2h4l3 5v3L6 22H3z"/>
  <path fill="#d38325" d="M3 17L16 4l5 5L6 20z"/>
  <path fill="#ffdb6c" d="M4 17L16 4l2 2L5 18z"/>
  <path fill="#483532" d="M6 13l1-1 5 5-2 1zm4-4 2-1 5 5-2 1z"/>
  <path fill="#95e5f5" d="M17 3h2l3 4v2h-2l-3-4z"/>`;

const temple = `
  <path fill="#4a3041" d="M1 7l11-6 11 6v4h-2v8h2v4H1v-4h2v-8H1z"/>
  <path fill="#e8c684" d="M2 8l10-6 10 6v2H2zm2 3h3v8H4zm6 0h4v8h-4zm7 0h3v8h-3zM2 20h20v2H2z"/>
  <path fill="#fff3c7" d="M2 8l10-6v6zm2 3h1v8H4zm6 0h2v8h-2zm7 0h1v8h-1z"/>`;

const moss = '#427644';
const brick = '#b14d31';
const indigo = '#425497';
const ochre = '#c78a2f';
const plum = '#863c6e';

/**
 * Combine a worker in a colored cap with the tool, product or animal of
 * the trade. A shared silhouette separates professions from loose goods.
 * @param color - Main color of the cap and tunic.
 * @param badge - Trusted artwork on the same 24 by 24 grid as the portrait.
 * @returns SVG elements for one portrait with a foreground badge.
 */
function portrait(color: string, badge: string): string {
  return `
    <path fill="#372833" d="M1 22v-5l4-3-1-4-2-1V5l4-4h7l4 4v4l-2 1v2l-3 3 4 3v5H1z"/>
    <path fill="${color}" d="M3 8V5l4-3h5l4 3v2l-7-1zM2 22v-4l4-3h5l4 4v3z"/>
    <path fill="#ffe09d" d="M4 5l3-2h4v1L5 6zm1 11h2l2 3h1l2-3 1 1-3 5z"/>
    <path fill="#cc7e40" d="M5 10l5-3 4 2v3l-3 3H8l-2-2z"/>
    <path fill="#ffcf86" d="M7 9l4-2 3 2-1 3-3 1-2-1z"/>
    <path fill="#3c2931" d="M10 9h1v2h-1zm3 0h1v2h-1zM9 13h3v1H9z"/>
    <g transform="translate(10 10) scale(.58)">${badge}</g>`;
}

/** Original icons for RttR production chains and warehouse professions. */
export const extraArtwork = {
  grapes,
  wine,
  skins,
  leather,
  armor,
  helpers: portrait(ochre, materials.boards),
  woodcutters: portrait(brick, tools.axes),
  fishers: portrait(indigo, food.fish),
  foresters: portrait(moss, sapling),
  carpenters: portrait(ochre, tools.saws),
  stonemasons: portrait(indigo, materials.stones),
  hunters: portrait(moss, equipment.bows),
  farmers: portrait(moss, food.grain),
  millers: portrait(ochre, food.flour),
  bakers: portrait(brick, food.bread),
  butchers: portrait(brick, tools.cleavers),
  miners: portrait(ochre, tools.pickaxes),
  brewers: portrait(ochre, food.beer),
  pigBreeders: portrait(moss, food.pigs),
  donkeyBreeders: portrait(moss, donkey),
  ironFounders: portrait(brick, tools.crucibles),
  minters: portrait(plum, materials.coins),
  metalworkers: portrait(indigo, tools.tongs),
  armorers: portrait(brick, equipment.swords),
  builders: portrait(ochre, tools.hammers),
  levelers: portrait(ochre, tools.shovels),
  geologists: portrait(indigo, materials.ironOre),
  shipwrights: portrait(indigo, equipment.boats),
  scouts: portrait(moss, spyglass),
  packDonkeys: donkey,
  charcoalBurners: portrait(brick, materials.coal),
  winegrowers: portrait(moss, grapes),
  vintners: portrait(plum, wine),
  templeServants: portrait(plum, temple),
  skinners: portrait(brick, skins),
  tanners: portrait(ochre, leather),
  leatherworkers: portrait(brick, armor),
} as const satisfies Record<ExtraKey, string>;
