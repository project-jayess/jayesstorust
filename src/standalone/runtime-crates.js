import { join, mutable, push } from "jayess:array";
import { registerRuntimeCrate } from "./runtime-crate-catalog.js";
import { fail } from "./cursor.js";
import { tempFilesystemRuntime } from "./runtime-filesystem-temp.js";
import { runtimeUuidV4 } from "./runtime-uuid.js";
import { runtime_toml } from "./runtime-toml.js";
import { runtimeConfigToml } from "./runtime-config-toml.js";
import { regexPredicate, runtimeRegex, runtimeRegexFallback } from "./runtime-regex.js";
import { runtimeXmlParse } from "./runtime-xml.js";
import { runtimeKv } from "./runtime-kv.js";
import { runtimeArchive } from "./runtime-archive.js";
import { runtimeUtcDate } from "./runtime-date.js";
import { runtimeCalendar } from "./runtime-calendar.js";
import { runtimeClockFormat } from "./runtime-clock-format.js";
import { runtimeRing } from "./runtime-ring.js";
import { runtimeX509 } from "./runtime-x509.js";
import { runtimeHttpClient } from "./runtime-http-client.js";
import { runtimeHttpServer } from "./runtime-http-server.js";
import { runtimeHttpSignedCookies } from "./runtime-http-signed-cookies.js";
import { emitDesktopRuntime } from "./desktop-runtime.js";

function requireCrate(native, name, member, syntax) {
  for (const loaded of native.runtimeCrates) {
    if (loaded.name === name) { return; }
  }
  if (!native.fileProject) {
    fail(syntax, join(["'", member.name, "' requires transpileFile() to emit Cargo dependencies"], ""));
  }
  const alias = registerRuntimeCrate(native, name);
  if (alias === "") { fail(syntax, join(["Conflicting Cargo sources for Rust crate '", name, "'"], "")); }
  push(native.runtimeCrates, { name, alias });
}

export function requireRuntimeCrate(native, member, syntax) {
  for (const name of member.runtimeCrates) { requireCrate(native, name, member, syntax); }
}

function importsModule(modules, specifier) {
  for (const module of modules) {
    for (const edge of module.edges) { if (edge.specifier === specifier) { return true; } }
  }
  return false;
}

function runtimeAlias(native, name) {
  for (const loaded of native.runtimeCrates) { if (loaded.name === name) { return loaded.alias; } }
  return "";
}

export function emitRuntimeCrates(native, modules) {
  const source = mutable([regexPredicate]);
  var regexAlias = "";
  var tarAlias = "";
  var capabilityAlias = "";
  for (const loaded of native.runtimeCrates) {
    if (loaded.name === "uuid") {
      push(source, runtimeUuidV4(loaded.alias));
      push(source, tempFilesystemRuntime());
    }
    if (loaded.name === "toml") {
      push(source, runtime_toml(loaded.alias));
      push(source, runtimeConfigToml());
    }
    if (loaded.name === "regex") { regexAlias = loaded.alias; }
    if (loaded.name === "roxmltree") { push(source, runtimeXmlParse(loaded.alias)); }
    if (loaded.name === "tar") { tarAlias = loaded.alias; }
    if (loaded.name === "cap-std") { capabilityAlias = loaded.alias; }
    if (loaded.name === "chrono" && importsModule(modules, "jayess:date")) { push(source, runtimeUtcDate(loaded.alias)); }
    if (loaded.name === "ring") {
      push(source, runtimeRing(loaded.alias, importsModule(modules, "jayess:crypto"), importsModule(modules, "jayess:hash")));
    }
    if (loaded.name === "jiff") {
      push(source, runtimeCalendar(loaded.alias));
      push(source, runtimeClockFormat);
    }
    if (loaded.name === "ureq") { push(source, runtimeHttpClient(loaded.alias)); }
  }
  push(source, regexAlias === "" ? runtimeRegexFallback() : runtimeRegex(regexAlias));
  if (capabilityAlias !== "") { push(source, runtimeKv(capabilityAlias)); }
  if (tarAlias !== "") { push(source, runtimeArchive(tarAlias, capabilityAlias)); }
  const x509Alias = runtimeAlias(native, "x509-parser");
  if (x509Alias !== "") { push(source, runtimeX509(x509Alias, runtimeAlias(native, "chrono"), runtimeAlias(native, "ring"))); }
  const httpAlias = runtimeAlias(native, "tiny_http");
  if (httpAlias !== "") {
    const io = importsModule(modules, "jayess:stream") || importsModule(modules, "jayess:subprocess") || importsModule(modules, "jayess:hash");
    push(source, runtimeHttpServer(httpAlias, runtimeAlias(native, "rustls-pemfile"), capabilityAlias, io,
      importsModule(modules, "jayess:express"), runtimeAlias(native, "uuid") !== "", runtimeAlias(native, "multer") !== ""));
  }
  const ringAlias = runtimeAlias(native, "ring");
  if (ringAlias !== "" && importsModule(modules, "jayess:http")) {
    push(source, runtimeHttpSignedCookies(ringAlias, httpAlias !== ""));
  }
  push(source, emitDesktopRuntime(native, importsModule(modules, "jayess:timers")));
  return join(source, "");
}
