const codecs = [
  ["hex", "bytes", "string"],
  ["base64", "bytes", "string"],
  ["ascii", "string", "bytes"],
  ["utf16", "string", "bytes"],
  ["uri", "string", "string"],
];

const operation = (name, input, output) =>
  [name, { intrinsic: `encoding.${name}`, parameterTypes: [input], returnType: output }];

export const encodingBuiltins = new Map([
  ...codecs.flatMap(([name, input, output]) => [
    operation(`${name}Encode`, input, output), operation(`${name}Decode`, output, input),
  ]),
]);
