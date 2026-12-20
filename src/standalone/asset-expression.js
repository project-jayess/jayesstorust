import { get, join, mutable, push } from "jayess:array";
import { fail, peek } from "./cursor.js";
import { failAt } from "./diagnostic.js";
import { readArguments } from "./call-expression.js";
import { quote } from "./rust-text.js";
import { textValue, value } from "./rust-expression.js";
import { planAsset } from "./asset-plan.js";
import { readWebguiCall } from "./webgui-expression.js";

export function readAssetCall(state, target, read, kind) {
  const syntax = state.syntax;
  if (!state.native.fileProject) { fail(syntax, "Packaged assets require transpileFile()"); }
  if (kind === "webgui-load" || kind === "cef-load") {
    return readWebguiCall(state, read, false, kind === "cef-load" ? "cef" : "webgui");
  }
  if (kind === "webgui-dir" || kind === "cef-dir") {
    return readWebguiCall(state, read, true, kind === "cef-dir" ? "cef" : "webgui");
  }
  const token = peek(syntax);
  const args = readArguments(syntax, target, read, true, true);
  if (args.hasSpread) { fail(syntax, "Packaged asset calls require explicit arguments"); }
  const path = get(args.items, 0);
  if (token.kind !== "string" || path === null || path.code !== textValue(token.text)) {
    failAt(syntax.filename, token.line, token.column, "Expected a literal relative path to package");
  }
  const asset = planAsset(state.native, syntax, token, kind);
  const entries = mutable([join(["runtime::packed_asset(", quote(asset.format), ", include_bytes!(",
    quote(join(["jayess-assets/", asset.output], "")), "))"], "")]);
  var index = 1;
  while (index < args.count) {
    const argument = get(args.items, index);
    if (argument !== null) { push(entries, argument.code); }
    index = index + 1;
  }
  return value(join([target.target, "(vec![", join(entries, ", "), "])"], ""), target.types.result);
}
