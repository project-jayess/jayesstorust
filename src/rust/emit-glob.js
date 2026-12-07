import { emitFilesystem } from "./emit-filesystem.js";

// A repeat token can match either nothing or one more input item.
const matcher = `
  fn wildcard<T, P>(
    input: &[T], pattern: impl IntoIterator<Item = P>,
    repeats: impl Fn(&P) -> bool, accepts: impl Fn(&P, &T) -> bool,
  ) -> bool {
    let mut reachable = vec![false; input.len() + 1];
    reachable[0] = true;
    for token in pattern {
      if repeats(&token) {
        for index in 1..reachable.len() {
          reachable[index] |= reachable[index - 1];
        }
      } else {
        for index in (1..reachable.len()).rev() {
          reachable[index] = reachable[index - 1] && accepts(&token, &input[index - 1]);
        }
        reachable[0] = false;
      }
    }
    reachable[input.len()]
  }

  fn segments(path: &str) -> Vec<&str> {
    path.split(['/', '\\\\']).filter(|part| !part.is_empty()).collect()
  }

  fn matches(path: &str, pattern: &[&str]) -> bool {
    wildcard(&segments(path), pattern.iter().copied(), |part| *part == "**", |part, value| {
      let characters: Vec<_> = value.chars().collect();
      wildcard(&characters, part.chars(), |token| *token == '*',
        |token, character| *token == '?' || token == character)
    })
  }
`;

export function emitGlob(operation, [input, pattern]) {
  const result = operation === "glob.matches" ? "matches(&input, &pattern)" : `
    let entries = ${emitFilesystem("fs.walkSync", ["input"], "glob.globSync")};
    std::rc::Rc::new(entries.iter().filter_map(|entry| {
      let relative = entry.borrow().1.clone();
      matches(&relative, &pattern).then_some(relative)
    }).collect::<Vec<_>>())
  `;
  return `{
    let input = ${input};
    let pattern = ${pattern};
    ${matcher}
    let pattern = segments(&pattern);
    ${result}
  }`;
}
