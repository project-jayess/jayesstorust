import * as canvas from "jayess:canvas";

export function checkClipboardActions() {
  const clipboard = { text: "" };
  const surface = canvas.renderScene(<scene w="72" h="26">
    <text id="edit" w="70" h="24" text-input={true} onClipboard={(event, active) => {
      if (event.type === "cut") {
        clipboard.text = canvas.selectedText(active) ?? "";
        canvas.replaceSelection(active, "");
      }
      if (event.type === "paste") { canvas.replaceSelection(active, clipboard.text); }
    }}>copy me</text>
  </scene>);
  canvas.dispatchEvent(surface, { type: "keyDown", key: "tab" });
  canvas.dispatchEvent(surface, { type: "keyDown", key: "a", ctrlKey: true });
  canvas.dispatchEvent(surface, { type: "keyDown", key: "x", ctrlKey: true });
  if (canvas.textValue(surface, "edit") !== "" || clipboard.text !== "copy me") {
    throw "cut did not use the active text selection";
  }
  canvas.dispatchEvent(surface, { type: "keyDown", key: "v", ctrlKey: true });
  if (canvas.textValue(surface, "edit") !== "copy me") { throw "paste did not update the editor"; }
}
