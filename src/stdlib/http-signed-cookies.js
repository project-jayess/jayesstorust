import { nullable } from "../semantic/value-types.js";
import { checkCookieOptions } from "./cookie.js";
import { httpReply, httpRequestArgument } from "./http-server.js";
import { ringDependency } from "./ring-dependency.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const text = "string";
const optionalText = nullable(text);
const setParameters = [httpReply, text, text, text, "any"];
const set = typedIntrinsic("http.signedCookie.setSignedCookie", setParameters.length, (types, args, fail) => {
  checkCookieOptions(types[4], args[4], fail, "http.setSignedCookie");
  return "null";
});

function operation(name, parameterTypes, returnType) {
  return [name, { intrinsic: `http.signedCookie.${name}`, parameterTypes, returnType, dependency: ringDependency }];
}

export const httpSignedCookieBuiltins = [
  operation("signSession", [text, text], text),
  operation("verifySession", [optionalText, text], optionalText),
  operation("getSignedCookie", [httpRequestArgument, text, text], optionalText),
  ["setSignedCookie", {
    ...set, parameterTypes: setParameters,
    resolveIntrinsic(types, args, fail) {
      return { ...set.resolveIntrinsic(types, args, fail), dependency: ringDependency };
    },
  }],
];
