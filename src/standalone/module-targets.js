import { join, length } from "jayess:array";
import { startsWith } from "jayess:string";
import { builtinMembers } from "./builtins.js";
import { edgeError, moduleIndex } from "./module-graph.js";
import { findMember, memberList } from "./module-members.js";
import { nativeModule } from "./native-import-plan.js";

export function targetMembers(project, module, edge) {
  if (startsWith(edge.specifier, "jayess:")) {
    if (edge.specifier === "jayess:toml" && !project.native.fileProject) {
      edgeError(module, edge.offset, "TOML imports require transpileFile() to emit Cargo dependencies");
    }
    const members = builtinMembers(edge.specifier);
    if (length(members) === 0) {
      edgeError(module, edge.offset, join(["Unsupported standalone import ", edge.specifier], ""));
    }
    return members;
  }
  if (startsWith(edge.specifier, "rust:")) {
    const target = nativeModule(project.native, edge.specifier, edge.nativeScope);
    if (target !== null) { return target.exports; }
    edgeError(module, edge.offset, "Rust imports require transpileFile() to emit Cargo dependencies");
  }
  const id = moduleIndex(project.modules, edge.path);
  for (const dependency of project.linked) {
    if (dependency.id === id) { return dependency.exports; }
  }
  edgeError(module, edge.offset, join(["Unresolved module '", edge.specifier, "'"], ""));
  return memberList();
}

export function targetMember(members, module, edge) {
  const member = findMember(members, edge.imported);
  if (member.kind === "ambiguous") {
    edgeError(module, edge.offset, join(["Ambiguous export '", edge.imported, "' in ", edge.specifier], ""));
  }
  if (member.kind === "") {
    edgeError(module, edge.offset, join(["Missing export '", edge.imported, "' in ", edge.specifier], ""));
  }
  return member;
}
