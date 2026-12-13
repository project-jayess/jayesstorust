import * as fs from "jayess:fs";
import * as background from "jayess:fs/background";
import { waitSync } from "jayess:async";
import { asNumber, get } from "jayess:json";
import { join } from "jayess:path";

export function files(root) {
  const data = { answer: 19 };
  const saved = join(root, "saved.json");
  const pending = join(root, "pending.json");
  const later = fs.writeJson(pending, data);
  const worker = background.writeJson(saved, data);
  data.answer = 42;
  waitSync(worker);
  waitSync(later);
  if (asNumber(get(waitSync(background.readJson(saved)), "answer")) !== 19) { return false; }
  if (asNumber(get(waitSync(fs.readJson(pending)), "answer")) !== 42) { return false; }
  const exclusive = join(root, "exclusive.txt");
  if (fs.existsSync(exclusive)) { fs.removeSync(exclusive); }
  const create = fs.writeNewText(exclusive, "first");
  if (fs.existsSync(exclusive)) { return false; }
  waitSync(create);
  try {
    waitSync(background.writeNewText(exclusive, "second"));
    return false;
  } catch (reason) {
    return fs.readTextSync(exclusive) === "first";
  }
}
