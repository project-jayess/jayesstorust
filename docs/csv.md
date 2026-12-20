# CSV

`parse(text)` from `jayess:csv` returns a read-only sequence of rows, each a sequence of strings. Commas separate fields and line feeds separate rows. Carriage returns outside quotes are ignored, so CRLF input is accepted. Quoted fields preserve embedded line breaks, and two adjacent quotes inside a quoted field decode to one quote. Malformed quoting raises a catchable Jayess exception.

`stringify(rows)` accepts rows of strings, including rows of different lengths. It separates rows with line feeds and quotes fields containing commas, quotes, carriage returns, or line feeds. Empty cells are quoted to distinguish a document containing one empty field from an empty document. A zero-cell row is serialized as one empty field.

Run `node custom-test/csv/run.js` to verify transpile-only output and build the native probe. It prints `42` and saves the executable in `custom-test/csv/dist/`.

Run `node custom-test/csv/run-standalone.js` to exercise the same parser and
formatter through the standalone compiler.
