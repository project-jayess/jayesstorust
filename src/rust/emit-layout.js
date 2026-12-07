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
    if ![x, y, width, height, x + width, y + height].into_iter().all(f64::is_finite)
      || width < 0.0 || height < 0.0 { ${invalid} }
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
      return `${area}
        x <= ${second} && ${second} < x + width && y <= ${third} && ${third} < y + height`;
    case "intersect":
      return `${area}
        let (other_x, other_y, other_width, other_height) = checked(${second});
        let right = (x + width).min(other_x + other_width);
        let bottom = (y + height).min(other_y + other_height);
        let x = x.max(other_x);
        let y = y.max(other_y);
        if right <= x || bottom <= y { None } else {
          let width = right - x; let height = bottom - y;
          Some(${construct})
        }`;
    case "inset":
      return `${area}
        let inset: f64 = ${second};
        if !inset.is_finite() { ${emitThrow('"layout.inset: expected a finite amount"')} }
        let x_inset = inset.min(width / 2.0);
        let y_inset = inset.min(height / 2.0);
        let ${rectangle} = checked((x + x_inset, y + y_inset, width - 2.0 * x_inset, height - 2.0 * y_inset));
        ${construct}`;
    case "row": return `${area} ${grid(second, "1.0", name)}`;
    case "column": return `${area} ${grid("1.0", second, name)}`;
    case "grid": return `${area} ${grid(second, third, name)}`;
    default: throw new TypeError(`Unsupported layout intrinsic: ${name}`);
  }
}

function grid(columns, rows, operation) {
  const oversized = emitThrow(`"layout.${operation}: too many cells"`);
  return `let count = |value: f64| {
    if value.fract() != 0.0 || value < 1.0 || value >= usize::MAX as f64 {
      ${emitThrow(`"layout.${operation}: expected positive whole cell counts in range"`)}
    }
    value as usize
  };
  let columns = count(${columns}); let rows = count(${rows});
  let size = columns.checked_mul(rows).unwrap_or_else(|| { ${oversized} });
  let mut cells = Vec::new();
  cells.try_reserve_exact(size).unwrap_or_else(|_| { ${oversized} });
  let boundary = |span: f64, index, count| span * (index as f64 / count as f64);
  for row in 0..rows {
    let top = boundary(height, row, rows);
    let bottom = boundary(height, row + 1, rows);
    for column in 0..columns {
      let left = boundary(width, column, columns);
      let right = boundary(width, column + 1, columns);
      cells.push(${emitAggregate(["x + left", "y + top", "right - left", "bottom - top"])});
    }
  }
  std::rc::Rc::new(cells)`;
}
