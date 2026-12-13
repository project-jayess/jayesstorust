import { join, mutable, pop, push } from "jayess:array";
import { startsWith } from "jayess:string";
import { classBase } from "./link-classes.js";
import { findMember } from "./module-members.js";
import { parameterArity } from "./parameter-list.js";
import { classItem } from "./class-declaration.js";
import { classScope } from "./class-scope.js";
import { quote, rustClassMethod } from "./rust-text.js";
import { emitClassConstructor } from "./emit-class-constructor.js";
import { emitClassInitializers } from "./emit-class-initializers.js";
import { emitClassKey } from "./emit-class-keys.js";
import { emitCallableBody } from "./emit-callable-body.js";
import { expressionReader } from "./expression.js";
import { blockReader } from "./statement.js";
import { findClassLayout } from "./class-layout.js";

function emitMethod(environment, member, target) {
  const context = classScope(environment, member.body, member.classSide, true, target);
  const state = context.state;
  const block = blockReader(state);
  const body = emitCallableBody(state, member.args, member.asynchronous, expressionReader(state, block), block, false,
    member.generating, target);
  return join(["fn ", target, "(", context.receiver, ": V, args: Vec<V>) -> V {\n", body, "\n}\n"], "");
}

function descriptor(environment, fields, methods, staticFields, staticMethods, hasConstructor) {
  const name = environment.target.target;
  const base = environment.base.target;
  const pointer = base === "" ? "None" : join(["Some(&", base, ")"], "");
  return join([
    "std::thread_local! {\nstatic ", name, "_state: std::cell::RefCell<Option<runtime::ClassDefinition>> = ",
    "const { std::cell::RefCell::new(None) };\n}\n",
    "static ", name, ": runtime::Class = runtime::Class {\n",
    "id: ", quote(name), ", name: ", quote(environment.declaration.identifier), ", base: ", pointer, ",\n",
    "fields: &[", join(fields, ""), "], methods: &[", join(methods, ""), "],\n",
    "static_fields: &[", join(staticFields, ""), "], static_methods: &[", join(staticMethods, ""), "],\n",
    "state: &", name, "_state, minimum: ", environment.target.minimum, ", maximum: ", environment.target.maximum,
    ", has_constructor: ", hasConstructor ? "true" : "false", ", constructor: ", name, "_constructor,\n};\n",
  ], "");
}

export function emitClass(module, members, declaration, analysis) {
  const target = findMember(members, declaration.identifier);
  const base = classBase(module, members, declaration);
  const privateNames = mutable([""]);
  pop(privateNames);
  const layout = findClassLayout(analysis.layouts, target.target);
  const environment = { module, members, declaration, target, base, privateNames, analysis, layout };
  for (const member of declaration.items) {
    if (startsWith(member.key, "#")) { push(privateNames, member.key); }
  }
  const fields = mutable([""]);
  const methods = mutable([""]);
  const staticFields = mutable([""]);
  const staticMethods = mutable([""]);
  const emitted = mutable([emitClassInitializers(environment, false), emitClassInitializers(environment, true)]);
  var constructor = classItem();
  for (const member of declaration.items) {
    if (member.kind === "field") {
      push(member.classSide ? staticFields : fields, join([emitClassKey(member), ", "], ""));
    } else if (member.kind === "constructor") {
      constructor = member;
    } else if (member.kind === "method") {
      const functionName = rustClassMethod(target.target, member.offset);
      const arity = parameterArity(member.args);
      push(emitted, emitMethod(environment, member, functionName));
      push(member.classSide ? staticMethods : methods, join(["runtime::ClassMethod { key: ", emitClassKey(member),
        ", minimum: ", arity.minimum, ", maximum: ", arity.maximum, ", body: ", functionName, " },\n"], ""));
    }
  }
  push(emitted, emitClassConstructor(environment, constructor));
  push(emitted, descriptor(environment, fields, methods, staticFields, staticMethods, constructor.body >= 0));
  return join(emitted, "");
}
