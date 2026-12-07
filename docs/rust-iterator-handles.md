# Rust iterator handles

An imported Rust function can return `Box<dyn Iterator<Item = T>>` or `impl Iterator<Item = T> + 'static`. The item type must have a supported Rust return conversion. Items may include owned values and explicitly static references. The iterator is owned by Jayess and can be consumed with `for...of`.

Each loop step requests and converts one item. Breaking the loop leaves the remaining items available to later loops. Aliases share one cursor, and an exhausted iterator stays exhausted. Iterator handles can travel through Jayess functions and remain on their owning thread. Rust signature discovery currently supports them as return values.

Run `node custom-test/rust-iterator-handles/run.js` to verify early breaks, shared cursor state, nullable items, and source-only output. The probe saves the native executable in its `dist` directory.
