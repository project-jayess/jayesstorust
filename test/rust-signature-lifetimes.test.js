import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("Rust lifetime-only signatures normalize borrow names while preserving static requirements", () => {
  const exports = rustExports(`
    pub fn relay<'value, 'data>(value: &'value Cow<'data, str>) -> &'value Cow<'data, str> {}
    pub fn bytes<'a,>(value: &'a[u8]) -> &'a[u8] {}
    pub fn inline<'a: 'b, 'b>(value: &'a str) -> &'b str {}
    pub fn clause<'a, 'b>(value: &'a str) -> &'b str where 'a: 'b {}
    pub fn static_output<'a, 'b: 'static>() -> &'a str where 'a: 'b {}
    pub fn transitive<'a, 'b: 'static>(value: &'a str) -> &'a str where 'a: 'b {}
    pub fn bounded<'a: 'static>(value: &'a str) -> &'a str {}
    pub fn constrained<'a>(value: &'a str) -> &'a str where 'a: 'static {}
    pub fn static_input<'a>(value: &'static str) -> &'a str {}
    pub fn borrowed_iterator<'a>(value: &'a str) -> std::str::Lines<'a> {}
    pub fn generic<'a, T>(value: &'a str) -> &'a str {}
    pub fn type_bound<'a>() where String: Clone {}
    pub fn undeclared<'a>(value: &'a str) where 'a: 'missing {}
  `);
  assert.deepEqual(exports, {
    relay: { parameters: ["&Cow<'_,str>"], result: "&Cow<'_,str>" },
    bytes: { parameters: ["&[u8]"], result: "&[u8]" },
    inline: { parameters: ["&str"], result: "&str" },
    clause: { parameters: ["&str"], result: "&str" },
    static_output: { parameters: [], result: "&'static str" },
  });
});
