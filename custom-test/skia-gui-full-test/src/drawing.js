import { rgba } from "jayess:color";
import * as canvas from "jayess:canvas";
import * as gpu from "jayess:gpu";

export function drawingSamples() {
  const surface = canvas.create(456, 410);
  const paper = rgba(238, 247, 249, 1);
  const ink = rgba(30, 66, 99, 1);
  const teal = rgba(21, 126, 123, 1);
  const orange = rgba(239, 150, 63, 0.78);
  const stroke = { strokeWidth: 3 };
  canvas.clear(surface, paper);
  canvas.text(surface, "Canvas paint and strokes", 20, 15, { fontFamily: "qa-ui", color: ink });
  canvas.fillRect(surface, 23, 45, 75, 40, teal);
  canvas.drawRect(surface, 36, 57, 75, 40, ink, stroke);
  canvas.fillEllipse(surface, 130, 45, 66, 48, orange);
  canvas.drawEllipse(surface, 151, 51, 58, 48, ink, stroke);
  canvas.fillCapsule(surface, 232, 48, 94, 35, teal);
  canvas.drawCapsule(surface, 246, 61, 94, 35, ink, stroke);
  canvas.drawLine(surface, 357, 51, 427, 96, ink, stroke);
  canvas.drawPixel(surface, 448, 90, ink);

  canvas.text(surface, "Paths and Bézier curves", 20, 119, { fontFamily: "qa-ui", color: ink });
  canvas.fillTriangle(surface, [{ x: 24, y: 196 }, { x: 49, y: 146 }, { x: 86, y: 196 }], orange);
  canvas.drawTriangle(surface, [{ x: 39, y: 202 }, { x: 61, y: 153 }, { x: 97, y: 202 }], ink, stroke);
  const polygon = [{ x: 110, y: 166 }, { x: 142, y: 145 }, { x: 191, y: 161 }, { x: 168, y: 201 }, { x: 114, y: 196 }];
  canvas.fillPolygon(surface, polygon, teal);
  canvas.drawPolygon(surface, polygon, ink, stroke);
  canvas.drawPolyline(surface, [{ x: 201, y: 185 }, { x: 230, y: 149 }, { x: 258, y: 193 }], ink, stroke);
  canvas.quadraticCurve(surface, 273, 192, 300, 128, 335, 190, teal, stroke);
  canvas.bezierCurve(surface, 350, 196, 360, 125, 424, 215, 431, 149, ink, stroke);

  canvas.text(surface, "Transforms, nested clips, and raster readback", 20, 220, { fontFamily: "qa-ui", color: ink });
  canvas.saveState(surface);
  canvas.translate(surface, 25, 250);
  canvas.scale(surface, 1.2, 1);
  canvas.clipRect(surface, 0, 0, 162, 74);
  canvas.fillRect(surface, -5, -5, 180, 88, teal);
  canvas.pushClip(surface, 15, 8, 130, 56);
  canvas.fillEllipse(surface, -14, 0, 180, 86, orange);
  const clipped = canvas.currentClip(surface);
  canvas.popClip(surface);
  canvas.restoreState(surface);
  const accelerated = gpu.createCanvas(189, 74, "auto");
  canvas.fillRect(accelerated, 0, 0, 189, 74, ink);
  canvas.fillEllipse(accelerated, 12, 9, 156, 58, teal);
  const backend = gpu.backend(accelerated);
  canvas.text(accelerated, backend, 34, 26, { fontFamily: "qa-ui", color: rgba(255, 255, 255, 1) });
  canvas.drawCanvas(surface, accelerated, 239, 250);
  canvas.drawImage(surface, canvas.copy(accelerated), 436, 250);
  const content = "Wrapped vector text · UTF-8\nClipped, centered, and measured";
  const bounds = { x: 25, y: 339, width: 403, height: 54 };
  const textStyle = { fontFamily: "qa-ui", horizontal: "center", vertical: "middle", color: ink };
  const metrics = canvas.measureTextBox(surface, content, bounds, textStyle);
  canvas.drawTextBox(surface, content, bounds, textStyle);
  const pixel = canvas.getPixel(surface, 26, 251);
  const checked = clipped.width > 100 && clipped.height === 56 && metrics.height > 0 && pixel?.green === 126;
  return { surface, backend, checked };
}
