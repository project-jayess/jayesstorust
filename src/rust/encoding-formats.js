export function encodingFormats() {
  return [
    { name: "hex", input: "bytes", output: "string" },
    { name: "base64", input: "bytes", output: "string" },
    { name: "ascii", input: "string", output: "bytes" },
    { name: "utf16", input: "string", output: "bytes" },
    { name: "uri", input: "string", output: "string" },
  ];
}
