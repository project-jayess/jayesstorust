export const options = {
  projectKind: "shared-library",
  exportParameters: {
    notify: ["null"],
    relay: [{ $nullable: ["null"] }],
    emptyShapes: [[], {}],
    nulls: [{ $sequence: "null" }],
  },
};
