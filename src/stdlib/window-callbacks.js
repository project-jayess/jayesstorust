import { functionType } from "../semantic/value-types.js";

export function windowCallbackBuiltins({ native, window, event, batch }) {
  const listener = functionType([event, window], "null");
  const frame = functionType([window], "null");
  const callback = (symbol, parameterTypes, returnType, stored, module = "callbacks") => {
    const operation = {
      ...native(symbol, parameterTypes, returnType),
      rustPath: `crate::jayess_window_${module}::${symbol}`,
    };
    if (!stored) return operation;
    return {
      ...operation,
      checkArguments(args, check, fail) {
        const types = args.map((arg, index) => check(arg, parameterTypes[index]));
        if (!types.at(-1)?.storageSafe) fail(args.at(-1), "Stored window callbacks require cycle-safe captures");
        return types;
      },
    };
  };

  return {
    dispatch: callback("dispatch_registered", [window], batch),
    entries: [
      ["addEventListener", callback("add_listener", [window, "string", listener], { ...listener, storageSafe: true }, true)],
      ["removeEventListener", callback("remove_listener", [window, "string", listener], "number")],
      ["requestFrame", callback("request_frame", [window, frame], "number", true)],
      ["cancelFrame", callback("cancel_frame", [window, "number"], "boolean", false, "frame_schedule")],
      ["runFrame", callback("dispatch_registered", [window], batch)],
    ],
  };
}
