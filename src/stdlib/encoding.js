import { encodingFormats } from "../rust/encoding-formats.js";

const operation = (name, input, output) =>
  [name, { intrinsic: `encoding.${name}`, parameterTypes: [input], returnType: output }];

export const encodingBuiltins = new Map([
  ...encodingFormats().flatMap(({name, input, output}) => [
    operation(`${name}Encode`, input, output), operation(`${name}Decode`, output, input),
  ]),
]);
