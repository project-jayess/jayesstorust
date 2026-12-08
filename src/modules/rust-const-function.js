import { valueAlternatives } from "../semantic/value-types.js";
import { jayessRustReturnType, jayessRustType } from "./rust-abi-types.js";
import { rustConstParameterIndex, substituteRustConstParameters } from "./rust-const-parameter.js";
import { normalizeRustArrayLengths } from "./rust-length-expression.js";
import { rustOptionInner, rustOptionLayout } from "./rust-option-type.js";
import { rustSizedBoxInner } from "./rust-sized-box.js";
import { rustTupleFields } from "./rust-tuple-types.js";

function instantiateRustType(type, lengths) {
  return normalizeRustArrayLengths(substituteRustConstParameters(type, lengths));
}

export function concreteRustSignature(template, lengths) {
  const parameters = template.parameters.map((type) => instantiateRustType(type, lengths));
  const result = instantiateRustType(template.result, lengths);
  const parameterTypes = parameters.map(jayessRustType);
  const returnType = jayessRustReturnType(result);
  if (parameterTypes.every(Boolean) && returnType) {
    return { rustSignature: { parameters, result }, parameterTypes, returnType };
  }
}

function constLayout(type, lengths) {
  if (!type.includes("\u0003")) return undefined;
  const inner = type.replace(/^&(?:'static |mut )?/u, "");
  const boxed = rustSizedBoxInner(inner);
  if (boxed) return constLayout(boxed, lengths);
  const optional = rustOptionInner(inner);
  if (optional) {
    const payload = jayessRustType(instantiateRustType(optional, lengths));
    const child = constLayout(optional, lengths);
    return rustOptionLayout(payload)?.slot ? { fields: [child] } : child;
  }
  const fields = rustTupleFields(inner);
  if (fields) return { fields: fields.map((field) => constLayout(field, lengths)) };
  const array = /^\[(.+);\s*([^;\[\]]+)\]$/u.exec(inner);
  if (!array || array[1].trim() === "u8") return undefined;
  return { length: rustConstParameterIndex(array[2]), item: constLayout(array[1].trim(), lengths) };
}

function collectLengths(layout, type, bind) {
  if (!layout) return;
  for (const option of valueAlternatives(type)) {
    // An absent option or a byte buffer carries no static length evidence.
    if (option?.kind !== "array") continue;
    if (layout.fields) {
      if (layout.fields.length === option.fields.length) {
        layout.fields.forEach((field, index) => collectLengths(field, option.fields[index][1], bind));
      }
    } else {
      if (layout.length !== undefined) bind(layout.length, option.fields.length);
      for (const [, field] of option.fields) collectLengths(layout.item, field, bind);
    }
  }
}

export function rustConstFunctionTarget(template, target) {
  const { constants } = template;
  const sample = constants.map(() => 1);
  const layouts = template.parameters.map((parameter) => constLayout(parameter, sample));
  function specializeNative(types, args, fail, callee) {
    const lengths = constants.map(() => undefined);
    types.forEach((type, index) => collectLengths(layouts[index], type, (parameter, length) => {
      if (lengths[parameter] !== undefined && lengths[parameter] !== length) {
        fail(args[index], `Conflicting fixed array lengths for Rust const parameter '${constants[parameter]}'`);
      }
      lengths[parameter] = length;
    }));
    const missing = lengths.indexOf(undefined);
    if (missing !== -1) fail(callee, `Cannot infer Rust const parameter '${constants[missing]}' from fixed array arguments`);
    const concrete = concreteRustSignature(template, lengths);
    if (!concrete) fail(callee, "Inferred Rust const arguments exceed the supported ABI shape");
    return { ...target, ...concrete, rustPath: `${target.rustPath}::<${lengths.join(", ")}>` };
  }

  return {
    ...target,
    parameterTypes: template.parameters.map(() => "any"),
    specializeNative,
    inferReturnType(types, args, fail) {
      return specializeNative(types, args, fail, args[0]).returnType;
    },
  };
}
