import { mimeTypes } from "../stdlib/mime.js";

const utf8 = new TextDecoder("utf-8", { fatal: true });
const webTypes = new Map([
  ...mimeTypes,
  ["image/webp", ["webp"]], ["image/x-icon", ["ico"]],
  ["font/woff", ["woff"]], ["font/woff2", ["woff2"]], ["font/ttf", ["ttf"]], ["font/otf", ["otf"]],
].flatMap(([mime, extensions]) => extensions.map((extension) => [`.${extension}`, mime])));

function validateFont(bytes, extension) {
  if (extension === ".json") {
    JSON.parse(utf8.decode(bytes));
  } else if (bytes.length < 12 || ![0x00010000, 0x74727565, 0x4f54544f].includes(bytes.readUInt32BE())) {
    throw new Error("expected a TrueType or OpenType font header");
  }
}

export const projectAssetFormats = {
  font: {
    label: "font",
    extensions: new Set([".json", ".ttf", ".otf"]),
    invalidPath: "Packaged fonts require a relative JSON, TTF, or OTF path",
    validate: validateFont,
  },
  xml: {
    label: "XML",
    extensions: new Set([".xml"]),
    invalidPath: "Packaged XML requires a relative .xml path",
    text: true,
    validate: (bytes) => utf8.decode(bytes),
  },
  image: {
    label: "image",
    extensions: new Set([".bmp", ".gif", ".jpeg", ".jpg", ".pgm", ".png", ".ppm", ".tga", ".webp"]),
    invalidPath: "Packaged images require a relative path with a supported raster extension",
  },
  web: {
    label: "web asset",
    extensions: new Set(webTypes.keys()),
    invalidPath: "Packaged web assets require a relative path with a recognized web file extension",
    format: (extension) => webTypes.get(extension),
  },
};
