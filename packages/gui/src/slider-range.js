import { ceil, floor, max, min, round } from "jayess:math";
import { isFinite } from "jayess:number";

export function sliderRange(lower, upper, step) {
  if (!isFinite(lower) || !isFinite(upper) || !isFinite(step) ||
      upper <= lower || step <= 0 || !isFinite((upper - lower) / step)) {
    throw "Slider needs finite min < max and a positive finite step";
  }
  return { lower, upper, step };
}

export function snap({ lower, upper, step }, value) {
  if (!isFinite(value)) { throw "Slider value must be finite"; }
  if (value <= lower) { return lower; }
  if (value >= upper) { return upper; }
  const index = floor((value - lower) / step);
  const below = lower + index * step;
  const above = min(upper, lower + (index + 1) * step);
  return value - below < above - value ? below : above;
}

export function stepValue({ lower, upper, step }, value, key) {
  if (key === "home") { return lower; }
  if (key === "end") { return upper; }
  const index = (value - lower) / step;
  // Treat floating-point results very close to a step as the same step.
  const nearest = round(index);
  const aligned = max(index - nearest, nearest - index) < 0.000000001 ? nearest : index;
  if (key === "right" || key === "up") { return min(upper, lower + (floor(aligned) + 1) * step); }
  if (key === "left" || key === "down") { return max(lower, lower + (ceil(aligned) - 1) * step); }
  return value;
}
