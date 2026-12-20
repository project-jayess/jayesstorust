import { join } from "jayess:array";
import { orderedCollectionRuntime } from "../rust/ordered-collection-runtime.js";

export function runtimeCollectionMembers() {
  return join([orderedCollectionRuntime, `
fn collection_equal(left: &V, right: &V) -> bool {
    match (left, right) {
        (V::Json(left), V::Json(right)) => Rc::ptr_eq(left, right),
        _ => equals(left, right),
    }
}

fn collection_data(kind: &str) -> bool {
    matches!(kind, "null" | "string" | "number" | "boolean" | "bytes" | "json" | "markup" |
        "dateHandle" | "validationSchema" | "regexHandle")
}

fn collection_items<'a>(items: impl IntoIterator<Item = &'a V>) -> bool {
    let mut element = "null";
    for value in items {
        let kind = value_kind(value);
        if kind == "null" { continue; }
        if !collection_data(kind) || (element != "null" && element != kind) { return false; }
        element = kind;
    }
    true
}

fn require_collection_member(value: &V) {
    let accepted = match value {
        V::Array(items, true) => items.borrow().iter().all(|value| matches!(value, V::Number(_))),
        V::Dictionary(items) => collection_items(items.borrow().values()),
        V::Sequence(items) => collection_items(items.iter()),
        value => {
            let kind = value_kind(value);
            collection_data(kind) || matches!(kind, "cancellationToken" | "timerToken" | "watchHandle" |
                "fileReadStream" | "fileWriteStream" | "tcpSocket" | "tcpListener" | "tcpCallbackListener" | "processHandle" |
                "subprocessStream" | "hashHandle" | "kvHandle")
        }
    };
    if !accepted { fault("Unsupported map or set member"); }
}
`], "");
}
