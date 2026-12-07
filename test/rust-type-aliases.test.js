import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("Rust discovery expands unconditional non-generic type aliases in supported signatures", () => {
  assert.deepEqual(rustExports(`
    const WIDTH: usize = 2;
    pub type Rows = [Row; WIDTH];
    type Row = (String, Option<i16>);
    type Cycle = Cycle;
    #[cfg(windows)]
    type Conditional = i16;
    pub fn relay(value: &Rows) -> crate::Rows {}
    pub fn nested(value: Vec<Row>) -> Option<Rows> {}
    pub fn foreign(value: other::Row) {}
    pub fn cycle(value: Cycle) {}
    pub fn conditional(value: Conditional) {}
  `), {
    relay: { parameters: ["&[(String,Option<i16>); 2]"], result: "[(String,Option<i16>); 2]" },
    nested: { parameters: ["Vec<(String,Option<i16>)>"], result: "Option<[(String,Option<i16>); 2]>" },
  });
});

test("Rust type aliases expand nested type arguments alongside lifetime arguments", () => {
  assert.deepEqual(rustExports(`
    type Generic<T> = Vec<T>;
    type Read<'a, T> = &'a T;
    type Row<T> = (T, Option<i16>);
    type Bounded<T: Clone> = Vec<T>;
    pub fn relay<'a>(value: Read<'a, Generic<Row<String>>>) -> Generic<Row<String>> {}
    pub fn nested(input: Generic<Generic<i16>>) {}
    pub fn invalid(input: Generic<'static>) {}
    pub fn bounded(input: Bounded<String>) {}
  `), {
    relay: { parameters: ["&Vec<(String,Option<i16>)>"], result: "Vec<(String,Option<i16>)>" },
    nested: { parameters: ["Vec<Vec<i16>>"], result: "()" },
  });
});

test("Rust type aliases substitute lifetime arguments and retain static borrows", () => {
  assert.deepEqual(rustExports(`
    type Text<'data> = Cow<'data, str>;
    type View<'owner, 'data> = &'owner Text<'data>;
    type Slice<'a> = &'a [u8];
    pub fn relay<'a, 'b>(value: crate::View<'a, 'b>) -> View<'a, 'b> {}
    pub fn elided(value: Slice) -> Slice {}
    pub fn static_value() -> View<'static, 'static> {}
    pub fn static_input(value: View<'static, 'static>) {}
    pub fn wrong_arity(value: View<'static>) {}
    pub fn type_argument(value: View<i16>) {}
  `), {
    relay: { parameters: ["&Cow<'_,str>"], result: "&Cow<'_,str>" },
    elided: { parameters: ["&[u8]"], result: "&[u8]" },
    static_value: { parameters: [], result: "&'static Cow<'static,str>" },
  });
});

test("Rust type aliases substitute usize constants in nested fixed-array shapes", () => {
  assert.deepEqual(rustExports(`
    const WIDTH: usize = 1 + 1;
    type Fixed<T, const N: usize> = [T; N];
    type View<'a, T, const N: usize> = &'a Fixed<T, N>;
    type Unsupported<const B: bool> = Option<bool>;
    pub fn rows<'a>(value: View<'a, Fixed<u8, WIDTH>, 0x3>) -> Fixed<i16, 3_usize> {}
    pub fn unknown(value: Fixed<i16, MISSING>) {}
    pub fn invalid(value: Fixed<i16, bool>) {}
    pub fn unsupported(value: Unsupported<true>) {}
  `), {
    rows: { parameters: ["&[[u8; 2]; 3]"], result: "[i16; 3]" },
  });
});
