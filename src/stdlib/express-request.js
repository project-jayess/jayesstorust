import { nullable, recordType, sequenceType } from "../semantic/value-types.js";
import { httpRequest } from "./http-server.js";
import { stringDictionary } from "./string-dictionary.js";

export const expressFiles = sequenceType(recordType([
  ["field", "string"], ["filename", "string"], ["contentType", "string"], ["path", "string"], ["size", "number"],
]));

export const expressRequest = recordType([
  ...httpRequest.fields, ["baseUrl", "string"], ["originalUrl", "string"], ["parsedBody", nullable("jsonValue")],
  ["query", stringDictionary], ["locals", "expressContext"], ["session", nullable("expressSession")],
  ["form", stringDictionary], ["files", expressFiles],
]);

export const expressGetHeader = {
  intrinsic: "express.request.get", parameterTypes: ["string"], returnType: nullable("string"),
};
