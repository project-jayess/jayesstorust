import { join, mutable, push } from "jayess:array";
import { tomlVersion } from "../rust/toml-values.js";
import { uuidDependency } from "../rust/uuid-runtime.js";
import { regexDependency } from "../rust/regex-runtime.js";
import { xmlDependency } from "../rust/xml-data-runtime.js";
import { capStdDependency } from "../stdlib/cap-std-dependency.js";
import { tarDependency } from "../stdlib/tar-dependency.js";
import { chronoDependency, jiffDependency } from "../stdlib/date-dependencies.js";
import { ringDependency } from "../stdlib/ring-dependency.js";
import { x509Dependency } from "../rust/x509-dependency.js";
import { httpClientDependency, httpServerDependency, httpPemDependency } from "../stdlib/http-dependencies.js";
import { expressTokio, expressHyper, expressHyperUtil, expressBodyUtil, expressTls } from "../stdlib/express-transport-dependencies.js";
import { cargoDependency, featureList } from "./cargo-dependencies.js";
import { registerDesktopCrate } from "./desktop-crate-catalog.js";

function dependency(name, alias, version, defaultFeatures = true, features = featureList()) {
  return { name, alias, version, defaultFeatures, features };
}

const dependencies = [
  dependency(uuidDependency.name, "", uuidDependency.location.version, true, mutable(uuidDependency.location.features)),
  dependency("toml", "jayess_toml", tomlVersion),
  dependency(regexDependency.name, regexDependency.alias, regexDependency.location.version),
  dependency(xmlDependency.name, xmlDependency.alias, xmlDependency.location.version),
  dependency(capStdDependency.name, capStdDependency.alias, capStdDependency.location.version),
  dependency(tarDependency.name, tarDependency.alias, tarDependency.location.version, false),
  dependency(chronoDependency.name, chronoDependency.alias, chronoDependency.location.version, false,
    mutable(chronoDependency.location.features)),
  dependency(jiffDependency.name, jiffDependency.alias, jiffDependency.location.version),
  dependency(ringDependency.name, ringDependency.alias, ringDependency.location.version),
  dependency(x509Dependency.name, x509Dependency.alias, x509Dependency.location.version),
  dependency(httpClientDependency.name, httpClientDependency.alias, httpClientDependency.location.version, false,
    mutable(httpClientDependency.location.features)),
  dependency(httpServerDependency.name, httpServerDependency.alias, httpServerDependency.location.version, true,
    mutable(httpServerDependency.location.features)),
  dependency(httpPemDependency.name, httpPemDependency.alias, httpPemDependency.location.version),
  dependency(expressTokio.name, expressTokio.alias, expressTokio.location.version, true, mutable(expressTokio.location.features)),
  dependency(expressHyper.name, expressHyper.alias, expressHyper.location.version, true, mutable(expressHyper.location.features)),
  dependency(expressHyperUtil.name, expressHyperUtil.alias, expressHyperUtil.location.version, true, mutable(expressHyperUtil.location.features)),
  dependency(expressBodyUtil.name, expressBodyUtil.alias, expressBodyUtil.location.version),
  dependency(expressTls.name, expressTls.alias, expressTls.location.version, false, mutable(expressTls.location.features)),
  dependency("multer", "jayess_multer", "=3.1.0", false),
  dependency("futures-core", "jayess_futures_core", "=0.3.34"),
];

export function registerRuntimeCrate(native, name) {
  for (const registered of dependencies) {
    if (registered.name !== name) { continue; }
    const features = featureList();
    for (const feature of registered.features) { push(features, feature); }
    return cargoDependency(native, { packageName: name, path: "", version: registered.version,
      defaultFeatures: registered.defaultFeatures, features }, registered.alias);
  }
  const desktop = registerDesktopCrate(native, name);
  if (desktop !== null) { return desktop; }
  throw join(["Unknown standalone runtime crate '", name, "'"], "");
}
