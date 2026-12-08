import { rustTypeBoundaries } from "./rust-type-boundaries.js";

export function rustSequenceLayout(type) {
  const vector = /^(&(?:'static )?)?Vec<(.+)>$/u.exec(type);
  if (vector) return { item: vector[2], owned: !vector[1], boxed: false };

  const boxed = /^Box<\[(.+)\]>$/u.exec(type);
  const slice = /^&(?:'static )?\[(.+)\]$/u.exec(type);
  const item = (boxed ?? slice)?.[1];
  if (!item) return undefined;
  // A semicolon inside an element belongs to that element's own layout.
  for (const [token] of rustTypeBoundaries(item)) {
    if (token === ";") return undefined;
  }
  return { item, owned: Boolean(boxed), boxed: Boolean(boxed) };
}
