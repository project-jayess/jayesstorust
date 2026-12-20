import { get } from "jayess:object";
import { readTextSync } from "jayess:fs";

export function addUploadRoute(app) {
  app.post("/upload", (req, res) => {
    for (const file of req.files) {
      res.status(201).json({ filename: file.filename, field: file.field, note: get(req.form, "note"), contents: readTextSync(file.path) });
      return;
    }
    res.status(400).send("Choose a file");
  });
}
