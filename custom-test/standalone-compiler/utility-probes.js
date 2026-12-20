const printsAnswer = (name) => ({ name, status: 42, stdout: "42" });

export const utilityProbes = [
  ...["html", "html-sanitize", "markdown", "terminal", "compress", "color", "layout"].map(printsAnswer),
  { name: "json-log", status: 42, stdout: "[debug] starting\n[info] ready\n[custom] done\n42",
    stderr: "[warn] warning\n[error] failure\n[warn] explicit" },
  ...["collections-map", "collections-map-identity", "collections-set",
    "collections-set-identity", "collections-json-identity", "standalone-collection-ownership"].map(printsAnswer),
  { name: "events", status: 0, stdout: "12111" },
  ...["watch", "kv", "archive", "archive-directory", "date", "date-zone-clock"].map(printsAnswer),
  { name: "calendar-date", status: 42, stdout: "Date-only parsing, calendar shifts, and zoned dates passed." },
  ...["crypto", "crypto-hash-handle", "hash-values"].map(printsAnswer),
  ...["crypto-pem", "crypto-trust-anchors", "crypto-x509", "crypto-x509-chain"]
    .map((name) => ({ ...printsAnswer(name), certificateFixtures: true })),
];
