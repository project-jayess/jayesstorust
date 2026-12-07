import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("Rust const argument blocks compose with aliases, return types, and scoped names", () => {
  assert.deepEqual(rustExports(`
    const WIDTH: usize = 2;
    type Row<T, const N: usize> = [T; N];
    type Two = Row<i16, { crate::WIDTH * 2 - 2 }>;
    mod inner {
      const WIDTH: usize = 1;
      pub fn relay(input: &crate::Row<i16, { (WIDTH + 3) % 3 }>)
        -> crate::Row<i16, { WIDTH + crate::WIDTH }> { loop {} }
    }
    pub use self::inner::relay;
    pub fn inline(input: [bool; { WIDTH + 1 }]) -> Two { loop {} }
    pub fn overflow(input: Row<i16, { 0xffff_ffff + 1 }>) {}
    pub fn zero_divisor(input: Row<i16, { WIDTH / 0 }>) {}
    pub fn call(input: Row<i16, { WIDTH.checked_add(1).unwrap() }>) {}
  `), {
    relay: { parameters: ["&[i16; 1]"], result: "[i16; 3]" },
    inline: { parameters: ["[bool; 3]"], result: "[i16; 2]" },
  });
});
