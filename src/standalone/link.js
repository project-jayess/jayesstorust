import { get, join, mutable, pop, push } from "jayess:array";
import { dependencyOrder } from "./module-graph.js";
import { addMember, aliasMember, callTypes, memberList, moduleMember } from "./module-members.js";
import { linkExports } from "./module-exports.js";
import { targetMember, targetMembers } from "./module-targets.js";
import { rustFunction, rustGlobal } from "./rust-text.js";
import { parameterArity, parameterKinds } from "./parameter-list.js";
import { declareClasses } from "./link-classes.js";

export function functionIndex(module, identifier) {
  var index = 0;
  for (const candidate of module.functions) {
    if (candidate.identifier === identifier) { return index; }
    index = index + 1;
  }
  return -1;
}

function declares(module, id) {
  const members = memberList();
  var index = 0;
  for (const declaration of module.functions) {
    const arity = parameterArity(declaration.args);
    const result = declaration.generating ? (declaration.asynchronous ? "asyncIterator" : "iterator")
      : declaration.asynchronous ? "task" : "";
    const member = moduleMember(declaration.identifier, "function", rustFunction(id, index),
      arity.minimum, arity.maximum, false, callTypes(parameterKinds(declaration.args), result));
    addMember(members, member, module, declaration.offset, "module binding");
    index = index + 1;
  }
  index = 0;
  for (const declaration of module.globals) {
    const member = moduleMember(declaration.identifier, "global", rustGlobal(id, index), 0, -1, declaration.writable);
    addMember(members, member, module, declaration.offset, "module binding");
    index = index + 1;
  }
  return members;
}

function addImport(locals, members, edge, module) {
  if (edge.imported === "*") {
    addMember(locals, moduleMember(edge.local, "namespace"), module, edge.offset, "module binding");
    for (const member of members) {
      const qualified = join([edge.local, member.name], ".");
      addMember(locals, aliasMember(member, qualified), module, edge.offset, "module binding");
    }
    return;
  }
  addMember(locals, aliasMember(targetMember(members, module, edge), edge.local), module, edge.offset, "module binding");
}

export function linkProject(modules, native) {
  const linked = mutable([{ id: -1, members: memberList(), exports: memberList() }]);
  pop(linked);
  const project = { modules, linked, native };
  for (const id of dependencyOrder(modules)) {
    const module = get(modules, id);
    if (module === null) { throw "Missing source module"; }
    const members = declares(module, id);
    for (const edge of module.edges) {
      if (edge.kind === "import" || edge.kind === "side") {
        const target = targetMembers(project, module, edge);
        if (edge.kind === "import") { addImport(members, target, edge, module); }
      }
    }
    declareClasses(module, id, members);
    push(linked, { id, members, exports: linkExports(project, module, members) });
  }
  return linked;
}
