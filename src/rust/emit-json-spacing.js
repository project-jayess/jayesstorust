import { emitThrow } from "./emit-exceptions.js";

export function emitJsonSpacing(indent) {
  const invalid = emitThrow('"json.stringifyPretty: expected a nonnegative whole indent in range"');
  const oversized = emitThrow('"json.stringifyPretty: indentation is too large"');
  return `
    let indent: f64 = ${indent};
    if indent.fract() != 0.0 || indent < 0.0 || indent >= usize::MAX as f64 { ${invalid} }
    let indent = indent as usize;
    let newline = |depth: usize, output: &mut String| {
      if indent == 0 { return; }
      let spaces = indent.checked_mul(depth).unwrap_or_else(|| { ${oversized} });
      output.try_reserve(spaces.saturating_add(1)).unwrap_or_else(|_| { ${oversized} });
      output.push('\\n');
      output.extend(std::iter::repeat(' ').take(spaces));
    };
    let prefix = |depth, first: &mut bool, output: &mut String| {
      if !*first { output.push(','); }
      *first = false;
      newline(depth, output);
    };
    let close = |delimiter, depth, first: bool, output: &mut String| {
      if !first { newline(depth, output); }
      output.push(delimiter);
    };
  `;
}
