import { lookup } from "jayess:mime";

export function webAssetType(extension) {
  if (extension === "webp") { return "image/webp"; }
  if (extension === "ico") { return "image/x-icon"; }
  if (extension === "woff") { return "font/woff"; }
  if (extension === "woff2") { return "font/woff2"; }
  if (extension === "ttf") { return "font/ttf"; }
  if (extension === "otf") { return "font/otf"; }
  const mime = lookup(extension);
  return mime === "application/octet-stream" ? "" : mime;
}
