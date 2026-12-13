import { join } from "jayess:array";

export function emitIteration(label, items, item, bindings, body, iterator) {
  if (iterator === "") {
    return join([label, ": for ", item, " in runtime::iterate(", items, ") {\n", bindings, body, "}\n"], "");
  }
  return join(["{\nlet mut ", iterator, " = runtime::async_iteration(", items, ");\n", label, ": while let Some(", item,
    ") = ", iterator, ".pull(V::Null).await {\n", bindings, body, "}\n}\n"], "");
}
