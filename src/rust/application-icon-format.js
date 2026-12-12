export function supportsIconExtension(extension) {
  for (const supported of [".ico", ".png", ".jpg", ".jpeg", ".bmp", ".gif", ".webp", ".tif", ".tiff",
    ".tga", ".pnm", ".pbm", ".pgm", ".ppm"]) {
    if (extension === supported) { return true; }
  }
  return false;
}

export function iconImageDependency() {
  return {
    name: "image",
    alias: "jayess_icon_image",
    build: true,
    location: {
      version: "=0.25.10",
      "default-features": false,
      features: ["gif", "ico", "jpeg", "pnm", "tga", "tiff", "webp"],
    },
  };
}
