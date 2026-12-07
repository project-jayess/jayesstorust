export const exceptionPayloadType = "(&'static str, String)";
export const exceptionMarker = '"jayess:throw"';

export const taggedException = (value) => `${value}.0 == ${exceptionMarker}`;

export const exceptionMessage = (payload) =>
  `${payload}.downcast_ref::<${exceptionPayloadType}>().filter(|message| ${taggedException("message")}).map(|message| message.1.as_str())`;
