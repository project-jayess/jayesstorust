// These values retain data only. Their Rust representations cannot acquire
// references to Jayess containers or callbacks after construction.
export const closedDataValues = ["markup", "jsonValue", "validationSchema", "dateHandle", "regexHandle"];

export const collectionDataElements = ["string", "number", "boolean", "bytes", ...closedDataValues];
