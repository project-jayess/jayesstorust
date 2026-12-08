import { error, write } from "jayess:console";
import * as fs from "jayess:fs";
import { sleep } from "jayess:thread";
import { append_input, invalid_stderr, sample, write_pid } from "rust:pipeline-probe";

export const started = "pipeline-started.flag";
export const release = "pipeline-release.flag";
export const unexpected = "pipeline-unexpected.flag";

export function waitFor(path, attempts = 800) {
  for (var attempt = 0; attempt < attempts; attempt++) {
    if (fs.existsSync(path)) { return true; }
    sleep(5);
  }
  return false;
}

export function child(mode) {
  switch (mode) {
    case "sample": sample(); return 0;
    case "append": append_input(); return 0;
    case "gate":
      fs.writeTextSync(started, "ready");
      if (!waitFor(release)) { return 1; }
      sample();
      return 0;
    case "blocked":
      write_pid(started);
      if (!waitFor(release, 4000)) { return 1; }
      return 0;
    case "fail": invalid_stderr(); return 7;
    case "excess stdout":
      write("12345");
      sleep(1500);
      fs.writeTextSync(unexpected, "stdout stage survived");
      return 0;
    case "excess stderr":
      error("12345");
      sleep(1500);
      fs.writeTextSync(unexpected, "stderr stage survived");
      return 0;
    case "unexpected": fs.writeTextSync(unexpected, "ran"); return 0;
    default: return 1;
  }
}
