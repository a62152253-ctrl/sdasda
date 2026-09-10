export const SwithTextEncoder=globalThis.TextEncoder;
export const SwithTextDecoder=globalThis.TextDecoder;
export const encodeUtf8=value=>new TextEncoder().encode(String(value));
export const decodeUtf8=(bytes,options={})=>new TextDecoder('utf-8',options).decode(bytes);
export function base64Encode(bytes){return Buffer.from(bytes instanceof Uint8Array?bytes:encodeUtf8(bytes)).toString('base64')}
export function base64Decode(value){return new Uint8Array(Buffer.from(String(value),'base64'))}
