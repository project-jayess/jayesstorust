import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("Rust aliases resolve arguments at the use site and their body at the declaration", () => {
  assert.deepEqual(rustExports(`
    const WIDTH: usize = 2;
    type String = i16;
    type Row<T, const N: usize> = [T; N];
    type SizedRow<T, const N: usize> = (Row<T, N>, Row<String, WIDTH>);
    mod inner {
      const WIDTH: usize = 3;
      type Item = String;
      pub fn relay(value: crate::SizedRow<Item, WIDTH>) { }
    }
    pub use self::inner::relay;
  `), {
    relay: { parameters: ["([String; 3],[i16; 2])"], result: "()" },
  });
});
