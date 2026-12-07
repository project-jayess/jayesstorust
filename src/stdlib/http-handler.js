import { canAssign, functionType, isFunctionType } from "../semantic/value-types.js";
import { httpReply, httpRequest } from "./http-server.js";

export const httpHandlerParameters = [httpRequest, httpReply];
export const httpHandlerContext = functionType(httpHandlerParameters, "null");
export const storedHttpHandler = functionType(httpHandlerParameters, "null", true);

export function isHttpHandler(type) {
  return isFunctionType(type) && type.parameters.length === httpHandlerParameters.length &&
    httpHandlerParameters.every((parameter, index) => canAssign(parameter, type.parameters[index]));
}
