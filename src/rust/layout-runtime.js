export const layoutRuntime = `
type JayessRect = (f64, f64, f64, f64);

fn valid_layout_rect((x, y, width, height): JayessRect) -> bool {
    [x, y, width, height, x + width, y + height].into_iter().all(f64::is_finite) && width >= 0.0 && height >= 0.0
}

fn jayess_layout_contains((x, y, width, height): JayessRect, px: f64, py: f64) -> bool {
    x <= px && px < x + width && y <= py && py < y + height
}

fn jayess_layout_intersect(left: JayessRect, right: JayessRect) -> Option<JayessRect> {
    let x = left.0.max(right.0);
    let y = left.1.max(right.1);
    let width = (left.0 + left.2).min(right.0 + right.2) - x;
    let height = (left.1 + left.3).min(right.1 + right.3) - y;
    (width > 0.0 && height > 0.0).then_some((x, y, width, height))
}

fn jayess_layout_inset((x, y, width, height): JayessRect, inset: f64) -> JayessRect {
    let dx = inset.min(width / 2.0);
    let dy = inset.min(height / 2.0);
    (x + dx, y + dy, width - 2.0 * dx, height - 2.0 * dy)
}

fn jayess_layout_grid((x, y, width, height): JayessRect, columns: f64, rows: f64) -> Result<Vec<JayessRect>, &'static str> {
    let count = |value: f64| {
        if value.fract() != 0.0 || value < 1.0 || value >= usize::MAX as f64 {
            return Err("expected positive whole cell counts in range");
        }
        Ok(value as usize)
    };
    let (columns, rows) = (count(columns)?, count(rows)?);
    let size = columns.checked_mul(rows).ok_or("too many cells")?;
    let mut cells = Vec::new();
    cells.try_reserve_exact(size).map_err(|_| "too many cells")?;
    let boundary = |span: f64, index, count| span * (index as f64 / count as f64);
    for row in 0..rows {
        let top = boundary(height, row, rows);
        let bottom = boundary(height, row + 1, rows);
        for column in 0..columns {
            let left = boundary(width, column, columns);
            let right = boundary(width, column + 1, columns);
            cells.push((x + left, y + top, right - left, bottom - top));
        }
    }
    Ok(cells)
}
`;
