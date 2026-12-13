import { join, mutable, push } from "jayess:array";
import { abiField, bufferLayout, cPrototype, declareLayout } from "./native-abi-layouts.js";

export function checkedExport(layouts, name, shape, invoke) {
  const status = join(["JayessStatus_", name], "");
  const error = bufferLayout(layouts, false);
  const unit = shape.rust === "()";
  const fields = mutable([abiField("ok", "u8")]);
  if (!unit) { push(fields, abiField("value", shape.rust)); }
  push(fields, abiField("error", error));
  declareLayout(layouts, status, fields);

  const result = join(["match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {\n", invoke,
    "\n    })) {\n        ", unit ? "Ok(())" : "Ok(value)", " => ", status, " { ok: 1, ",
    unit ? "" : "value, ", "error: Default::default() },\n",
    "        Err(payload) => ", status, " {\n",
    "            error: jayess_make_buffer(runtime::describe_panic(payload).as_bytes()), ..Default::default()\n",
    "        },\n    }"], "");
  const free = join(["jayess_free_status_", name], "");
  const success = shape.release === "" ? "" : join(["let value = result.value;\n", shape.release], "");
  const release = join(["#[no_mangle]\npub unsafe extern \"C\" fn ", free, "(result: ", status, ") {\n",
    "    unsafe { if result.ok != 0 { ", success, " } else { ",
    "jayess_free_buffer(result.error); } }\n}\n"], "");
  return { type: status, result, release, prototype: cPrototype(free, mutable([status]), "()") };
}
