import { signSession, verifySession } from "jayess:http";
import { replaceFirst } from "jayess:string";

export function checkSession() {
  const secret = "probe-secret";
  const signed = signSession("42", secret);
  const expected = "42.c45c4ca174f631162c9e6d9ef84f79b70470458eeb0546bee2c86d69f9b13553";
  if (signed !== expected || verifySession(signed, secret) !== "42") { return false; }
  if (verifySession(replaceFirst(signed, "42.", "41."), secret) !== null ||
      verifySession(replaceFirst(signed, ".c", ".g"), secret) !== null ||
      verifySession(signed, "wrong-key") !== null ||
      verifySession("42.bad", secret) !== null || verifySession(null, secret) !== null) { return false; }
  const unicode = signSession("café", "clé");
  if (verifySession(unicode, "clé") !== "café") { return false; }

  try { signSession("a.b", secret); return false; } catch {}
  try { signSession("a;b", secret); return false; } catch {}
  try { verifySession(signed, ""); return false; } catch {}
  return true;
}
