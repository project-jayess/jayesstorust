import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";

const rectangle = "(x, y, width, height)";
const tuple = "(f64, f64, f64, f64)";

export function emitLayout(operation, args) {
  const name = operation.slice("layout.".length);
  const values = args.map((_, index) => `arg${index}`);
  const setup = args.map((expression, index) => `let ${values[index]} = ${expression};`).join(" ");
  const invalid = emitThrow(`"${operation}: expected a finite rectangle with nonnegative dimensions"`);
  const validation = `let checked = |${rectangle}: ${tuple}| {
    if !crate::valid_layout_rect(${rectangle}) { ${invalid} }
    ${rectangle}
  };`;
  return `{ ${setup} ${validation} ${layoutBody(name, values)} }`;
}

function layoutBody(name, [first, second, third, fourth]) {
  const construct = emitAggregate(["x", "y", "width", "height"]);
  if (name === "rect") return `let ${rectangle} = checked((${[first, second, third, fourth].join(", ")})); ${construct}`;
  const area = `let ${rectangle} = checked(${first});`;
  switch (name) {
    case "contains":
      return `crate::jayess_layout_contains(checked(${first}), ${second}, ${third})`;
    case "intersect":
      return `crate::jayess_layout_intersect(checked(${first}), checked(${second})).map(|${rectangle}| ${construct})`;
    case "inset":
      return `${area}
        let inset: f64 = ${second};
        if !inset.is_finite() { ${emitThrow('"layout.inset: expected a finite amount"')} }
        let ${rectangle} = checked(crate::jayess_layout_inset(${rectangle}, inset));
        ${construct}`;
    case "row": return `${area} ${grid(second, "1.0", name)}`;
    case "column": return `${area} ${grid("1.0", second, name)}`;
    case "grid": return `${area} ${grid(second, third, name)}`;
    default: throw new TypeError(`Unsupported layout intrinsic: ${name}`);
  }
}

function grid(columns, rows, operation) {
  return `let cells = crate::jayess_layout_grid(${rectangle}, ${columns}, ${rows}).unwrap_or_else(|error| {
    ${emitThrow(`format!("layout.${operation}: {error}")`)}
  });
  std::rc::Rc::new(cells.into_iter().map(|${rectangle}| ${emitAggregate(["x", "y", "width", "height"])}).collect::<Vec<_>>())`;
}
