import * as compress from "jayess:compress";
import * as bytes from "jayess:bytes";
import { create } from "jayess:buffer";
import { hexDecode, hexEncode } from "jayess:encoding";
import { print } from "jayess:console";

function main() {
  const input = bytes.fromUtf8("123456789");
  if (hexEncode(compress.deflate(input)) !== "010900f6ff313233343536373839") { return 1; }
  const external = hexDecode("1f8b080000000000040a010900f6ff3132333435363738392639f4cb09000000");
  if (!bytes.equals(compress.gunzip(external), input)) { return 2; }
  const big = create(65536);
  bytes.set(big, 65535, 42);
  if (!bytes.equals(compress.inflate(compress.deflate(big)), big)) { return 3; }
  if (bytes.length(compress.gunzip(compress.gzip(create(0)))) !== 0) { return 4; }
  const gzip = compress.gzip(input);
  bytes.set(gzip, bytes.length(gzip) - 8, 0);
  try { compress.gunzip(gzip); return 5; } catch (message) {
    if (message !== "compress.gunzip: invalid gzip checksum") { return 6; }
  }
  try { compress.inflate(hexDecode("010100ffff")); return 7; } catch (message) {}
  print(42);
  return 42;
}
