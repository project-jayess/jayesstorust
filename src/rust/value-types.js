import { isAggregateType, isFunctionType, isNullableType, isUnionType } from "../semantic/value-types.js";
import { storedFields } from "../ast/aggregate-fields.js";
import { threadValueType } from "./emit-thread-values.js";
import { cancellationTokenType } from "./emit-cancellation.js";
import { subprocessBufferType, subprocessControlType, subprocessStreamType } from "./subprocess-stream-types.js";
import { watchHandleType } from "./watch-snapshot.js";
import { eventEmitterType } from "./emit-events.js";
import { collectionMember } from "../semantic/collection-member.js";
import { opaqueHandleType } from "./opaque-handle.js";

const fileStreamType = "std::rc::Rc<std::cell::RefCell<Option<std::fs::File>>>";
const tcpSocketType = "std::rc::Rc<std::cell::RefCell<Option<std::net::TcpStream>>>";
export const listenerCallbackType = `std::rc::Rc<dyn Fn(${tcpSocketType})>`;
const httpReplyType = `std::rc::Rc<std::cell::RefCell<(
  u16, std::collections::BTreeMap<String, String>, Vec<u8>, bool, Option<(crate::JayessHttpSource, usize)>
)>>`;
const textType = "std::rc::Rc<str>";
const bytesType = "std::rc::Rc<std::cell::RefCell<Vec<u8>>>";
const dictionaryType = (value) => `std::rc::Rc<std::cell::RefCell<std::collections::BTreeMap<${textType}, ${value}>>>`;
const httpRequestType = `std::rc::Rc<std::cell::RefCell<(${textType}, ${textType}, ${dictionaryType(textType)},
  ${bytesType}, ${dictionaryType(textType)})>>`;
export const httpHandlerType = `std::rc::Rc<dyn Fn(${httpRequestType}, ${httpReplyType})>`;
export const httpDispatchFutureType = "std::pin::Pin<Box<dyn std::future::Future<Output = ()>>>";
export const httpDispatchHandlerType = `std::rc::Rc<dyn Fn(${httpRequestType}, ${httpReplyType})
  -> ${httpDispatchFutureType}>`;

const rustTypes = Object.freeze({
  timerToken: "crate::JayessTimerToken",
  number: "f64",
  boolean: "bool",
  string: "std::rc::Rc<str>",
  markup: "std::rc::Rc<str>",
  null: "()",
  generatorResumePayload: "crate::JayessCompletion",
  jsonValue: "crate::JsonValue",
  validationSchema: "crate::ValidationSchema",
  hashHandle: opaqueHandleType,
  watchHandle: watchHandleType,
  kvHandle: opaqueHandleType,
  regexHandle: opaqueHandleType,
  dateHandle: "std::rc::Rc<i64>",
  tcpSocket: tcpSocketType,
  tcpListener: "std::rc::Rc<std::cell::RefCell<Option<std::net::TcpListener>>>",
  tcpCallbackListener: "crate::JayessScheduledListener",
  httpReply: httpReplyType,
  httpServer: `std::rc::Rc<std::cell::RefCell<Option<(jayess_tiny_http::Server, ${httpDispatchHandlerType}, usize)>>>`,
  bytes: bytesType,
  cancellationToken: cancellationTokenType,
  processHandle: `std::rc::Rc<std::cell::RefCell<Option<(std::sync::Arc<${subprocessControlType}>, std::thread::JoinHandle<std::io::Result<(std::process::Output, bool, bool)>>, ${subprocessBufferType}, ${subprocessBufferType})>>>`,
  subprocessStream: subprocessStreamType,
  fileReadStream: fileStreamType,
  fileWriteStream: fileStreamType,
  rasterSurface: "crate::jayess_skia_raster::RasterSurface",
  interactiveMarkup: "std::rc::Rc<crate::jayess_scene_bindings::Markup>",
  fontHandle: "crate::jayess_bitmap_font::FontHandle",
  nativeWindow: "crate::jayess_window::WindowHandle",
  nativeWebView: "crate::jayess_webview::WebViewHandle",
  nativeMedia: "crate::jayess_media::MediaHandle",
  webAsset: "std::rc::Rc<crate::jayess_webview_assets::Asset>",
  skiaScene: opaqueHandleType,
  skiaAnimation: opaqueHandleType,
  gpuDevice: "crate::jayess_gpu_device::DeviceHandle",
  gpuSurface: "crate::jayess_gpu_surface::SurfaceHandle",
  gpuFrame: "crate::jayess_gpu_frame::FrameHandle",
  gpuBuffer: "crate::jayess_gpu_buffer::BufferHandle",
  gpuTexture: "crate::jayess_gpu_texture::TextureHandle",
  gpuShader: "crate::jayess_gpu_shader::ShaderHandle",
  gpuPipeline: "crate::jayess_gpu_pipeline::PipelineHandle",
});

