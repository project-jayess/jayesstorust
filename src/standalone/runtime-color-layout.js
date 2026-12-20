import { join } from "jayess:array";
import { colorRuntime } from "../rust/color-runtime.js";
import { layoutRuntime } from "../rust/layout-runtime.js";
import { runtimeColor } from "./runtime-color.js";
import { runtimeLayout } from "./runtime-layout.js";

export function runtimeColorLayout() {
  return join([colorRuntime, layoutRuntime, runtimeColor, runtimeLayout, `
fn number_fields(value: &V, names: [&str; 4]) -> (f64, f64, f64, f64) {
    with_object_fields(value, |fields| {
        let [a, b, c, d] = names.map(|name| {
            number(fields.get(name).unwrap_or_else(|| fault(&format!("Expected a '{name}' field"))))
        });
        (a, b, c, d)
    })
}

fn number_record(names: [&str; 4], (a, b, c, d): (f64, f64, f64, f64)) -> V {
    V::record(names.into_iter().zip([a, b, c, d].map(V::Number)).collect())
}
`], "");
}
