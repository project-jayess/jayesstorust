export const options = {
  projectKind: "shared-library",
  catchExportErrors: true,
  exportParameters: { guarded: ["boolean"], notify: ["boolean"], choice: [{ $union: ["boolean", "string", "null"] }] },
};
