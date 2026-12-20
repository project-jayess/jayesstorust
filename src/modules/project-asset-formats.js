import { mimeTypes } from "../stdlib/mime.js";

const webTypes = new Map([
  ...mimeTypes,
  ["image/webp", ["webp"]], ["image/x-icon", ["ico"]],
  ["font/woff", ["woff"]], ["font/woff2", ["woff2"]], ["font/ttf", ["ttf"]], ["font/otf", ["otf"]],
].flatMap(([mime, extensions]) => extensions.map((extension) => [`.${extension}`, mime])));

export const projectAssetFormats = {
  web: {
    label: "web asset",
    extensions: new Set(webTypes.keys()),
    invalidPath: "Packaged web assets require a relative path with a recognized web file extension",
    format: (extension) => webTypes.get(extension),
  },
};
