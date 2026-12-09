import { isAggregateType, isFunctionType, valueAlternatives } from "./value-types.js";

function hasThrowingCallback(type) {
  return valueAlternatives(type).some((member) => {
    if (isFunctionType(member)) {
      return member.throws !== undefined || hasThrowingCallback(member.result);
    }
    if (isAggregateType(member)) return member.fields.some(([, field]) => hasThrowingCallback(field));
    return member?.element !== undefined && hasThrowingCallback(member.element);
  });
}

export function checkNativeCallbackEffects(types, args, name, fail, synchronousCallback) {
  for (const [index, type] of types.entries()) {
    const unchecked = index === synchronousCallback && isFunctionType(type) ? type.result : type;
    if (hasThrowingCallback(unchecked)) {
      fail(args[index], `'${name}' requires callbacks that catch non-string throws before returning`);
    }
  }
}
