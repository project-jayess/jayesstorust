// A repeat token can match either nothing or one more input item.
export const globMatcher = `
  fn glob_wildcard<T, P>(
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

  fn glob_segments(path: &str) -> Vec<&str> {
    path.split(['/', '\\\\']).filter(|part| !part.is_empty()).collect()
  }

  fn glob_matches_path(path: &str, pattern: &[&str]) -> bool {
    glob_wildcard(&glob_segments(path), pattern.iter().copied(), |part| *part == "**", |part, value| {
      let characters: Vec<_> = value.chars().collect();
      glob_wildcard(&characters, part.chars(), |token| *token == '*',
        |token, character| *token == '?' || token == character)
    })
  }
`;
