import * as canvas from "jayess:canvas";
import { print } from "jayess:console";
import { autocompleteScene } from "./view.js";
import { click, clickOption, key, text } from "./input.js";
import { checkAtomicPatch } from "./patch.js";

function checkText(surface, { state }) {
  click(surface, 18, 23);
  text(surface, "ST");
  if (canvas.elementBounds(surface, "city--options-1") !== null || state.city !== "ST") {
    throw "free-text editing or case-insensitive filtering failed";
  }
  clickOption(surface, { id: "city--options-2" });
  if (state.city !== "Stavanger" || state.cityChanges !== 2) { throw "suggestion did not complete once"; }
  canvas.dispatchEvent(surface, { type: "keyDown", key: "z", ctrlKey: true });
  if (state.city !== "ST") { throw "suggestion did not preserve editor focus and undo"; }
  key(surface, "escape");
  if (canvas.elementBounds(surface, "city--options") !== null || state.city !== "ST") {
    throw "Escape changed free text";
  }
  text(surface, "custom city", true);
  key(surface, "enter");
  if (state.submitted !== "custom city") { throw "free text could not be submitted"; }
}

function checkSelect(surface, { state }) {
  click(surface, 18, 123);
  text(surface, "ou", true);
  if (state.commits !== 0 || canvas.elementBounds(surface, "destination--options-0") !== null) {
    throw "typing committed a value or kept a nonmatching row";
  }
  clickOption(surface, { id: "destination--options-1" });
  if (state.commits !== 0) { throw "the disabled result was chosen"; }
  key(surface, "down");
  key(surface, "enter");
  if (state.destination !== "trs" || state.commits !== 1 || canvas.textValue(surface, "destination") !== "Tours") {
    throw "keyboard did not commit the selected value";
  }
  text(surface, "missing", true);
  key(surface, "enter");
  if (state.commits !== 1 || canvas.textValue(surface, "destination") !== "Tours") {
    throw "an unmatched draft replaced the committed option";
  }
  text(surface, "ou", true);
  click(surface, 238, 198);
  if (canvas.elementBounds(surface, "destination--options") !== null || canvas.textValue(surface, "destination") !== "Tours") {
    throw "outside click did not restore the option";
  }
}

function main() {
  const state = { city: "", cityChanges: 0, submitted: "", destination: "", commits: 0 };
  const surface = canvas.renderScene(autocompleteScene(state));
  checkAtomicPatch(surface, { id: "city" });
  checkText(surface, { state });
  checkSelect(surface, { state });
  print("Autocomplete passed for free text and restricted choices.");
  return 42;
}
