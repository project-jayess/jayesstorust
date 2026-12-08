const inputs = [{ base: "number" }, ["number", "number"]];

export const options = {
  projectKind: "shared-library",
  exportParameters: {
    scoreDefault: inputs,
    scoreWithExtras: [...inputs, "number?", "number", "number"],
  },
};
