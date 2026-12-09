import * as sogl from "jayess:sokol/raw";
import { print } from "jayess:console";

function main() {
  const sdk = sogl.sdkInfo();
  if (sdk.license !== "Zlib" || sdk.revision !== "eed75175c077f83893786d27bd9b24567c0d79b5") {
    throw "wrong SDK metadata";
  }
  sogl.sgSetup();
  if (sogl.sgQueryBackend() !== "dummy") { throw "expected the SDK dummy backend"; }
  const buffer = sogl.sgMakeBuffer(42);
  if (!sogl.sgBufferValid(buffer)) { throw "SDK buffer creation failed"; }
  sogl.sgBeginPass({ width: 32, height: 16 });
  sogl.sgEndPass();
  sogl.sgCommit();
  sogl.sgDestroyBuffer(buffer);
  if (sogl.sgBufferValid(buffer)) { throw "SDK buffer was not released"; }
  sogl.sgShutdown();
  print(42);
  return 42;
}
