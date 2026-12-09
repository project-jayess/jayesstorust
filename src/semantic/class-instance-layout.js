import { classMemberNames, classPrivateFieldName } from "../ast/class-member-name.js";
import { classDeclaration } from "./class-declarations.js";
import { checkMember } from "./check-member.js";
import { canAssign, recordType, sameType, typeName } from "./value-types.js";
import { inferClassLayout, inferInitializerFields } from "./class-layout-inference.js";
import { classSlotType, declareClassField } from "./class-slot-type.js";
import { runtimeFieldStorage } from "../ast/class-field-slots.js";

export function classInstanceLayout(expression, symbols, inference, fail) {
  const check = () => inferFields(expression, symbols, inference, fail);
  return inferClassLayout(inference, expression.classId, check,
    () => fail(expression, "Class field layout depends recursively on its own construction"));
}

function inferFields(expression, symbols, inference, fail) {
  const { factory } = classDeclaration(symbols, expression.classId);
  const chain = [];
  for (let current = factory; current; current = current.baseClass) chain.unshift(current);

  const publicFields = new Map();
  const privateFields = new Map();
  const optionalFields = [];
  const order = [];
  const layout = { fields: publicFields, privateFields, optionalFields, order };
  const initializing = declaredFields(chain);
  for (const current of chain) {
    const prefix = current.usesInitializerReceiver
      ? { ...recordType(publicFields, true, factory.classIdentity, privateFields), initializing }
      : recordType(publicFields, true, undefined, order.some((entry) => typeof entry !== "string") ? privateFields : undefined);
    const inherited = classSlotType(prefix, optionalFields, order);
    const args = current.fieldFunction.parameters.length ? [inherited] : [];
    const check = () => current.fieldFunction.specialize(args, inference).returnType;
    const fields = current.usesInitializerReceiver ? inferInitializerFields(inference, check) : check();
    if (!fields) fail(expression, "Class field layout depends recursively on its own construction");
    const publicTypes = new Map(fields.fields);
    const privateTypes = new Map(fields.privateFields);
    for (const [name, type] of publicTypes) {
      if (publicFields.has(name) && !sameType(publicFields.get(name), type)) {
        fail(expression, `An inherited field '${name}' must retain its type`);
      }
    }
    for (const member of current.fieldNames) {
      const owner = current.classIdentity.id;
      const type = member.runtimeName ? privateTypes.get(runtimeFieldStorage(owner, member.offset).valueSlot)
        : member.kind === "privateName" ? privateTypes.get(member.name) : publicTypes.get(member.name);
      declareClassField(layout, member, owner, type);
    }
  }
  return classSlotType(recordType(publicFields, true, factory.classIdentity, privateFields), optionalFields, order);
}

function declaredFields(chain) {
  const publicNames = new Set();
  const privateNames = new Set();
  for (const current of chain) {
    for (const member of current.fieldNames) {
      if (member.kind === "privateName") privateNames.add(classPrivateFieldName(current.classIdentity.id, member.name));
      else for (const name of classMemberNames(member)) publicNames.add(name);
    }
  }
  return { publicNames: [...publicNames], privateNames: [...privateNames] };
}

export function checkClassFieldInitialization(expression, check, fail) {
  const receiver = check(expression.receiver);
  const { member, computedKey, runtimeField } = expression;
  if (computedKey && check(computedKey) !== "string") fail(computedKey, "Computed class keys require string values");
  const slots = runtimeField ? [classRuntimeSlot(receiver, runtimeField)] : classMemberNames(member).map((name) => {
    const slot = { ...member, name };
    checkMember(receiver, slot, fail, check);
    return slot;
  });
  expression.slots = slots;
  const actual = check(expression.value);
  const expected = slots[0].slotType;
  if (!canAssign(actual, expected)) {
    fail(expression.value, `Field initializer requires ${typeName(expected)} values, got ${typeName(actual)}`);
  }
  return "null";
}

function classRuntimeSlot(receiver, { nameSlot, valueSlot }) {
  const hidden = receiver.privateFields;
  const field = hidden.findIndex(([name]) => name === valueSlot);
  const key = hidden.findIndex(([name]) => name === nameSlot);
  return { slotType: hidden[field][1], index: receiver.fields.length + field, keyIndex: receiver.fields.length + key };
}
