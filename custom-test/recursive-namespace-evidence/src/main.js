import * as defaults from "./defaults.js";
import { print } from "jayess:console";

function build(depth) {
  const next = () => depth === 0 ? defaults.seed : build(depth - 1);
  const previous = next();
  return { score: previous.score + 1, label: defaults.label };
}

function buildLocal(defaults, depth) {
  const next = () => depth === 0 ? { score: 39, label: defaults.label } : buildLocal(defaults, depth - 1);
  const previous = next();
  return { score: previous.score + 1, label: defaults.label };
}

function readLabel() {
  var label = null;
  label = defaults.label;
  return label;
}

function main() {
  const chooseLabel = (label = defaults.label) => label;
  const before = build(2);
  if (before.label !== "first" || chooseLabel(null) !== "first") { return 1; }
  defaults.setLabel("ready");
  const result = build(2);
  if (result.label !== "ready" || chooseLabel(null) !== "ready" || readLabel() !== "ready") { return 2; }
  const local = buildLocal({ label: 23 }, 2);
  if (local.label !== 23 || local.score !== 42) { return 3; }
  print(result.score);
  return result.score;
}
