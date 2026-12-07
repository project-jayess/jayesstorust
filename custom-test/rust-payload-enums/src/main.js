import { default_flow, echo_bound, echo_bounds, echo_flow, echo_text } from "rust:enum-probe";
import { print } from "jayess:console";

function controls() {
  const halted = echo_flow({ continueValue: null, breakValue: [null] });
  const stopped = halted.breakValue;
  if (halted.continueValue !== null || stopped === null || stopped[0] !== null) { return false; }
  const continued = default_flow();
  if (continued.breakValue !== null || continued.continueValue === null) { return false; }
  const text = echo_text({ breakValue: ["café"], continueValue: null });
  return text.breakValue?.[0] === "café";
}

function bounds() {
  const absent = echo_bound(null);
  const unbounded = echo_bound({ included: null, excluded: null });
  const limited = echo_bound({ excluded: [["lower", 42]], included: null });
  if (absent !== null || unbounded === null || unbounded.included !== null || unbounded.excluded !== null) { return false; }
  const slot = limited?.excluded;
  if (slot === null) { return false; }
  const [label, number] = slot[0];
  var sum = 0;
  for (const edge of echo_bounds([{ included: [19], excluded: null }, { excluded: [23], included: null }])) {
    sum = sum + (edge.included?.[0] ?? edge.excluded?.[0] ?? 0);
  }
  return label === "lower" && number === 42 && sum === 42;
}

function rejectTwoVariants() {
  try { echo_flow({ continueValue: ["keep going"], breakValue: [42] }); } catch (message) {
    return message === "ControlFlow requires exactly one present variant";
  }
  return false;
}

function rejectNoVariant() {
  try { echo_flow({ breakValue: null, continueValue: null }); } catch (message) {
    return message === "ControlFlow requires exactly one present variant";
  }
  return false;
}

function main() {
  if (!controls() || !bounds() || !rejectTwoVariants() || !rejectNoVariant()) { return 1; }
  print(42);
  return 42;
}
