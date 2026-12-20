import { mutable } from "jayess:array";
import { desktopMembers, desktopOperation as op } from "./desktop-adapters.js";

export function clipboardMembers() {
  return desktopMembers("clipboard", [
    op("readText", "", "optionalString", ""),
    op("writeText", "", "null", "string"),
    op("clear", "", "null", ""),
  ], mutable(["arboard"]));
}

export function dialogMembers() {
  return desktopMembers("dialog", [
    op("openFile", "", "task", "record"),
    op("saveFile", "", "task", "record"),
    op("openDirectory", "", "task", "record"),
    op("message", "", "task", "record"),
  ], mutable(["rfd"]));
}
