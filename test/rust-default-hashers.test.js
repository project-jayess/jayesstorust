import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("Rust hash collections allow explicitly naming the default hasher", () => {
  assert.deepEqual(Object.keys(rustExports(`
    type Hasher = std::hash::RandomState;
    pub fn map(value: HashMap<String, i16, Hasher>) {}
    pub fn set(value: &HashSet<(String, bool), ::std::collections::hash_map::RandomState>) {}
    pub fn custom(value: HashSet<i16, foreign::RandomState>) {}
    pub fn mismatch(value: BTreeMap<String, i16, RandomState>) {}
    pub fn extra(value: HashSet<i16, RandomState, RandomState>) {}
  `)), ["map", "set"]);
});
