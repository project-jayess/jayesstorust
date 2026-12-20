import { assertionMessages } from "../rust/assert-messages.js";
import { quote } from "./rust-text.js";

export function runtimeAssert() {
  return `
fn assertion_message<'a>(value: Option<&'a V>, fallback: &'a str) -> &'a str {
    match value {
        Some(V::Text(message)) => message,
        None | Some(V::Null) => fallback,
        _ => fault("Assertion message must be a string or null"),
    }
}

fn check_assertion(passed: bool, message: &str) -> V {
    if !passed { fault(message); }
    V::Null
}

fn string_exception(payload: Payload) -> V {
    match caught(payload) {
        Ok(value @ V::Text(_)) => value,
        Ok(value) => raise(value),
        Err(panic) => std::panic::resume_unwind(panic),
    }
}

pub fn assert_ok(args: Vec<V>) -> V {
    check_assertion(truthy(&args[0]), assertion_message(args.get(1), ${quote(assertionMessages.ok)}))
}

pub fn assert_equal(args: Vec<V>) -> V {
    check_assertion(equals(&args[0], &args[1]), assertion_message(args.get(2), ${quote(assertionMessages.equal)}))
}

pub fn assert_notEqual(args: Vec<V>) -> V {
    check_assertion(!equals(&args[0], &args[1]), assertion_message(args.get(2), ${quote(assertionMessages.notEqual)}))
}

pub fn assert_fail(args: Vec<V>) -> V {
    fault(assertion_message(args.first(), ${quote(assertionMessages.fail)}))
}

pub fn assert_throws(args: Vec<V>) -> V {
    let message = assertion_message(args.get(1), ${quote(assertionMessages.throws)});
    require_callback(&args[0], 0, "assert.throws");
    match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| invoke(args[0].clone(), vec![]))) {
        Ok(_) => fault(message),
        Err(payload) => string_exception(payload),
    }
}
`;
}
