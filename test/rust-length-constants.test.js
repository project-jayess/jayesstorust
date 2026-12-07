import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("fixed Rust lengths resolve unconditional usize constants in declared modules", () => {
  assert.deepEqual(rustExports(`
    #![allow(dead_code)]
    pub const WIDTH: usize = crate::BASE * 2;
    const BASE: usize = 1;
    const LOOP: usize = CYCLE;
    const CYCLE: usize = LOOP;
    #[cfg(windows)]
    pub const CONDITIONAL: usize = 3;
    pub const CALL: usize = get_width();
    mod other { pub const FOREIGN: usize = 5; }
    pub fn relay(input: &[i16; WIDTH]) -> [i16; crate::WIDTH + BASE] {}
    pub fn conditional(input: [i16; CONDITIONAL]) {}
    pub fn foreign(input: [i16; FOREIGN]) {}
    pub fn relative(input: [i16; other::FOREIGN]) {}
    pub fn external(input: [i16; external_crate::FOREIGN]) {}
    pub fn cycle(input: [i16; CYCLE]) {}
    pub fn dynamic(input: [i16; CALL]) {}
  `), {
    relay: { parameters: ["&[i16; 2]"], result: "[i16; 3]" },
    relative: { parameters: ["[i16; 5]"], result: "()" },
  });
});
