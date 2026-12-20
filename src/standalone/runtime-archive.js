import { join } from "jayess:array";
import { tarPath } from "../rust/tar-path.js";
import { tarAppendRuntime } from "../rust/tar-append-runtime.js";
import { tarExtractRuntime } from "../rust/tar-extract-runtime.js";
import { runtimeArchiveData } from "./runtime-archive-data.js";
import { runtimeArchiveDirectory } from "./runtime-archive-directory.js";

export function runtimeArchive(tarAlias, capabilityAlias) {
  return join(["\nmod archive_runtime {\nuse super::*;\nuse ", tarAlias, " as jayess_tar;\n", tarPath, tarAppendRuntime,
    tarExtractRuntime, runtimeArchiveData, runtimeArchiveDirectory(capabilityAlias), "\n}\npub use self::archive_runtime::*;\n"], "");
}
