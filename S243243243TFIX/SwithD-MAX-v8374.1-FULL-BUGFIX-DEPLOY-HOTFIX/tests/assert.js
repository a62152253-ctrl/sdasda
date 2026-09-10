import {isDeepStrictEqual} from 'node:util';
export function ok(value,message='assertion failed'){if(!value)throw new Error(message);return value}
export function eq(actual,expected,message=''){if(!isDeepStrictEqual(actual,expected))throw new Error(`${message?message+' · ':''}expected ${inspect(expected)}, got ${inspect(actual)}`)}
export function notEq(actual,expected,message=''){if(isDeepStrictEqual(actual,expected))throw new Error(`${message?message+' · ':''}values should differ: ${inspect(actual)}`)}
export function match(value,pattern,message=''){if(!(pattern instanceof RegExp?pattern.test(String(value)):String(value).includes(String(pattern))))throw new Error(`${message?message+' · ':''}${inspect(value)} does not match ${pattern}`)}
export function throws(fn,matcher=null){try{fn()}catch(error){assertError(error,matcher);return error}throw new Error('expected function to throw')}
export async function throwsAsync(fn,matcher=null){try{await fn()}catch(error){assertError(error,matcher);return error}throw new Error('expected async function to throw')}
export function approx(actual,expected,tolerance=1e-6){if(Math.abs(Number(actual)-Number(expected))>tolerance)throw new Error(`expected ${actual} ≈ ${expected} ± ${tolerance}`)}
function assertError(error,matcher){if(!matcher)return;if(matcher instanceof RegExp&&!matcher.test(String(error?.message||error)))throw new Error(`error '${error?.message}' does not match ${matcher}`);if(typeof matcher==='string'&&!String(error?.message||error).includes(matcher))throw new Error(`error '${error?.message}' does not include '${matcher}'`);if(typeof matcher==='function'&&!matcher(error))throw new Error('thrown error did not satisfy matcher')}
function inspect(value){try{return JSON.stringify(value)}catch{return String(value)}}
