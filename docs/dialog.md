# Native dialogs

`jayess:dialog` provides task-returning `openFile(options)`, `saveFile(options)`, `openDirectory(options)`, and `message(options)`. Consuming a task opens the dialog on the calling thread. Use the main thread for desktop dialogs. The adapters target Windows, macOS, and Linux. Other targets compile with a catchable unavailable-host diagnostic.

On Linux, file and directory pickers use XDG Desktop Portal through the desktop session. Install a portal backend for the desktop environment and Zenity for message dialogs and picker fallback. The backend can report a missing desktop service as cancellation. [Rust native dialog adapter](https://docs.rs/rfd/0.18.0/rfd/#linux--bsd-backends)

- Pickers accept `title` and `defaultPath`, which sets the starting directory. Open and save pickers also accept `filters`, an array of `{ name, extensions }` objects. Use plain extensions such as `"png"`.
- `openFile` accepts `multiple`. With it enabled, a successful selection returns a sequence of paths. A single selection returns a path string. Picker cancellation returns null.
- `saveFile` accepts `defaultName` and returns the selected path. The caller writes the file.
- `message` accepts `title`, `message`, `detail`, `kind`, and `buttons`. Supported button sets are `ok`, `okCancel`, `yesNo`, and `yesNoCancel`. The result is `ok`, `cancel`, `yes`, or `no`. The `question` kind uses the informational style.

## Confirm an action

Use `waitSync` to show the confirmation on the calling thread and read
the selected button.

```js
import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { message } from "jayess:dialog";

function main() {
  const answer = waitSync(message({
    title: "Confirm",
    message: "Continue with this action?",
    buttons: "okCancel",
  }));
  print(answer === "ok" ? "Confirmed" : "Cancelled");
  return 0;
}
```

Run `node custom-test/dialog/run.js` to compare compiler modes and build the native probe. By default it tests validation and prints `42`. Pass `--open`, `--save`, `--directory`, or `--message` to the executable to exercise that dialog interactively.
