import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("Rust type and const paths resolve through declared modules in either scope", () => {
  const source = `
    const OFFSET: usize = 1;
    mod types;
    mod unused;
    mod outer {
      const WIDTH: usize = 2;
      mod inner {
        type Item = i16;
        pub fn run(input: crate::types::Pattern<self::Item, { super::WIDTH + super::super::OFFSET }>)
          -> [u8; crate::types::WIDTH] { loop {} }
      }
      pub use self::inner::run;
    }
    pub use self::outer::run;
  `;
  const visited = [];
  const signatures = rustExports(source, {
    loadModule(path) {
      visited.push(path.join("::"));
      return "pub(super) const WIDTH: usize = 4; pub(crate) type Pattern<T, const N: usize> = ([T; N], [bool; self::WIDTH]);";
    },
  });
  assert.deepEqual(signatures, { run: { parameters: ["([i16; 3],[bool; 4])"], result: "[u8; 4]" } });
  assert.deepEqual(visited, ["types"]);
});

test("Rust type and const paths reject missing modules and cross-module cycles", () => {
  assert.deepEqual(rustExports(`
    mod left {
      const COUNT: usize = super::right::COUNT;
      type Row = super::right::Row;
    }
    mod right {
      const COUNT: usize = super::left::COUNT;
      type Row = super::left::Row;
    }
    pub fn cyclic_type(input: crate::left::Row) {}
    pub fn cyclic_length(input: [u8; crate::right::COUNT]) {}
    pub fn missing(input: crate::missing::Row) {}
    pub fn too_many_parents(input: super::right::Row) {}
    pub fn valid() -> u8 { 42 }
  `), { valid: { parameters: [], result: "u8" } });
});
