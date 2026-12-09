import { functionType, nullable, recordType, sequenceType } from "../semantic/value-types.js";
import { projectWindowInput } from "./window-event-type.js";
import { sceneQuerySupport } from "./scene-query.js";

const dispatchSupport = {
  module: "jayess_scene_dispatch",
  source: new URL("../rust/runtime/scene-dispatch.rs", import.meta.url),
};
const scrollInputSupport = {
  module: "jayess_scene_scroll_input",
  source: new URL("../rust/runtime/scene-scroll-input.rs", import.meta.url),
};
const surface = "rasterSurface";
const event = recordType([
  ["type", "string"], ["targetId", "string"],
  ["x", nullable("number")], ["y", nullable("number")],
  ["button", nullable("string")], ["pressed", "boolean"],
]);
const listener = functionType([event, surface], "null");
const input = projectWindowInput([
  "type", "x", "y", "button", "key", "text", "ctrlKey", "shiftKey", "altKey", "metaKey",
  "deltaX", "deltaY", "deltaMode", "isComposing",
]);

export function sceneEventBuiltins(dependencies) {
  const native = (name, module, parameterTypes, returnType) => ({
    rustPath: `crate::jayess_scene_${module}::${name}`,
    dependencies, parameterTypes, returnType,
  });
  const parameters = [surface, "string", listener];
  return [
    ["addEventListener", {
      ...native("add_listener", "interaction", parameters, { ...listener, storageSafe: true }),
      checkArguments(args, check, fail) {
        const types = args.map((arg, index) => check(arg, parameters[index]));
        if (!types.at(-1)?.storageSafe) fail(args.at(-1), "Stored scene listeners require cycle-safe captures");
        return types;
      },
    }],
    ["removeEventListener", native("remove_listener", "interaction", parameters, "number")],
    ["dispatchEvent", {
      ...native("dispatch", "dispatch", [surface, input], sequenceType(event)),
      runtimeSupport: [...sceneQuerySupport, dispatchSupport, scrollInputSupport],
    }],
    ["selectedText", native("selected_text", "text_edit", [surface], nullable("string"))],
    ["tickTextCursor", native("tick_text_cursor", "text_edit", [surface], "boolean")],
  ];
}
