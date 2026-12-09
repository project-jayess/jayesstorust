import { instanceFieldLocal } from "./lower-class-fields.js";
import { rewriteFieldReferences } from "./class-field-references.js";
import { classMemberNames } from "./class-member-name.js";

export function lowerInitializerCalls(fields, inherited, ownerId, computedFields) {
  const fieldNames = new Set(fields.flatMap(({ key }) => classMemberNames(key).map((name) =>
    instanceFieldLocal({ ...key, name }).name)));
  const calls = new Set();
  let prefix = inherited;
  let initialized = [];
  const lowered = fields.map((field) => {
    const { key } = field;
    const { offset } = key;
    const receiver = { kind: "identifier", name: `#field-receiver-${offset}`, offset };
    let used = false;
    const value = rewriteFieldReferences(field.value, {
      call(node, member) {
        const method = !fieldNames.has(instanceFieldLocal(member).name);
        if (!method && !computedFields) return;
        used = true;
        if (method) calls.add(node.offset);
        return { ...node, initializerMethodCall: method, callee: { ...receiver, sourceName: "this", member } };
      },
      read(node, member) {
        if (!computedFields) return;
        used = true;
        return { kind: "member", object: { ...receiver }, member: { ...member, initializerFieldRead: true }, offset: node.offset };
      },
    });
    let before;
    if (used) {
      before = {
        kind: "declaration", target: receiver, mutable: false, offset,
        value: { kind: "classInitializerReceiver", prefix: { ...prefix }, initialized, ownerId, offset },
      };
      prefix = receiver;
      initialized = [];
    }
    initialized.push({ key, value: instanceFieldLocal(key) });
    return { ...field, value, before };
  });
  return { fields: computedFields || calls.size ? lowered : fields, calls };
}
