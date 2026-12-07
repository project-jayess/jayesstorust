import * as codec from "jayess:encoding";
import { equals, fromArray, fromUtf8 } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const binary = fromArray([0, 255, 42]);
  if (codec.hexEncode(binary) !== "00ff2a" || !equals(codec.hexDecode("00FF2a"), binary)) { return 1; }
  if (codec.base64Encode(binary) !== "AP8q" || !equals(codec.base64Decode("AP8q"), binary)) { return 2; }
  if (codec.base64Encode(fromUtf8("f")) !== "Zg==" || codec.base64Encode(fromUtf8("fo")) !== "Zm8=") { return 3; }
  if (codec.asciiDecode(codec.base64Decode("Zg==")) !== "f" || codec.asciiDecode(codec.base64Decode("Zm8=")) !== "fo") { return 4; }
  if (codec.asciiDecode(codec.asciiEncode("A\x00")) !== "A\x00") { return 5; }
  if (!equals(codec.utf16Encode("Hi"), fromArray([72, 0, 105, 0])) || codec.utf16Decode(codec.utf16Encode("Hi")) !== "Hi") { return 6; }
  const encoded = "%C3%A9%20%2B%2F";
  if (codec.uriEncode("é +/") !== encoded || codec.uriDecode(encoded) !== "é +/" || codec.uriDecode("+") !== "+") { return 7; }
  try { codec.base64Decode("Zh=="); return 8; } catch (message) {}
  try { codec.base64Decode("Zg==Zm8="); return 9; } catch (message) {}
  try { codec.hexDecode("0z"); return 10; } catch (message) {}
  try { codec.asciiEncode("é"); return 11; } catch (message) {}
  try { codec.utf16Decode(fromArray([72])); return 12; } catch (message) {}
  try { codec.uriDecode("%FF"); return 13; } catch (message) {}
  const unicode = fromArray([233, 0, 61, 216, 0, 222]);
  if (!equals(codec.utf16Encode("é😀"), unicode) || codec.utf16Decode(unicode) !== "é😀") { return 14; }
  try { codec.utf16Decode(fromArray([61, 216, 65, 0])); return 15; } catch (message) {}
  try { codec.utf16Decode(fromArray([0, 222])); return 16; } catch (message) {}
  print(42);
  return 42;
}
