import { join, mutable, push } from "jayess:array";
import { memberList, moduleMember } from "./module-members.js";
import { mathMembers, numberMembers } from "./numeric-members.js";
import { stringMembers } from "./string-members.js";
import { asyncMembers } from "./async-members.js";
import { bytesMembers } from "./bytes-members.js";
import { bufferMembers } from "./buffer-members.js";
import { encodingMembers } from "./encoding-members.js";
import { filesystemMembers } from "./file-data-members.js";
import { iterMembers, iteratorMembers } from "./iterator-members.js";
import { osMembers, processMembers, systemMembers } from "./host-members.js";
import { formMembers, querystringMembers } from "./querystring-members.js";
import { uuidMembers } from "./uuid-members.js";
import { configTextMembers } from "./config-text-members.js";
import { configMembers, tomlMembers } from "./config-members.js";
import { csvMembers, globMembers } from "./data-text-members.js";
import { testMembers } from "./test-members.js";
import { xmlMembers, yamlMembers } from "./document-members.js";
import { regexMembers } from "./regex-members.js";
import { validationMembers } from "./validation-members.js";
import { cookieMembers, mimeMembers } from "./header-members.js";
import { cliMembers } from "./cli-members.js";
import { timeMembers, timerMembers } from "./time-members.js";
import { netMembers } from "./net-members.js";
import { addTypedMember } from "./typed-member.js";
import { utilityModule } from "./utility-modules.js";
import { archiveMembers } from "./archive-members.js";
import { hostIoModule } from "./host-io-modules.js";
import { consoleMembers } from "./console-members.js";
import { httpMembers } from "./http-members.js";
import { expressMembers } from "./express-members.js";
import { desktopModuleMembers } from "./desktop-members.js";

function operation(name, minimum, maximum = null) {
  return { name, minimum, maximum: maximum ?? minimum };
}

function membersFor(prefix, operations) {
  const members = memberList();
  for (const entry of operations) {
    push(members, moduleMember(entry.name, "function", join(["runtime::", prefix, "_", entry.name], ""),
      entry.minimum, entry.maximum));
  }
  return members;
}

function urlMembers() {
  const members = memberList();
  const pair = mutable(["string", "string"]);
  addTypedMember(members, "url", "parse", "record", mutable(["string"]));
  addTypedMember(members, "url", "format", "string", mutable(["record"]));
  addTypedMember(members, "url", "joinPath", "string", pair);
  addTypedMember(members, "url", "getQuery", "", pair);
  addTypedMember(members, "url", "setQuery", "string", mutable(["string", "string", "string"]));
  return members;
}

