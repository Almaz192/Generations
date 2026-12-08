// Generations render engine: import everything a video needs from here.
export * from "./words";
export * from "./camera";
export * from "./looks";
export { Post } from "./post";
export type { PostProps, GradeArg } from "./post";
export { NOINK, InkPass, noInkFallback } from "./ink";
export type { InkOptions } from "./ink";
export { GradeEffect } from "./grade";
export type { GradeParams } from "./grade";
export { untone, untoneLinear, UNTONE_GLSL } from "./tone";
export { useStage } from "./context";
export type { StageInfo } from "./context";
export { LookRig } from "./rig";
export type { RigProps } from "./rig";
export * from "./cast";
export * from "./labels";
export * from "./assets";
export { stableTexture, stabilizeSceneTextures } from "./texcache";
export { DISPLAY, HAND, useFonts, loadFonts } from "./fonts";
export { Shots, Stage, layersAt } from "./Stage";
export type { Shot, ShotCtx, Dof } from "./Stage";
export * from "./crowd";      // crowds of extras (characters/styles/extras.js): <Crowd>, stadiumTiers, crowdGrid ...
export * from "./animals";    // video 03: <Animal kind="beagle"|"pigeon"> cards (characters/styles/animals.js)
export * from "./overlays";   // video 02 screen elements (WorldTitle, Clock, LawStamp, WorldSwitch, Stripes) + VHS (vhs.ts)
