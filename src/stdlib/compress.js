export const compressBuiltins = new Map(["deflate", "inflate", "gzip", "gunzip"].map((name) => [
  name, { intrinsic: `compress.${name}`, parameterTypes: ["bytes"], returnType: "bytes" },
]));
