import assert from "node:assert/strict";
import { test } from "node:test";
import { rustExports } from "../src/modules/rust-signatures.js";

test("Rust discovery follows explicit crate-root public function re-exports", () => {
  assert.deepEqual(rustExports(`
    pub use crate::alternate as final_name;
    pub use self::{relay as alternate, other as grouped,};
    pub use self::cycle_a as cycle_b;
    pub use self::cycle_b as cycle_a;
    #[cfg(windows)]
    pub use self::relay as conditional;
    use crate::relay as private;
    pub use external::not_local as foreign;
    pub fn relay(value: f64) -> f64 { value }
    pub fn other(value: bool) -> bool { value }
  `), {
    relay: { parameters: ["f64"], result: "f64" },
    other: { parameters: ["bool"], result: "bool" },
    final_name: { parameters: ["f64"], result: "f64" },
    alternate: { parameters: ["f64"], result: "f64" },
    grouped: { parameters: ["bool"], result: "bool" },
  });
});

test("Rust module discovery reads only files declared along re-exported paths", () => {
  const source = `
    type Score = i16;
    mod math;
    mod unused;
    #[cfg(windows)]
    #[path = "alternate.rs"]
    mod configured;
    pub use self::math::scores::total;
    pub use self::configured::hidden;
  `;
  const files = new Map([
    ["math", "pub mod scores;"],
    ["math/scores", "pub fn total(value: crate::Score) -> crate::Score { value }"],
  ]);
  const visited = [];
  const exports = rustExports(source, {
    loadModule(components) {
      const path = components.join("/");
      visited.push(path);
      return files.get(path);
    },
  });
  assert.deepEqual(visited, ["math", "math/scores"]);
  assert.deepEqual(exports, { total: { parameters: ["i16"], result: "i16" } });
  assert.deepEqual(rustExports(source), {});
});

test("explicit Rust module paths are passed to the loader through nested declarations", () => {
  const source = `
    #[path = "alternate/entry.rs"]
    mod first;
    pub use self::first::second::run;
  `;
  const visited = [];
  const signatures = rustExports(source, {
    loadModule(components, paths) {
      visited.push({ components, paths });
      return components.length === 1
        ? '#[path = "nested.rs"] pub mod second;' : "pub fn run() -> i16 { 42 }";
    },
  });
  assert.deepEqual(visited, [
    { components: ["first"], paths: ["alternate/entry.rs"] },
    { components: ["first", "second"], paths: ["alternate/entry.rs", "nested.rs"] },
  ]);
  assert.deepEqual(signatures, { run: { parameters: [], result: "i16" } });
});

test("inline Rust module re-exports resolve signatures in their original scope", () => {
  assert.deepEqual(rustExports(`
    const WIDTH: usize = 2;
    type Row = [i16; WIDTH];
    mod inner {
      const WIDTH: usize = 1;
      type Row = [bool; WIDTH];
      pub fn relay(value: Row) -> crate::Row { loop {} }
      pub fn hidden() -> i16 { 1 }
      #[cfg(windows)]
      pub fn gated_function() -> i16 { 1 }
    }
    #[cfg(windows)]
    mod gated { pub fn run() -> f64 { 0.0 } }
    pub use self::inner::relay as exposed;
    pub use crate::gated::run as conditional;
    pub use self::inner::gated_function as conditionally_exposed;
  `), {
    exposed: { parameters: ["[bool; 1]"], result: "[i16; 2]" },
  });
});

test("Rust function discovery flattens nested use groups with glob branches", () => {
  assert.deepEqual(rustExports(`
    mod inner {
      pub fn one() -> i16 { 1 }
      pub fn two() -> i16 { 2 }
      pub mod deeper { pub fn run() -> bool { true } }
    }
    pub fn root() -> f64 { 0.0 }
    pub use crate::{
      inner::{one as first, deeper::{run as nested}, *},
      root as at_root,
    };
  `), {
    root: { parameters: [], result: "f64" },
    first: { parameters: [], result: "i16" },
    nested: { parameters: [], result: "bool" },
    at_root: { parameters: [], result: "f64" },
    one: { parameters: [], result: "i16" },
    two: { parameters: [], result: "i16" },
  });
});

test("Rust public globs respect explicit names and reject ambiguous functions", () => {
  assert.deepEqual(rustExports(`
    mod left {
      pub fn collision() -> i16 { 1 }
      pub fn chosen() -> i16 { 42 }
      pub fn hidden_collision() -> i16 { 0 }
      fn private() -> i16 { 0 }
    }
    mod right {
      pub fn collision() -> bool { true }
      pub fn chosen() -> bool { true }
      pub fn hidden_collision() -> Custom { loop {} }
    }
    mod facade { pub use super::left::*; pub use super::right::*; }
    pub use self::facade::*;
    pub use self::left::chosen;
  `), { chosen: { parameters: [], result: "i16" } });
});

test("Rust re-export chains respect self, crate, and super in each declaring module", () => {
  assert.deepEqual(rustExports(`
    pub fn global() -> bool { true }
    mod api {
      pub fn local() -> i16 { 42 }
      pub mod inner {
        pub use super::local as parent;
        pub use super::super::global as grandparent;
        pub use crate::global as rooted;
        pub use crate::cycle as back;
      }
      pub use self::inner::{parent, grandparent, rooted};
    }
    pub use self::api::{parent, grandparent, rooted, inner::back as cycle};
  `), {
    global: { parameters: [], result: "bool" },
    parent: { parameters: [], result: "i16" },
    grandparent: { parameters: [], result: "bool" },
    rooted: { parameters: [], result: "bool" },
  });
});

test("Rust re-exports traverse imported module aliases without exposing private names", () => {
  assert.deepEqual(rustExports(`
    pub mod implementation {
      pub mod nested { pub fn run() -> i16 { 42 } }
    }
    use self::implementation as private_module;
    pub use crate::implementation as public_module;
    mod facade {
      use crate::public_module::nested as delegate;
      pub use self::delegate::run as call;
    }
    pub use self::{private_module::nested::run as direct, facade::call};
  `), {
    direct: { parameters: [], result: "i16" },
    call: { parameters: [], result: "i16" },
  });
});
