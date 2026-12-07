import { iterationPlan } from "../semantic/check-iteration.js";
import { isUnionType } from "../semantic/value-types.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { readField } from "./emit-object.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { matchUnion } from "./emit-union.js";
import { tarAppend } from "./tar-append.js";

export function emitTarCreate(input, type, operation) {
  const plan = iterationPlan("of", type);
  const fail = (message) => emitThrow(`"${operation}: ${message}"`);
  const complete = (code) => `${code}.unwrap_or_else(|error| {
    ${emitThrow(`format!("${operation}: {}", error)`)}
  })`;
  const prepare = (row, record) => {
    const field = (name, fallback) => {
      const index = record.fields.findIndex(([key]) => key === name);
      return index < 0 ? fallback : readField(row, { index, type: record.fields[index][1] });
    };
    const bytes = field("bytes");
    const text = field("text");
    return `{
      let path = ${field("path")};
      let kind = ${field("type", 'std::rc::Rc::<str>::from("file")')};
      let directory = match kind.as_ref() {
        "directory" => true,
        "file" => false,
        _ => { ${fail("unsupported entry type")} }
      };
      ${bytes || text ? `if directory { ${fail("directory entries cannot have a body")} }` : ""}
      let mode: f64 = ${field("mode", "if directory { 493.0 } else { 420.0 }")};
      let mtime: f64 = ${field("mtime", "0.0")};
      let data = ${bytes ? `(${bytes}).borrow().clone()` : text ? `(${text}).as_bytes().to_vec()` : "Vec::new()"};
      (path, directory, mode, mtime, data)
    }`;
  };
  const row = () => isUnionType(plan.element) ? matchUnion("row", plan.element, "item", prepare)
    : prepare("row", plan.element);
  const loop = plan.iteration.types?.length === 0 ? "" : `
    for row in ${emitValueIterator("rows", plan.iteration, plan.element)} {
      let (path, directory, mode, mtime, data) = ${row()};
      if !paths.insert(path.clone()) { ${fail("duplicate entry path")} }
      append_entry(&mut builder, &path, directory, mode, mtime, &data);
    }`;
  return `{
    let rows = ${input};
    ${tarAppend(operation)}
    let mut paths = std::collections::BTreeSet::<std::rc::Rc<str>>::new();
    let mut builder = jayess_tar::Builder::new(Vec::new());
    ${loop}
    ${emitBytesValue(complete("builder.into_inner()"))}
  }`;
}
