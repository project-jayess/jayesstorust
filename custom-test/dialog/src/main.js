import * as dialog from "jayess:dialog";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { argv } from "jayess:process";

function main() {
  for (const arg of argv()) {
    if (arg === "--open") { waitSync(dialog.openFile({ title: "Open a file", multiple: true,
      filters: [{ name: "Text", extensions: ["txt", "md"] }, { name: "Images", extensions: ["png"] }] })); }
    if (arg === "--save") { waitSync(dialog.saveFile({ title: "Choose a save path", defaultName: "example.txt" })); }
    if (arg === "--directory") { waitSync(dialog.openDirectory({ title: "Choose a directory" })); }
    if (arg === "--message") { print(waitSync(dialog.message({ title: "Jayess", message: "Choose a button", buttons: "yesNoCancel" }))); }
  }
  const invalid = dialog.message({ buttons: "bad" });
  try { waitSync(invalid); return 1; } catch (message) {
    if (message !== "dialog.message: unsupported message buttons") { return 2; }
  }
  try { waitSync(dialog.openFile({ filters: [{ name: "Bad", extensions: ["*.txt"] }] })); return 3; } catch (message) {
    if (message !== "dialog.openFile: filters require a name and plain filename extensions") { return 4; }
  }
  print(42);
  return 42;
}
