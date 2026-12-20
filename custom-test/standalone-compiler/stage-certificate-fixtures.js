import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

export function stageCertificateFixtures(work) {
  const directory = join(work, "custom-test", "https-client", "fixtures");
  mkdirSync(directory, { recursive: true });
  for (const name of ["server.pem", "ca.pem"]) {
    copyFileSync(new URL(`../https-client/fixtures/${name}`, import.meta.url), join(directory, name));
  }
}
