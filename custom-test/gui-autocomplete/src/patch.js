import { mutable, snapshot } from "jayess:array";
import { elementBounds, patchScene } from "jayess:canvas";

export function checkAtomicPatch(surface, { id }) {
  const before = elementBounds(surface, id);
  const edits = mutable([
    { id, name: "x", value: "30" },
    { id: "missing", name: "visible", value: "false" },
  ]);
  if (patchScene(surface, snapshot(edits)) || elementBounds(surface, id)?.x !== before?.x) {
    throw "an invalid patch changed an earlier element";
  }
}
