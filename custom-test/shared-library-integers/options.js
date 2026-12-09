export const options = {
  projectKind: "shared-library",
  catchExportErrors: true,
  exportParameters: { score: ["i16", "u64"], maybe: ["u16?"] },
  exportReturns: { score: "i16", maybe: "u16?" },
};
