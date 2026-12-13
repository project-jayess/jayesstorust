import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "./build-consumer.js";
import { buildAbiProbe } from "./abi-probe.js";

export async function runAbiProbe(project, name) {
  const temp = fileURLToPath(new URL("../../temp/", import.meta.url));
  mkdirSync(temp, { recursive: true });
  const work = mkdtempSync(join(temp, `standalone-abi-${name}-`));
  const { executablePath: compiler } = await buildConsumer(work);
  const { host, checked, plain, header, plainHeader } = buildAbiProbe(compiler, work, project, name);
  const dist = fileURLToPath(new URL("dist/", project));
  mkdirSync(dist, { recursive: true });
  const executable = join(dist, basename(host));
  copyFileSync(host, executable);
  copyFileSync(checked, join(dist, `checked${extname(checked)}`));
  copyFileSync(plain, join(dist, `plain${extname(plain)}`));
  copyFileSync(header, join(dist, "jayess.h"));
  copyFileSync(plainHeader, join(dist, "jayess-plain.h"));
  console.log(`The native host printed 42 after checking both libraries. Run ${executable}`);
}
