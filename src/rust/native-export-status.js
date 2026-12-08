import { exceptionMessage } from "./exception-payload.js";
import { nativeExportBuffer } from "./native-export-buffers.js";

export function nativeExportStatus(name, abi, init, typedThrows) {
  const status = `JayessStatus_${name}`;
  const error = nativeExportBuffer("string", "message", false);
  const fields = [["ok", "u8"]];
  if (abi.abiType) fields.push(["value", abi.abiType]);
  fields.push(["error", error.abiType]);
  const declarations = [...(abi.declarations ?? (abi.declaration ? [abi.declaration] : [])),
    ...error.declarations, { name: status, fields }];
  const success = abi.abiType ? "Ok(value)" : "Ok(())";
  const typedMessage = typedThrows
    ? "let typed_message = payload.downcast_mut::<crate::JayessTypedThrow>().map(|value| value.describe());\n            "
    : "";
  const message = typedThrows
    ? `typed_message.as_deref().or_else(|| ${exceptionMessage("payload")})` : exceptionMessage("payload");
  const result = `match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        ${init}${abi.result}
    })) {
        ${success} => ${status} { ok: 1, ${abi.abiType ? "value, " : ""}error: Default::default() },
        Err(${typedThrows ? "mut " : ""}payload) => {
            ${typedMessage}let message = ${message}
                .or_else(|| payload.downcast_ref::<String>().map(String::as_str))
                .or_else(|| payload.downcast_ref::<&'static str>().copied())
                .unwrap_or("native export panicked");
            ${status} { error: ${error.result}, ..Default::default() }
        }
    }`;
  const dispose = (value) => `if ${value}.ok != 0 {
      ${abi.dispose?.(`${value}.value`) ?? ""}
    } else { ${error.dispose(`${value}.error`)} }`;
  return { abiType: status, suffix: ` -> ${status}`, declarations, result, dispose };
}
