import { classLayouts } from "./class-layout.js";
import { workerPlan } from "./worker-effects.js";
import { shapePlan } from "./shape-plan.js";
import { classFieldShapes } from "./class-field-shapes.js";
import { shapeBodyBlocks } from "./body-shape-steps.js";

export function projectAnalysis(native) {
  return { native, workers: workerPlan(), layouts: classLayouts(), shapes: shapePlan(classFieldShapes(), shapeBodyBlocks()) };
}
