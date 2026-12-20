export const runtimeLayout = `
const RECT_FIELDS: [&str; 4] = ["x", "y", "width", "height"];

fn checked_rect(rect: JayessRect, operation: &str) -> JayessRect {
    if !valid_layout_rect(rect) { fault(&format!("{operation}: expected a finite rectangle with nonnegative dimensions")); }
    rect
}

fn layout_value(rect: JayessRect) -> V { number_record(RECT_FIELDS, rect) }
fn layout_fields(value: &V, operation: &str) -> JayessRect { checked_rect(number_fields(value, RECT_FIELDS), operation) }

pub fn layout_rect(args: Vec<V>) -> V {
    layout_value(checked_rect((number(&args[0]), number(&args[1]), number(&args[2]), number(&args[3])), "layout.rect"))
}
pub fn layout_contains(args: Vec<V>) -> V {
    V::Bool(jayess_layout_contains(layout_fields(&args[0], "layout.contains"), number(&args[1]), number(&args[2])))
}
pub fn layout_intersect(args: Vec<V>) -> V {
    let operation = "layout.intersect";
    jayess_layout_intersect(layout_fields(&args[0], operation), layout_fields(&args[1], operation)).map_or(V::Null, layout_value)
}
pub fn layout_inset(args: Vec<V>) -> V {
    let operation = "layout.inset";
    let rect = layout_fields(&args[0], operation);
    let inset = number(&args[1]);
    if !inset.is_finite() { fault("layout.inset: expected a finite amount"); }
    layout_value(checked_rect(jayess_layout_inset(rect, inset), operation))
}

fn layout_cells(value: &V, columns: f64, rows: f64, operation: &str) -> V {
    let cells = jayess_layout_grid(layout_fields(value, operation), columns, rows)
        .unwrap_or_else(|error| fault(&format!("{operation}: {error}")));
    V::sequence(cells.into_iter().map(layout_value).collect())
}

pub fn layout_row(args: Vec<V>) -> V { layout_cells(&args[0], number(&args[1]), 1.0, "layout.row") }
pub fn layout_column(args: Vec<V>) -> V { layout_cells(&args[0], 1.0, number(&args[1]), "layout.column") }
pub fn layout_grid(args: Vec<V>) -> V { layout_cells(&args[0], number(&args[1]), number(&args[2]), "layout.grid") }
`;
