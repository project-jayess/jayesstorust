import * as canvas from "jayess:canvas";

export function hitId(surface, x, y) {
  const hit = canvas.hitElement(surface, x, y);
  return hit?.id;
}

function idsAt(surface, x, y) {
  var ids = "";
  for (const hit of canvas.hitElements(surface, x, y)) {
    ids = `${ids}/${hit.id}`;
  }
  return ids;
}

export function checkGeometry(surface) {
  if (hitId(surface, 18, 14) !== "front" || idsAt(surface, 18, 14) !== "/front/base" ||
      hitId(surface, 4.5, 3.5) !== "base") {
    throw "overlapping shapes did not follow visible paint order";
  }
  if (idsAt(surface, 53, 9) !== "/dots" || hitId(surface, 48.1, 5.1) !== null) {
    throw "rounded repeated anchors did not resolve to one element";
  }
  if (hitId(surface, 48, 27) !== "stroke" || hitId(surface, 39, 28) !== null ||
      hitId(surface, 72, 22) !== "triangle" || hitId(surface, 85, 41) !== null ||
      hitId(surface, 18, 31) !== "ring" || hitId(surface, 18, 37) !== null) {
    throw "filled paths and outlines did not match their drawn geometry";
  }
  if (hitId(surface, 95, 42) !== "border" || hitId(surface, 98, 42) !== null ||
      idsAt(surface, -1, 5) !== "" || hitId(surface, 1 / 0, 0) !== null) {
    throw "a point outside the surface produced a hit";
  }
}
