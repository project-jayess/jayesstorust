import * as canvas from "jayess:canvas";
import { createFont, packFont, registerFont } from "jayess:font";
import { print } from "jayess:console";
import { get } from "jayess:object";
import { Button, Slider, TextInput } from "@jayess/gui";

function attribute(surface, id, name) {
  const element = canvas.findElement(surface, id);
  return element === null ? null : get(element.attributes, name);
}

function verify(scale) {
  const theme = {
    fill: "#183759", outline: "#27465f", focusOutline: "#d97000",
    textColor: "#14324d", fontFamily: "theme-vector", fontSize: 14 * scale,
    padding: 6 * scale, cornerRadius: 3 * scale, focusWidth: 2 * scale,
    track: "#d7e0ea", thumb: "#287696", thumbSize: 14 * scale,
  };
  const state = { value: "", presses: 0 };
  const surface = canvas.renderScene(<scene w={166 * scale} h={110 * scale} background="#fff">
    <TextInput id="query" x={4 * scale} y={4 * scale} w={158 * scale} h={35 * scale}
      theme={theme} style={{ fill: "#f3f4f5" }} value="AB"
      onChange={(value = "") => { state.value = value; }}/>
    <Button id="confirm" x={4 * scale} y={43 * scale} w={158 * scale} h={35 * scale}
      theme={theme} style={{ fontFamily: "theme-bitmap", textColor: "#fff" }} label="A"
      onClick={() => { state.presses = state.presses + 1; }}/>
    <Slider id="volume" x={4 * scale} y={82 * scale} w={158 * scale} h={24 * scale}
      theme={theme} style={{ thumbSize: 10 * scale }} value={50}/>
  </scene>);
  if (attribute(surface, "query", "font-family") !== "theme-vector"
      || attribute(surface, "query", "fill") !== "#f3f4f5"
      || attribute(surface, "query", "padding") !== `${6 * scale}`) {
    throw "field did not combine the theme and local overrides";
  }
  if (canvas.getPixel(surface, 125 * scale, 18 * scale)?.red !== 243) { throw "themed field did not paint"; }
  if (attribute(surface, "confirm", "font-family") !== "theme-bitmap") {
    throw "button did not use the registered bitmap family";
  }
  const thumb = canvas.elementBounds(surface, "volume--thumb");
  if (thumb?.width !== 10 * scale || canvas.getPixel(surface, 83 * scale, 94 * scale)?.blue !== 150) {
    throw "slider did not use the themed thumb geometry and fill";
  }
  canvas.dispatchEvent(surface, { type: "mouseDown", button: "left", x: 6 * scale, y: 14 * scale });
  canvas.dispatchEvent(surface, { type: "mouseUp", button: "left", x: 6 * scale, y: 14 * scale });
  if (attribute(surface, "query", "outline-thickness") !== `${2 * scale}`) {
    throw "pointer hit missed the scaled focus outline";
  }
  canvas.dispatchEvent(surface, { type: "textInput", text: "C" });
  if (state.value !== "CAB") { throw "scaled font and padding disagreed with caret placement"; }
  canvas.dispatchEvent(surface, { type: "mouseDown", button: "left", x: 90 * scale, y: 56 * scale });
  canvas.dispatchEvent(surface, { type: "mouseUp", button: "left", x: 90 * scale, y: 56 * scale });
  if (state.presses !== 1) { throw "scaled button did not activate"; }
}

function main() {
  registerFont(packFont("./fixture.ttf", { name: "theme-vector", size: 14 }));
  registerFont(createFont("theme-bitmap", { A: ["010", "101", "111", "101"] },
    { charWidth: 3, charHeight: 4, advance: 4, baseline: 4, lineHeight: 5 }));
  verify(1);
  verify(2);
  print("Shared theme, scaled controls, and packed fonts passed.");
  return 42;
}
