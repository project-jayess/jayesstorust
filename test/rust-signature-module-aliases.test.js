import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("Rust signature paths follow renamed modules to generic types and constants", () => {
  const source = `
    #[path = "layout_data.rs"]
    mod data;
    mod unused;
    use self::data as shared;
    mod scoring {
      use super::shared as layout;
      pub fn score(value: &layout::Row<i16, { layout::WIDTH + 1 }>)
        -> [u8; super::shared::WIDTH] { loop {} }
    }
    pub use self::scoring::score;
    pub fn direct(value: data::Row<bool, data::WIDTH>) {}
  `;
  const visited = [];
  const signatures = rustExports(source, {
    loadModule(path, paths) {
      visited.push([path, paths]);
      return "pub(super) type Row<T, const N: usize> = [T; N]; pub(super) const WIDTH: usize = 2;";
    },
  });
  assert.deepEqual(signatures, {
    score: { parameters: ["&[i16; 3]"], result: "[u8; 2]" },
    direct: { parameters: ["[bool; 2]"], result: "()" },
  });
  assert.deepEqual(visited, [[["data"], ["layout_data.rs"]]]);
});

test("Rust signature paths stop at cyclic and conditional module aliases", () => {
  assert.deepEqual(rustExports(`
    mod data { pub(super) type Row = [i16; 2]; }
    use self::right as left;
    use self::left as right;
    #[cfg(windows)]
    use self::data as conditional;
    pub fn cyclic(value: left::Row) {}
    pub fn gated(value: conditional::Row) {}
    pub fn valid(value: std::string::String) {}
  `), { valid: { parameters: ["String"], result: "()" } });
});
