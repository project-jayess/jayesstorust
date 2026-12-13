import * as canvas from "jayess:canvas";
import { TextArea, TextInput } from "@jayess/gui";
import { print } from "jayess:console";
import { checkClipboardActions } from "./clipboard-actions.js";

function checkMask() {
  const surface = canvas.renderScene(<scene w="72" h="42" background="#fff">
    <text w="72" h="20" text-password={true}>z👩‍💻é</text>
    <text y="21" w="72" h="20">•••</text>
  </scene>);
  var ink = false;
  for (var y = 0; y < 20; y = y + 1) {
    for (var x = 0; x < 72; x = x + 1) {
      const mask = canvas.getPixel(surface, x, y)?.red;
      const reference = canvas.getPixel(surface, x, y + 21)?.red;
      if (mask !== reference) { throw "a grapheme painted differently from one mask glyph"; }
      if (mask !== 255) { ink = true; }
    }
  }
  if (!ink) { throw "password mask did not paint"; }
}

function key(surface, key) {
  canvas.dispatchEvent(surface, { type: "keyDown", key });
}

function main() {
  checkMask();
  checkClipboardActions();
  const state = { updated: "", submitted: "" };
  const surface = canvas.renderScene(<scene w="170" h="94">
    <TextInput id="password" type="password" value="z👩‍💻é" placeholder="Password"
      onChange={(value = "") => { state.updated = value; }}
      onSubmit={(value = "") => { state.submitted = value; }}/>
    <TextArea id="notes" y={42} h={48} value={"first\nsecond"}/>
  </scene>);
  key(surface, "tab");
  key(surface, "end");
  key(surface, "backspace");
  if (state.updated !== "z👩‍💻") { throw "backspace did not delete one grapheme"; }
  canvas.dispatchEvent(surface, { type: "textInput", text: "a\r\nb" });
  if (state.updated !== "z👩‍💻ab") { throw "single-line text accepted a line break"; }
  canvas.dispatchEvent(surface, { type: "keyDown", key: "a", ctrlKey: true });
  if (canvas.selectedText(surface) !== null) { throw "masked selection exposed clipboard text"; }
  key(surface, "enter");
  if (state.submitted !== "z👩‍💻ab") { throw "submission did not receive the field value"; }

  key(surface, "tab");
  if (canvas.textValue(surface, "notes") !== "first\nsecond") { throw "initial line breaks did not survive JSX"; }
  canvas.dispatchEvent(surface, { type: "textInput", text: "more\n" });
  if (canvas.textValue(surface, "notes") !== "more\nfirst\nsecond") { throw "multiline input lost a line"; }
  print("Text input, password masking, submit, and multiline editing passed.");
  return 42;
}
