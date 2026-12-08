// READY - agent A: Kitchen62 (lite for the dollhouse) + marks, props, drawn surfaces.
// Video 05, the 1962 kitchen (agent A). Kitchen62 = the room in its own local frame (centred on the origin, floor y 0,
// open side +z; `lite` for the dollhouse), its marks (layout), props and drawn surfaces.
export { Kitchen62, TableTop62 } from "./kitchen";
export type { Kitchen62Props, TableDress } from "./kitchen";
export { Shell62 } from "./shell";
export * from "./layout";
export {
  Table62, Chair62, Fridge62, Counters62, Cafe62, Toaster62, Canisters62, Range62, WallPhone62, Radiator62, Sunburst62, Calendar62,
  EncyclopediaShelf, Volume, OpenBook, SPREADS, CompositionBook, Worksheet62, EssaySheet, Pencil, Eraser62, Crumbs, MilkCookies, CeilingDome, CT62,
  HandOnPaper, OtsBoy,
} from "./props";
export { DIV_STEPS, DIV_TIP, VOLUMES, VOL_M, OTS_TEX, OTS_HEAD, OTS_R } from "./draw";
