const identifier = (name, offset) => ({ kind: "identifier", name, offset });
const statement = (value, offset) => ({ kind: "expression", value, offset });

export const baseInitializerName = (offset) => `#base-initialize-${offset}`;

export function planConstructor(declaration, receiver, fieldInitializer, fail) {
  const { base, constructor, name } = declaration;
  const { offset } = name;
  const parameters = constructor?.parameters ?? [];
  const body = constructor?.body ?? [];
  const initializeFields = statement({
    kind: "call", callee: { ...fieldInitializer.name }, args: [{ ...receiver }], offset,
  }, offset);
  if (!base) return { parameters, stages: [initializeFields, ...body] };

  const [first] = body;
  const explicit = first?.kind === "expression" && first.value.superConstructor;
  if (constructor && !explicit) fail(first ?? constructor.name, "A derived constructor must begin with 'super(...)'");
  const forwarded = identifier(`#constructor-arguments-${offset}`, offset);
  if (!constructor) parameters.push({ pattern: forwarded, fallback: null, rest: true });
  const args = explicit ? first.value.args : [{ kind: "argumentSpread", value: { ...forwarded }, offset }];
  const rest = explicit ? body.slice(1) : body;
  visit([constructor?.parameters, args], (node) => {
    if (node.sourceName === "this" || node.superReceiver) fail(node, "Cannot use 'this' or 'super' before the base constructor");
  });
  visit(rest, (node) => {
    if (node.superConstructor) fail(node, "A derived constructor can call 'super(...)' only once");
  });
  const initializeBase = statement({
    kind: "call", callee: identifier(baseInitializerName(offset), offset),
    args: [{ ...receiver }, ...args], baseInitialization: true, offset: first?.offset ?? offset,
  }, offset);
  return { parameters, stages: [initializeBase, initializeFields, ...rest] };
}

function visit(node, inspect) {
  if (!node || typeof node !== "object") return;
  inspect(node);
  for (const child of Object.values(node)) visit(child, inspect);
}
