import { join, length, mutable, pop, push } from "jayess:array";
import { ownedNativeBuffer, readNativeBuffer } from "../rust/native-abi-buffer-runtime.js";
import { cHeader, cPrototype, hasLayout, rustLayouts } from "./native-abi-layouts.js";
import { checkedExport } from "./emit-library-status.js";
import { abiSequenceMemory, pendingAbiAllocations, stagedAbiBuffer } from "./emit-abi-allocations.js";
import { nativeExportPlan } from "./native-export-plan.js";
import { quote } from "./rust-text.js";

function initializer(calls) {
  if (length(calls) === 0) { return ""; }
  return join([`
std::thread_local! {
    static JAYESS_INIT_STATE: std::cell::Cell<u8> = const { std::cell::Cell::new(0) };
}

fn jayess_initialize() {
    match JAYESS_INIT_STATE.with(|state| state.get()) {
        2 => return,
        1 => runtime::fault("Jayess module initialization did not complete"),
        _ => (),
    }
    JAYESS_INIT_STATE.with(|state| state.set(1));
`, join(calls, ""), "    JAYESS_INIT_STATE.with(|state| state.set(2));\n}\n"], "");
}

function ordinaryExport(name, shape, invoke) {
  if (!shape.aggregate || shape.release === "") {
    return { type: shape.rust, result: invoke, release: "", prototype: "" };
  }
  const release = join(["jayess_free_return_", name], "");
  const rust = join(["#[no_mangle]\npub unsafe extern \"C\" fn ", release, "(value: ", shape.rust,
    ") {\n    unsafe { ", shape.release, " }\n}\n"], "");
  return { type: shape.rust, result: invoke, release: rust, prototype: cPrototype(release, mutable([shape.rust]), "()") };
}

function emitWrapper(plan, entry, index, initialize) {
  const parameters = mutable([""]);
  const args = mutable([""]);
  const types = mutable([""]);
  pop(parameters);
  pop(args);
  pop(types);
  var position = 0;
  var unsafeInput = false;
  for (const parameter of entry.parameters) {
    const name = join(["arg_", position], "");
    push(parameters, join([name, ": ", parameter.rust], ""));
    push(types, parameter.rust);
    push(args, parameter.conversion);
    unsafeInput = unsafeInput || parameter.borrowed;
    position = position + 1;
  }
  const result = entry.result;
  const convert = result.release === "" ? result.conversion
    : join(["let mut jayess_pending = JayessPendingAllocations::default();\n    let converted = ", result.conversion,
      ";\n    jayess_pending.transfer();\n    converted"], "");
  const call = join([initialize ? "    jayess_initialize();\n" : "",
    "    let value = ", entry.target, "(vec![", join(args, ", "), "]);\n    ", convert], "");
  const status = plan.checked ? checkedExport(plan.layouts, entry.name, entry.result, call)
    : ordinaryExport(entry.name, result, call);
  const suffix = status.type === "()" ? "" : join([" -> ", status.type], "");
  const rust = join(["#[export_name = ", quote(entry.name), "]\npub ", unsafeInput ? "unsafe " : "", "extern \"C\" fn jayess_export_",
    index, "(", join(parameters, ", "), ")", suffix, " {\n    ", status.result, "\n}\n", status.release, "\n"], "");
  return { rust, prototypes: join([cPrototype(entry.name, types, status.type), status.prototype], "") };
}

export function emitLibrary(module, exports, settings, calls) {
  const plan = nativeExportPlan(module, exports, settings);
  const wrappers = mutable([""]);
  const prototypes = mutable([""]);
  const initialize = initializer(calls);
  var index = 0;
  var pending = false;
  for (const entry of plan.entries) {
    const wrapper = emitWrapper(plan, entry, index, initialize !== "");
    push(wrappers, wrapper.rust);
    push(prototypes, wrapper.prototypes);
    if (entry.result.release !== "") { pending = true; }
    index = index + 1;
  }
  const own = hasLayout(plan.layouts, "JayessOwnedBuffer");
  if (own) { push(prototypes, cPrototype("jayess_free_buffer", mutable(["JayessOwnedBuffer"]), "()")); }
  const rust = join([rustLayouts(plan.layouts), initialize,
    hasLayout(plan.layouts, "JayessBufferView") ? readNativeBuffer : "",
    own ? ownedNativeBuffer : "", abiSequenceMemory(),
    pending ? pendingAbiAllocations() : "", pending && own ? stagedAbiBuffer() : "",
    "\n", join(wrappers, "")], "");
  return { rust, header: cHeader(plan.layouts, prototypes) };
}
