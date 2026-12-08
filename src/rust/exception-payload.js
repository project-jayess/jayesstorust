export const exceptionPayloadType = "(&'static str, String)";
export const exceptionMarker = '"jayess:throw"';

export function emitThrow(value) {
  return `std::panic::resume_unwind(Box::new((${exceptionMarker}, (${value}).to_string())));`;
}

export const taggedException = (value) => `${value}.0 == ${exceptionMarker}`;

export const exceptionMessage = (payload) =>
  `${payload}.downcast_ref::<${exceptionPayloadType}>().filter(|message| ${taggedException("message")}).map(|message| message.1.as_str())`;
