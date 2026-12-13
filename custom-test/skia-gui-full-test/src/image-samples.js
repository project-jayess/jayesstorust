import { rgba } from "jayess:color";
import { join } from "jayess:path";
import * as image from "jayess:image";

function composite(chart) {
  const tile = image.create(240, 136, rgba(238, 247, 249, 1));
  const reduced = image.resizeNearest(chart, 134, 76);
  image.blit(tile, reduced, 12, 13);
  image.copyRect(tile, 12, 13, 134, 76, 46, 31);
  const layer = image.create(107, 71, rgba(0, 0, 0, 0));
  image.fillRect(layer, 2, 0, 90, 44, rgba(23, 113, 126, 0.5));
  image.setPixel(layer, 0, 0, rgba(255, 255, 255, 1));
  image.transparentBlit(tile, layer, 100, 50);
  image.fillRectAlpha(tile, 154, 81, 62, 35, rgba(250, 173, 83, 0.7));
  return tile;
}

export function imageSamples(media) {
  const chart = image.packImage("./media/chart.png");
  const jpg = image.packImage("./media/chart.jpg");
  const bmp = image.packImage("./media/chart.bmp");
  const tga = image.packImage("./media/chart.tga");
  const gifStill = image.packImage("./media/motion.gif");
  const webpStill = image.decodeWebp(image.encodeWebp(chart));
  const netpbm = image.decodePpm(image.encodePpm(chart));
  const gray = image.decodePgm(image.encodePgm(chart));
  const mirror = image.flipHorizontal(image.copy(chart));
  const rotated = image.rotate90(image.flipVertical(image.crop(chart, 12, 12, 150, 92)));
  const combined = composite(chart);
  const frames = [{ image: chart, duration: 80 }, { image: mirror, duration: 120 }];
  const decoded = image.decodeAnimatedWebp(image.encodeAnimatedWebp(frames, { loopCount: 3 }));
  const pngRoundTrip = image.decodePng(image.encodePng(chart));
  const pixel = image.getPixel(pngRoundTrip, 20, 20);
  const checked = decoded.width === 240 && decoded.height === 136 && decoded.loopCount === 3
    && pixel?.red === 255 && image.width(rotated) === 92 && image.height(rotated) === 150;
  const gif = image.loadAnimation(join(media, "motion.gif"));
  const webp = image.loadAnimation(join(media, "motion.webp"));
  return { chart, jpg, bmp, tga, gifStill, webpStill, netpbm, gray, mirror, rotated, combined, gif, webp, checked };
}
