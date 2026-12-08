import { nullable } from "../semantic/value-types.js";
import { checkCookieOptions } from "./cookie.js";
import { httpReply, httpRequest } from "./http-server.js";
import { ringDependency } from "./ring-dependency.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const runtime = {
  dependency: ringDependency,
  runtimeSupport: [{
    module: "jayess_signed_cookie",
    source: new URL("../rust/runtime/http-signed-cookie.rs", import.meta.url),
  }],
};

const text = "string";
const optionalText = nullable(text);
const setParameters = [httpReply, text, text, text, "any"];
const set = typedIntrinsic("http.signedCookie.setSignedCookie", setParameters.length, (types, args, fail) => {
  checkCookieOptions(types[4], args[4], fail, "http.setSignedCookie");
  return "null";
});

function operation(name, parameterTypes, returnType) {
  return [name, { intrinsic: `http.signedCookie.${name}`, parameterTypes, returnType, ...runtime }];
}

export const httpSignedCookieBuiltins = [
  operation("signSession", [text, text], text),
  operation("verifySession", [optionalText, text], optionalText),
  operation("getSignedCookie", [httpRequest, text, text], optionalText),
  ["setSignedCookie", {
    ...set, parameterTypes: setParameters,
    resolveIntrinsic(types, args, fail) {
      return { ...set.resolveIntrinsic(types, args, fail), ...runtime };
    },
  }],
];
