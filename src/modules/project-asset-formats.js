const utf8 = new TextDecoder("utf-8", { fatal: true });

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
};