export function builtinMembers(moduleName) {
  if (moduleName === "jayess:array") {
    return membersFor("array", [operation("mutable", 1), operation("push", 2), operation("pop", 1),
      operation("get", 2), operation("length", 1), operation("join", 1, 2), operation("snapshot", 1),
      operation("slice", 2, 3), operation("isArray", 1),
      operation("map", 2), operation("filter", 2), operation("reduce", 3), operation("find", 2),
      operation("findIndex", 2), operation("some", 2), operation("every", 2)]);
  }
  if (moduleName === "jayess:iterator") { return iteratorMembers(); }
  if (moduleName === "jayess:iter") { return iterMembers(); }
  if (moduleName === "jayess:string") { return stringMembers(); }
  if (moduleName === "jayess:async") { return asyncMembers(); }
  if (moduleName === "jayess:thread") {
    return membersFor("thread", [operation("spawn", 2), operation("join", 1), operation("joinResult", 1),
      operation("sleep", 1), operation("hardwareConcurrency", 0), operation("currentId", 0)]);
  }
  if (moduleName === "jayess:channel") {
    return membersFor("channel", [operation("create", 1), operation("send", 2), operation("receive", 1),
      operation("receiveBlocking", 1), operation("receiveWithin", 2), operation("close", 1), operation("isClosed", 1)]);
  }
  if (moduleName === "jayess:workqueue") {
    return membersFor("workqueue", [operation("run", 2), operation("runAll", 1), operation("joinAll", 1)]);
  }
  if (moduleName === "jayess:bytes") { return bytesMembers(); }
  if (moduleName === "jayess:buffer") { return bufferMembers(); }
  if (moduleName === "jayess:encoding") { return encodingMembers(); }
  if (moduleName === "jayess:uuid") { return uuidMembers(); }
  if (moduleName === "jayess:url") { return urlMembers(); }
  if (moduleName === "jayess:dotenv") { return configTextMembers("dotenv"); }
  if (moduleName === "jayess:ini") { return configTextMembers("ini"); }
  if (moduleName === "jayess:config") { return configMembers(); }
  if (moduleName === "jayess:csv") { return csvMembers(); }
  if (moduleName === "jayess:glob") { return globMembers(); }
  if (moduleName === "jayess:assert") { return testMembers(false); }
  if (moduleName === "jayess:test") { return testMembers(true); }
  if (moduleName === "jayess:querystring") { return querystringMembers(); }
  if (moduleName === "jayess:form") { return formMembers(); }
  if (moduleName === "jayess:yaml") { return yamlMembers(); }
  if (moduleName === "jayess:xml") { return xmlMembers(); }
  if (moduleName === "jayess:regex") { return regexMembers(); }
  if (moduleName === "jayess:validate") { return validationMembers(); }
  if (moduleName === "jayess:mime") { return mimeMembers(); }
  if (moduleName === "jayess:cookie") { return cookieMembers(); }
  if (moduleName === "jayess:cli") { return cliMembers(); }
  if (moduleName === "jayess:time") { return timeMembers(); }
  if (moduleName === "jayess:timers") { return timerMembers(); }
  if (moduleName === "jayess:net") { return netMembers(); }
  if (moduleName === "jayess:http") { return httpMembers(); }
  if (moduleName === "jayess:express") { return expressMembers(); }
  if (moduleName === "jayess:archive") { return archiveMembers(); }
  if (moduleName === "jayess:object") {
    return membersFor("object", [operation("mutable", 1), operation("fromEntries", 1), operation("assign", 2),
      operation("get", 2), operation("has", 2), operation("set", 3), operation("remove", 2),
      operation("keys", 1), operation("values", 1), operation("entries", 1)]);
  }
  if (moduleName === "jayess:json") {
    return membersFor("json", [operation("parse", 1), operation("kind", 1), operation("get", 2), operation("at", 2),
      operation("asString", 1), operation("asNumber", 1), operation("asBoolean", 1), operation("items", 1), operation("keys", 1),
      operation("stringify", 1), operation("stringifyPretty", 1, 2), operation("isJsonValue", 1)]);
  }
  if (moduleName === "jayess:toml") { return tomlMembers(); }
  if (moduleName === "jayess:fs") { return filesystemMembers(false); }
  if (moduleName === "jayess:fs/background") { return filesystemMembers(true); }
  if (moduleName === "jayess:path") {
    return membersFor("path", [operation("join", 0, -1), operation("resolve", 0, -1), operation("relative", 2),
      operation("normalize", 1), operation("dirname", 1), operation("basename", 1), operation("extname", 1),
      operation("isAbsolute", 1), operation("separator", 0), operation("delimiter", 0),
      operation("parse", 1), operation("format", 1)]);
  }
  if (moduleName === "jayess:math") { return mathMembers(); }
  if (moduleName === "jayess:number") { return numberMembers(); }
  if (moduleName === "jayess:process") { return processMembers(); }
  if (moduleName === "jayess:os") { return osMembers(); }
  if (moduleName === "jayess:system") { return systemMembers(); }
  if (moduleName === "jayess:console") { return consoleMembers(); }
  const utility = utilityModule(moduleName) ?? hostIoModule(moduleName);
  if (utility !== null) { return utility.members(); }
  return desktopModuleMembers(moduleName) ?? memberList();
}
