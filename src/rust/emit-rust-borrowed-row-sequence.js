import { collectRustSequenceRows } from "./emit-rust-sequence-rows.js";

function transformRow(plan, value, borrowing) {
  if (plan.kind === "owned") return borrowing ? `${value}.take().expect("Rust row field already moved")` : `Some(${value})`;
  if (plan.kind === "borrowed") {
    if (!borrowing) return value;
    return plan.view ? `${value}.${plan.view}()` : `&*${value}`;
  }
  if (plan.kind === "option") {
    const option = borrowing ? `${value}.as_mut()` : value;
    return `${option}.map(|item| ${transformRow(plan.inner, "item", borrowing)})`;
  }
  if (plan.kind === "sequence") {
    const iterator = borrowing ? "iter_mut" : "into_iter";
    const item = transformRow(plan.inner, "item", borrowing);
    const collect = `${value}.${iterator}().map(|item| ${item}).collect::<Vec<_>>()`;
    return borrowing && plan.boxed ? `${collect}.into_boxed_slice()` : collect;
  }
  if (plan.kind === "owner") {
    const inner = transformRow(plan.inner, value, borrowing);
    return borrowing ? `${plan.constructor}(${inner})` : inner;
  }

  const names = plan.fields.map((_, index) => `field_${index}`);
  const aggregate = (fields, array = false) => {
    const items = fields.map((field) => `${field},`).join(" ");
    return array ? `[${items}]` : `(${items})`;
  };
  const fields = plan.fields.map((field, index) => transformRow(field, names[index], borrowing));
  return `{ let ${aggregate(names)} = ${value}; ${aggregate(fields, borrowing && plan.array)} }`;
}

export function prepareRustBorrowedRowSequence(plan, value, setup, lifted, prepare) {
  const rowSetup = [];
  const converted = prepare(plan.storage, "item", rowSetup);
  const owned = collectRustSequenceRows(value, lifted, false, (row) => `{
    let item = ${row}.clone();
    ${rowSetup.join(" ")}
    let row: ${plan.storage} = ${converted};
    ${transformRow(plan, "row", false)}
  }`);
  const storage = `${value}_rows`;
  // Finish allocating backing values before constructing any rows that borrow them.
  setup.push(`let mut ${storage} = ${owned};`);
  const collect = (rows) => `${rows}.iter_mut().map(|row| ${transformRow(plan, "row", true)}).collect::<Vec<_>>()`;
  return lifted ? `${storage}.as_mut().map(|rows| ${collect("rows")})` : collect(storage);
}