export function rustType(type) {
  if (type === collectionMember) return "crate::JayessCollectionMember";
  if (type?.kind === "eventEmitter") return eventEmitterType(type.payload.map(rustType));
  if (type === "setHandle") return `std::rc::Rc<std::cell::RefCell<Vec<${rustType(collectionMember)}>>>`;
  if (type === "mapHandle") {
    const member = rustType(collectionMember);
    return `std::rc::Rc<std::cell::RefCell<Vec<(${member}, ${member})>>>`;
  }
  if (type?.kind === "asyncTask") return `std::rc::Rc<std::cell::RefCell<crate::JayessTask<${rustType(type.result)}>>>`;
  if (type?.kind === "channel") return threadValueType(type);
  if (type?.kind === "threadHandle") {
    const result = threadValueType(type.result);
    const outcome = type.throws === undefined ? result : `Result<${result}, ${threadValueType(type.throws)}>`;
    return `std::rc::Rc<std::cell::RefCell<Option<std::thread::JoinHandle<${outcome}>>>>`;
  }
  if (type?.kind === "vector") return `std::rc::Rc<std::cell::RefCell<Vec<${rustType(type.element)}>>>`;
  if (type?.kind === "dictionary") return dictionaryType(rustType(type.element));
  if (type?.kind === "sequence") return `std::rc::Rc<Vec<${rustType(type.element)}>>`;
  if (type?.kind === "iterator") return `std::rc::Rc<std::cell::RefCell<crate::JayessIterator<${rustType(type.element)}>>>`;
  if (type?.kind === "asyncIterator") {
    return `std::rc::Rc<std::cell::RefCell<crate::JayessAsyncIterator<${rustType(type.element)}, ${rustType(type.result)}>>>`;
  }
  if (isNullableType(type)) return `Option<${rustType(type.inner)}>`;
  if (isUnionType(type)) return type.members.map(rustType).reduceRight((tail, head) => `Result<${head}, ${tail}>`);
  if (isAggregateType(type)) {
    const fields = storedFields(type).map(([, field]) => {
      const value = rustType(field);
      return type.sparse ? `Option<${value}>,` : `${value},`;
    }).join(" ");
    return `std::rc::Rc<std::cell::RefCell<(${fields})>>`;
  }
  if (!isFunctionType(type)) return rustTypes[type];
  return `std::rc::Rc<dyn Fn(${type.parameters.map(rustType).join(", ")}) -> ${rustType(type.result)}>`;
}

export function quotedString(value) {
  let escaped = '"';
  for (const character of value) {
    const codepoint = character.codePointAt(0);
    if (character === '"' || character === "\\") escaped += `\\${character}`;
    else if (codepoint < 32 || codepoint > 126) escaped += `\\u{${codepoint.toString(16)}}`;
    else escaped += character;
  }
  return escaped + '"';
}

export function stringLiteral(value) {
  return `std::rc::Rc::<str>::from(${quotedString(value)})`;
}
