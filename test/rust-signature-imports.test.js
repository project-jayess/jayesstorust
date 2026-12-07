import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("Rust signature discovery follows grouped type and const imports through renames", () => {
  assert.deepEqual(rustExports(`
    mod layout {
      pub(super) type Row<T, const N: usize> = [T; N];
      pub(super) const SIZE: usize = 2;
      pub(super) const Option: usize = 1;
    }
    use self::layout::{Row as Pair, SIZE as WIDTH, Option};
    mod scoring {
      use super::{Pair as Row, WIDTH};
      type Score = i16;
      pub fn score(value: &Row<Score, { WIDTH + 1 }>) -> [u8; WIDTH] { loop {} }
    }
    pub use self::scoring::score;
    pub fn optional(value: Option<bool>) {}
  `), {
    score: { parameters: ["&[i16; 3]"], result: "[u8; 2]" },
    optional: { parameters: ["Option<bool>"], result: "()" },
  });
});

test("Rust signature imports preserve local shadows and reject conditional imports and cycles", () => {
  assert.deepEqual(rustExports(`
    mod layout { pub(super) type Row<T> = [T; 1]; }
    use self::layout::Row as Option;
    #[cfg(windows)]
    use self::layout::Row as Conditional;
    use self::CycleB as CycleA;
    use self::CycleA as CycleB;
    pub fn shadow(value: Option<i16>) {}
    pub fn conditional(value: Conditional<i16>) {}
    pub fn cyclic(value: CycleA<i16>) {}
  `), { shadow: { parameters: ["[i16; 1]"], result: "()" } });
});
