import { clipboardMembers, dialogMembers } from "./desktop-io-members.js";
import { mediaMembers } from "./media-members.js";
import { webviewMembers } from "./webview-members.js";
import { webguiMembers } from "./webgui-members.js";
import { windowMembers } from "./window-members.js";

export function desktopModuleMembers(name) {
  if (name === "jayess:window") { return windowMembers(); }
  if (name === "jayess:clipboard") { return clipboardMembers(); }
  if (name === "jayess:dialog") { return dialogMembers(); }
  if (name === "jayess:webview") { return webviewMembers(); }
  if (name === "jayess:webgui") { return webguiMembers(); }
  if (name === "jayess:cef") { return webguiMembers("cef"); }
  if (name === "jayess:media") { return mediaMembers(); }
  return null;
}
