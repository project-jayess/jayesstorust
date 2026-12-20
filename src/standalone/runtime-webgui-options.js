import { join, mutable, push } from "jayess:array";
import { webguiOptionFields } from "../stdlib/webgui-options.js";

export function emitWebguiOptions() {
  const fields = mutable([""]);
  for (const field of webguiOptionFields()) {
    push(fields, `            field("${field.name}").map(desktop_${field.type}),\n`);
  }
  return `
fn desktop_webguiOptions(value: &V) -> crate::jayess_webgui_options::Options {
    desktop_options(value, |fields| {
        let field = |name: &str| fields.get(name).filter(|value| !matches!(value, V::Null));
        (
${join(fields, "")}        )
    })
}
`;
}
