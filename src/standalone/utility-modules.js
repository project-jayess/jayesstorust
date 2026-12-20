import { join } from "jayess:array";
import { htmlMembers, markdownMembers } from "./markup-members.js";
import { eventMembers, mapMembers, setMembers } from "./collection-members.js";
import { dateMembers } from "./date-members.js";
import { cryptoMembers } from "./digest-members.js";
import { kvMembers, watchMembers } from "./file-utility-members.js";
import { compressMembers, logMembers, terminalMembers } from "./utility-members.js";
import { runtimeHtml } from "./runtime-html.js";
import { runtimeMarkdown } from "./runtime-markdown.js";
import { runtimeCompress } from "./runtime-compress.js";
import { runtimeLog } from "./runtime-log.js";
import { runtimeTerminal } from "./runtime-terminal.js";
import { runtimeCollectionMembers } from "./runtime-collection-members.js";
import { runtimeMap } from "./runtime-map.js";
import { runtimeSet } from "./runtime-set.js";
import { runtimeEvents } from "./runtime-events.js";
import { runtimeKvPredicate } from "./runtime-kv.js";
import { runtimeWatch } from "./runtime-watch.js";
import { runtimeDateHandle } from "./runtime-date.js";
import { runtimeHashPredicate } from "./runtime-crypto.js";
import { runtimePem } from "./runtime-pem.js";
import { colorMembers, layoutMembers } from "./color-layout-members.js";
import { runtimeColorLayout } from "./runtime-color-layout.js";

function runtimeMarkup() { return join([runtimeHtml(), runtimeMarkdown()], ""); }
function runtimeCollections() { return join([runtimeCollectionMembers(), runtimeMap(), runtimeSet()], ""); }
function runtimeCryptoData() { return join([runtimeHashPredicate(), runtimePem()], ""); }

export function utilityModule(specifier) {
  if (specifier === "jayess:color") { return { members: colorMembers, emit: runtimeColorLayout, key: "color-layout" }; }
  if (specifier === "jayess:layout") { return { members: layoutMembers, emit: runtimeColorLayout, key: "color-layout" }; }
  if (specifier === "jayess:html") { return { members: htmlMembers, emit: runtimeMarkup, key: "jayess:html" }; }
  if (specifier === "jayess:markdown") { return { members: markdownMembers, emit: runtimeMarkup, key: "jayess:html" }; }
  if (specifier === "jayess:compress") { return { members: compressMembers, emit: runtimeCompress, key: specifier }; }
  if (specifier === "jayess:log") { return { members: logMembers, emit: runtimeLog, key: specifier }; }
  if (specifier === "jayess:terminal") { return { members: terminalMembers, emit: runtimeTerminal, key: specifier }; }
  if (specifier === "jayess:collections/map") { return { members: mapMembers, emit: runtimeCollections, key: "collections" }; }
  if (specifier === "jayess:collections/set") { return { members: setMembers, emit: runtimeCollections, key: "collections" }; }
  if (specifier === "jayess:events") { return { members: eventMembers, emit: runtimeEvents, key: specifier }; }
  if (specifier === "jayess:kv") { return { members: kvMembers, emit: runtimeKvPredicate, key: specifier }; }
  if (specifier === "jayess:watch") { return { members: watchMembers, emit: runtimeWatch, key: specifier }; }
  if (specifier === "jayess:date") { return { members: dateMembers, emit: runtimeDateHandle, key: specifier }; }
  if (specifier === "jayess:crypto") { return { members: cryptoMembers, emit: runtimeCryptoData, key: specifier }; }
  return null;
}
