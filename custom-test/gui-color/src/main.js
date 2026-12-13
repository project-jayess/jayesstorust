import { print } from "jayess:console";
import { checkInline } from "./inline.js";
import { checkPopup } from "./popup.js";

function main() {
  checkInline();
  checkPopup();
  print("Color picker variants, channel editing, alpha, and popover transactions passed.");
  return 42;
}
