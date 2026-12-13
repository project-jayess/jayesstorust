import { join, push } from "jayess:array";
import { edgeError } from "./module-graph.js";
import { addMember, aliasMember, findMember, memberList } from "./module-members.js";
import { targetMember, targetMembers } from "./module-targets.js";

function localExport(module, edge, locals) {
  const member = findMember(locals, edge.imported);
  if (member.kind === "" || member.kind === "namespace") {
    edgeError(module, edge.offset, join(["Expected a function or value to export as '", edge.local, "'"], ""));
  }
  return member;
}

function mergeStars(result, inherited, members) {
  for (const member of members) {
    if (member.name !== "default" && findMember(result, member.name).kind === "") {
      const earlier = findMember(inherited, member.name);
      if (earlier.kind === "") {
        push(inherited, aliasMember(member, member.name));
      } else if (earlier.kind !== member.kind || earlier.target !== member.target) {
        earlier.kind = "ambiguous";
        earlier.target = "";
      }
    }
  }
}

export function linkExports(project, module, locals) {
  const result = memberList();
  for (const edge of module.edges) {
    if (edge.kind === "local" || edge.kind === "forward") {
      const member = edge.kind === "local" ? localExport(module, edge, locals)
        : targetMember(targetMembers(project, module, edge), module, edge);
      addMember(result, aliasMember(member, edge.local), module, edge.offset, "export");
    }
  }
  const inherited = memberList();
  for (const edge of module.edges) {
    if (edge.kind === "star") { mergeStars(result, inherited, targetMembers(project, module, edge)); }
  }
  for (const member of inherited) { push(result, member); }
  return result;
}
