import { join } from "jayess:array";

export function byteView(target, backing, exclusive) {
  if (target.form === "vector") {
    return join([exclusive ? "&mut **(" : "&**(", backing, ")"], "");
  }
  const slice = join(["(", backing, exclusive ? ").as_mut_slice()" : ").as_slice()"], "");
  if (target.form === "slice") { return slice; }
  return join([exclusive ? "<&mut [u8; " : "<&[u8; ", target.width, "]>::try_from(", slice,
    ").unwrap_or_else(|_| runtime::byte_width(", target.width, "))"], "");
}
