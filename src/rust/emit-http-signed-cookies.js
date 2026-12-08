import { emitCookie } from "./emit-cookie.js";
import { emitThrow } from "./emit-exceptions.js";

const runtime = "crate::jayess_signed_cookie";

function checked(call, name) {
  return `${runtime}::${call}.unwrap_or_else(|error| {
    ${emitThrow(`format!("http.${name}: {error}")`)}
  })`;
}

export function emitHttpSignedCookie(operation, args, types) {
  const name = operation.slice("http.signedCookie.".length);
  if (name === "signSession") {
    const [value, secret] = args;
    return `{ let value = ${value}; let secret = ${secret};
      std::rc::Rc::<str>::from(${checked("sign(&value, &secret)", name)}) }`;
  }
  if (name === "verifySession") {
    const [signed, secret] = args;
    return `{ let signed: Option<std::rc::Rc<str>> = ${signed}; let secret = ${secret};
      ${checked("verify(signed.as_deref(), &secret)", name)}.map(std::rc::Rc::<str>::from) }`;
  }
  if (name === "getSignedCookie") {
    const [request, key, secret] = args;
    const read = emitCookie("cookie.get", ["request", "key"], types);
    return `{ let request = ${request}; let key = ${key}; let secret = ${secret};
      let signed = ${read};
      ${checked("verify(signed.as_deref(), &secret)", name)}.map(std::rc::Rc::<str>::from) }`;
  }
  const [reply, key, value, secret, options] = args;
  const write = emitCookie("cookie.set", ["reply", "key", "signed", "options"], [...types.slice(0, 3), types[4]]);
  return `{ let reply = ${reply}; let key = ${key}; let value = ${value};
    let secret = ${secret}; let options = ${options};
    let signed = std::rc::Rc::<str>::from(${checked("sign_for_cookie(&value, &secret)", name)});
    ${write} }`;
}
