import { replaceSelection, selectedText } from "jayess:canvas";
import { readText, writeText } from "jayess:clipboard";

export function editClipboard({ type }, surface) {
  if (type === "paste") {
    const value = readText();
    return value !== null && value !== "" && replaceSelection(surface, value);
  }
  const selected = selectedText(surface);
  if (selected === null) { return false; }
  writeText(selected);
  return type === "cut" && replaceSelection(surface, "");
}
