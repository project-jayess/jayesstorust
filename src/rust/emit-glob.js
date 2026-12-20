import { emitFilesystem } from "./emit-filesystem.js";
import { globMatcher } from "./glob-runtime.js";

export function emitGlob(operation, [input, pattern]) {
  const result = operation === "glob.matches" ? "glob_matches_path(&input, &pattern)" : `
    let entries = ${emitFilesystem("fs.walkSync", ["input"], "glob.globSync")};
    std::rc::Rc::new(entries.iter().filter_map(|entry| {
      let relative = entry.borrow().1.clone();
      glob_matches_path(&relative, &pattern).then_some(relative)
    }).collect::<Vec<_>>())
  `;
  return `{
    let input = ${input};
    let pattern = ${pattern};
    ${globMatcher}
    let pattern = glob_segments(&pattern);
    ${result}
  }`;
}
