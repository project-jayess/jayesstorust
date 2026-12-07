import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("qualified Rust prelude types compose with aliases, borrows, and nested shapes", () => {
  assert.deepEqual(rustExports(`
    type Label = alloc :: string :: String;
    type Row<T> = ::core::option::Option<(Label, T)>;
    pub fn convert(value: &std::boxed::Box<std::vec::Vec<Row<core::primitive::i16>>>)
      -> alloc::vec::Vec<Row<std::primitive::i16>> { loop {} }
    pub fn bytes(value: &std::vec::Vec<core::primitive::u8>) {}
    pub fn static_input(value: &'static std::primitive::str) {}
    pub fn foreign(value: extra :: std :: string :: String) {}
    pub fn foreign_alias(value: extra::option::Option<i16>) {}
    pub fn associated(value: std::string::String::Associated) {}
    pub fn longer_name(value: alloc::string::StringLike) {}
  `), {
    convert: {
      parameters: ["&Box<Vec<Option<(String,i16)>>>"],
      result: "Vec<Option<(String,i16)>>",
    },
    bytes: { parameters: ["&Vec<u8>"], result: "()" },
  });
});
