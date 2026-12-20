import { join } from "jayess:array";
import { csvParser, csvWriter } from "../rust/csv-runtime.js";
import { globMatcher } from "../rust/glob-runtime.js";

export function runtimeDataText() {
  return join([csvParser, csvWriter, globMatcher, `
pub fn csv_parse(args: Vec<V>) -> V {
    let rows = parse_csv(text(&args[0]), V::text, V::sequence).unwrap_or_else(|error| fault(error));
    V::sequence(rows)
}

pub fn csv_stringify(args: Vec<V>) -> V {
    let mut output = String::new();
    with_items(&args[0], |rows| {
        for (index, row) in rows.iter().enumerate() {
            if index > 0 { output.push('\\n'); }
            with_items(row, |cells| {
                if cells.is_empty() { append_csv_cell(&mut output, ""); }
                for (column, cell) in cells.iter().enumerate() {
                    if column > 0 { output.push(','); }
                    append_csv_cell(&mut output, text(cell));
                }
            });
        }
    });
    V::text(output)
}

pub fn glob_matches(args: Vec<V>) -> V {
    V::Bool(glob_matches_path(text(&args[0]), &glob_segments(text(&args[1]))))
}

pub fn glob_globSync(args: Vec<V>) -> V {
    let pattern = glob_segments(text(&args[1]));
    let entries = io_result(walk_file_tree(text(&args[0])), "glob.globSync");
    V::sequence(entries.into_iter().filter_map(|entry| {
        glob_matches_path(&entry.relative, &pattern).then(|| V::text(entry.relative))
    }).collect())
}
`], "");
}
