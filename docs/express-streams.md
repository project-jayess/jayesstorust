# Express uploads and streams

`res.stream` sends bytes and `res.streamText` sends text. Each accepts a readable file stream or an async producer that returns one chunk or `null` at EOF. Use an optional options object for `contentType`, `headers`, or `status`. The optional third argument sets the read chunk size. [HTTP streaming and backpressure](http-stream-backpressure.md)

Pass `multipart(directory, options?)` as the `uploads` listener option to handle `multipart/form-data` uploads. File parts stream into the chosen directory. Each `req.files` entry provides `field`, `filename`, `contentType`, `path`, and `size`. `req.form` holds decoded UTF-8 text fields. Use the runtime-selected `path` to read the upload during the request.

```js
import express, { multipart } from "jayess:express";
import { createDirectoriesSync } from "jayess:fs";

function main() {
  const app = express();
  createDirectoriesSync("./temp/uploads");
  const uploads = multipart("./temp/uploads", { maxFiles: 2, maxFileBytes: 1048576 });

  app.post("/upload", (req, res) => {
    for (const file of req.files) {
      return res.status(201).json({ filename: file.filename, size: file.size });
    }
    return res.status(400).send("Choose a file");
  });

  return app.listen({ port: 3000, maxBodyBytes: 3145728, uploads });
}
```

The listener's `maxBodyBytes` applies to the entire multipart body. `maxFiles`, `maxFileBytes`, and `maxFieldBytes` default to 8 files, 8 MiB per file, and 64 KiB per text field. At most 128 text fields are accepted. Invalid multipart data receives `400`, and uploads above a limit receive `413`. Temporary files are removed after the request finishes or is rejected.
