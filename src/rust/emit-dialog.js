import { iterationPlan } from "../semantic/check-iteration.js";
import { isUnionType } from "../semantic/value-types.js";
import { dialogFiles } from "../stdlib/dialog.js";
import { emitDeferredTask } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { readField } from "./emit-object.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { emitValueIterator } from "./emit-value-iterator.js";

function field(source, type, name) {
  const index = type.fields.findIndex(([key]) => key === name);
  if (index < 0) return undefined;
  return { value: readField(source, { index, type: type.fields[index][1] }), type: type.fields[index][1] };
}

function filters(input) {
  if (!input) return "Vec::new()";
  const plan = iterationPlan("of", input.type);
  if (plan.iteration.types?.length === 0) return `{ let _ = ${input.value}; Vec::new() }`;
  const row = (ref, type) => {
    const name = field(ref, type, "name").value;
    const extensions = field(ref, type, "extensions");
    const plan = iterationPlan("of", extensions.type);
    const values = plan.iteration.types?.length === 0 ? "Vec::new()"
      : `(${emitValueIterator("ext", plan.iteration, plan.element)}).map(|item| item.to_string()).collect()`;
    return `{ let name = ${name}; let ext = ${extensions.value}; (name.to_string(), ${values}) }`;
  };
  const value = isUnionType(plan.element) ? matchUnion("filter", plan.element, "item", row) : row("filter", plan.element);
  return `{
    let list = ${input.value};
    (${emitValueIterator("list", plan.iteration, plan.element)}).map(|filter| ${value}).collect()
  }`;
}

export function emitDialog(operation, args, [options], result) {
  return emitDeferredTask(args, ([input]) => {
    const name = operation.slice("dialog.".length);
    const complete = (call) => `${call}.unwrap_or_else(|error| {
      ${emitThrow(`format!("${operation}: {}", error)`)}
    })`;
    const option = (key) => field("options", options, key);
    const string = (key) => {
      const value = option(key);
      return value ? `Some((${value.value}).to_string())` : "None";
    };
    if (name === "message") return `{
      let options = ${input};
      let options = crate::jayess_dialog::Message {
        title: ${string("title")}, message: ${string("message")}, detail: ${string("detail")},
        kind: ${string("kind")}, buttons: ${string("buttons")},
      };
      std::rc::Rc::<str>::from(${complete("crate::jayess_dialog::message(options)")})
    }`;
    const multiple = option("multiple");
    const action = { openFile: "open", saveFile: "save", openDirectory: "directory" }[name];
    const type = result.result;
    const single = convertValue("std::rc::Rc::<str>::from(paths.remove(0))", "string", type);
    const many = multiple ? convertValue("std::rc::Rc::new(paths.into_iter().map(std::rc::Rc::<str>::from).collect::<Vec<_>>())", dialogFiles, type) : "";
    return `{
      let options = ${input};
      let multiple = ${multiple?.value ?? "false"};
      let options = crate::jayess_dialog::Picker {
        title: ${string("title")}, directory: ${string("defaultPath")},
        filename: ${string("defaultName")}, filters: ${filters(option("filters"))},
      };
      let paths = ${complete(`crate::jayess_dialog::pick(options, if multiple { "multiple" } else { "${action}" })`)};
      match paths {
        ${multiple ? `Some(paths) if multiple && !paths.is_empty() => ${many},` : ""}
        Some(mut paths) if !paths.is_empty() => ${single},
        _ => None,
      }
    }`;
  });
}
