import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'stdlib/money.js',area:'stdlib',role:'money',version:'7100.0.0'});
const ten=n=>10n**BigInt(n);
const fractionDigitsOf=v=>{const n=Number(v);if(!Number.isInteger(n)||n<0||n>6)throw new RangeError('fractionDigits must be an integer from 0 to 6');return n};
function rational(value){
  if(typeof value==='bigint')return [value,1n];
  const raw=String(value).trim();if(!raw)throw new TypeError('Amount must be numeric');
  const m=/^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(raw);if(!m)throw new TypeError('Amount must be finite numeric data');
  const sign=m[1]==='-'?-1n:1n,digits=(m[2]+(m[3]||'')).replace(/^0+(?=\d)/,''),frac=(m[3]||'').length,exp=Number(m[4]||0);if(!Number.isSafeInteger(exp)||Math.abs(exp)>1000)throw new RangeError('Amount exponent is out of range');
  let num=sign*BigInt(digits||'0'),den=ten(frac);if(exp>0)num*=ten(exp);else if(exp<0)den*=ten(-exp);return [num,den];
}
function roundDiv(num,den){if(den===0n)throw new RangeError('Division by zero');if(den<0n){num=-num;den=-den}const sign=num<0n?-1n:1n,abs=num<0n?-num:num,q=abs/den,r=abs%den;return sign*(q+(r*2n>=den?1n:0n))}
export class Money {
  constructor(minor,currency='USD',fractionDigits=2){this.minor=BigInt(minor);this.currency=String(currency).toUpperCase();this.fractionDigits=fractionDigitsOf(fractionDigits);Object.freeze(this)}
  static from(value,currency='USD',fractionDigits=2){const fd=fractionDigitsOf(fractionDigits),[num,den]=rational(value);return new Money(roundDiv(num*ten(fd),den),currency,fd)}
  assert(x){if(!(x instanceof Money)||x.currency!==this.currency||x.fractionDigits!==this.fractionDigits)throw new Error('Money currency mismatch')}
  add(x){this.assert(x);return new Money(this.minor+x.minor,this.currency,this.fractionDigits)}
  subtract(x){this.assert(x);return new Money(this.minor-x.minor,this.currency,this.fractionDigits)}
  multiply(n){const [num,den]=rational(n);return new Money(roundDiv(this.minor*num,den),this.currency,this.fractionDigits)}
  divide(n){const [num,den]=rational(n);if(num===0n)throw new RangeError('Cannot divide money by zero');return new Money(roundDiv(this.minor*den,num),this.currency,this.fractionDigits)}
  compare(x){this.assert(x);return this.minor<x.minor?-1:this.minor>x.minor?1:0}
  abs(){return new Money(this.minor<0n?-this.minor:this.minor,this.currency,this.fractionDigits)}
  decimal(){const neg=this.minor<0n,abs=neg?-this.minor:this.minor,scale=ten(this.fractionDigits),whole=abs/scale,fraction=(abs%scale).toString().padStart(this.fractionDigits,'0');return `${neg?'-':''}${whole}${this.fractionDigits?'.'+fraction:''}`}
  value(){return Number(this.decimal())}
  format(locale='en',options={}){return new Intl.NumberFormat(locale,{style:'currency',currency:this.currency,...options}).format(this.value())}
  toJSON(){return {amount:this.value(),decimal:this.decimal(),minor:this.minor.toString(),currency:this.currency,fractionDigits:this.fractionDigits}}
}
export const money=Object.freeze({from:Money.from,add:(a,b)=>a.add(b),subtract:(a,b)=>a.subtract(b),format:(x,locale)=>x.format(locale),compare:(a,b)=>a.compare(b)});
