// The Java runtime the compiled code runs on, part 1: values, exceptions, numbers, strings and text.
// This file is plain JavaScript that is shipped as text and run before the compiled classes, in a
// Web Worker or a Node vm. Every name starts with $ so it cannot meet a name from the learner's code.
//
// How Java values are held:
//   int, short, byte, char   a number            long     a number up to 2^53, a BigInt beyond
//   double                   a number            boolean  a boolean
//   String                   a string            null     null
//   Integer, Short, Byte     a number            Long     a BigInt
//   Character                a $Ch object        Double   a $Dbl object     (so a char or a double keeps its type inside a collection)
//   int[] char[] long[] double[] byte[] short[]  typed arrays              boolean[] and object arrays: plain arrays
'use strict';

Error.stackTraceLimit = 60;

let $idNext = 0x2f1b;
function $idHash(o) {
  let h = o.$h;
  if (h === undefined) {
    $idNext = (Math.imul($idNext, 1103515245) + 12345) & 0x7fffffff;
    h = o.$h = $idNext;
  }
  return h;
}

class $Object {
  $i0() { return this; }
  equals(o) { return this === o; }
  hashCode() { return $idHash(this); }
  toString() { return this.constructor.$jn + '@' + (this.hashCode() >>> 0).toString(16); }
}
$Object.$jn = 'java.lang.Object';
$Object.$ifs = [];

// ---- exceptions ----

class $Throwable extends Error {
  constructor() { super(); this.$msg = null; this.$cause = null; }
  $i0() { return this; }
  $i1(m) { this.$msg = m; return this; }
  $i2(m, c) { this.$msg = m; this.$cause = c; return this; }
  $i3(c) { this.$cause = c; this.$msg = c === null ? null : c.toString(); return this; }
  getMessage() { return this.$msg; }
  getCause() { return this.$cause; }
  toString() { const n = this.constructor.$jn; return this.$msg === null ? n : n + ': ' + this.$msg; }
  printStackTrace() { $out.println(this.toString()); }
  equals(o) { return this === o; }
  hashCode() { return $idHash(this); }
}
$Throwable.$jn = 'java.lang.Throwable';
$Throwable.$ifs = [];

function $defEx(base, jn) {
  const C = class extends base {};
  C.$jn = jn;
  C.$ifs = [];
  return C;
}
const $Exception = $defEx($Throwable, 'java.lang.Exception');
const $Error = $defEx($Throwable, 'java.lang.Error');
const $RuntimeException = $defEx($Exception, 'java.lang.RuntimeException');
const $IllegalArgumentException = $defEx($RuntimeException, 'java.lang.IllegalArgumentException');
const $IllegalStateException = $defEx($RuntimeException, 'java.lang.IllegalStateException');
const $NumberFormatException = $defEx($IllegalArgumentException, 'java.lang.NumberFormatException');
const $ArithmeticException = $defEx($RuntimeException, 'java.lang.ArithmeticException');
const $IndexOutOfBoundsException = $defEx($RuntimeException, 'java.lang.IndexOutOfBoundsException');
const $ArrayIndexOutOfBoundsException = $defEx($IndexOutOfBoundsException, 'java.lang.ArrayIndexOutOfBoundsException');
const $StringIndexOutOfBoundsException = $defEx($IndexOutOfBoundsException, 'java.lang.StringIndexOutOfBoundsException');
const $NullPointerException = $defEx($RuntimeException, 'java.lang.NullPointerException');
const $ClassCastException = $defEx($RuntimeException, 'java.lang.ClassCastException');
const $NegativeArraySizeException = $defEx($RuntimeException, 'java.lang.NegativeArraySizeException');
const $ArrayStoreException = $defEx($RuntimeException, 'java.lang.ArrayStoreException');
const $UnsupportedOperationException = $defEx($RuntimeException, 'java.lang.UnsupportedOperationException');
const $ConcurrentModificationException = $defEx($RuntimeException, 'java.util.ConcurrentModificationException');
const $NoSuchElementException = $defEx($RuntimeException, 'java.util.NoSuchElementException');
const $InputMismatchException = $defEx($NoSuchElementException, 'java.util.InputMismatchException');
const $EmptyStackException = $defEx($RuntimeException, 'java.util.EmptyStackException');
const $CloneNotSupportedException = $defEx($Exception, 'java.lang.CloneNotSupportedException');
const $InterruptedException = $defEx($Exception, 'java.lang.InterruptedException');
const $StackOverflowError = $defEx($Error, 'java.lang.StackOverflowError');
const $OutOfMemoryError = $defEx($Error, 'java.lang.OutOfMemoryError');
const $AssertionError = $defEx($Error, 'java.lang.AssertionError');

function $npe() { throw new $NullPointerException().$i0(); }
function $oob(i, len) { throw new $ArrayIndexOutOfBoundsException().$i1('Index ' + i + ' out of bounds for length ' + len); }
function $ioobe(i, len) { throw new $IndexOutOfBoundsException().$i1('Index ' + i + ' out of bounds for length ' + len); }
function $sioobe(m) { throw new $StringIndexOutOfBoundsException().$i1(m); }
function $cme() { throw new $ConcurrentModificationException().$i0(); }
function $nsee() { throw new $NoSuchElementException().$i0(); }
function $uoe() { throw new $UnsupportedOperationException().$i0(); }
function $iae(m) { throw new $IllegalArgumentException().$i1(m); }
function $arith(m) { throw new $ArithmeticException().$i1(m); }

/**
 * Turns an error the JavaScript engine raised into the Java exception it stands for: reading a property
 * of null is a NullPointerException, running out of stack is a StackOverflowError. Anything else is
 * handed back as it is, so a fault in this runtime is never passed off as the learner's exception.
 */
function $wrap(e) {
  if (e instanceof $Throwable) return e;
  const m = e && typeof e.message === 'string' ? e.message : '';
  let j = null;
  if (/call stack|too much recursion|stack overflow/i.test(m)) j = new $StackOverflowError().$i0();
  else if (e instanceof TypeError && /\bnull\b/.test(m)) j = new $NullPointerException().$i0();
  else if (e instanceof RangeError && /array|allocation|length/i.test(m)) j = new $OutOfMemoryError().$i1('Java heap space');
  if (j === null) return e;
  if (e.stack) j.stack = e.stack;
  return j;
}

// ---- primitives ----

function $idiv(a, b) { if (b === 0) $arith('/ by zero'); return (a / b) | 0; }
function $imod(a, b) { if (b === 0) $arith('/ by zero'); return (a % b) | 0; }
function $d2i(x) {
  if (x !== x) return 0;
  if (x >= 2147483647) return 2147483647;
  if (x <= -2147483648) return -2147483648;
  return x | 0;
}

// ---- long ----
//
// A long is held as a plain number while the value is at most 2^53 - 1 in size, where a number is exact,
// and as a BigInt beyond that. Every function here returns that form, so two equal longs are always equal
// with ===. Sums, counts and indexes stay on the fast path; hashes and products that pass 2^53 are still exact.

const $SAFE = 9007199254740991;
/** A BigInt holding any 64-bit value, as the form a long is kept in. */
function $lnorm(x) { return x >= -9007199254740991n && x <= 9007199254740991n ? Number(x) : x; }
/** The same, after wrapping to 64 bits as Java arithmetic does. */
function $lwrap(x) { return $lnorm(BigInt.asIntN(64, x)); }
function $ladd(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    const r = a + b;
    if (r <= $SAFE && r >= -$SAFE) return r;
  }
  return $lwrap(BigInt(a) + BigInt(b));
}
function $lsub(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    const r = a - b;
    if (r <= $SAFE && r >= -$SAFE) return r;
  }
  return $lwrap(BigInt(a) - BigInt(b));
}
function $lmul(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    // When the true product is within 2^53 the number product is exact; otherwise it lands outside and the slow path runs.
    const r = a * b;
    if (r <= $SAFE && r >= -$SAFE) return r + 0;
  }
  return $lwrap(BigInt(a) * BigInt(b));
}
function $ldiv(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    if (b === 0) $arith('/ by zero');
    // For whole numbers below 2^53 the rounded quotient never crosses a whole number, so truncating it is exact.
    return Math.trunc(a / b) + 0;
  }
  const d = BigInt(b);
  if (d === 0n) $arith('/ by zero');
  return $lwrap(BigInt(a) / d);
}
function $lmod(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    if (b === 0) $arith('/ by zero');
    return (a % b) + 0;
  }
  const d = BigInt(b);
  if (d === 0n) $arith('/ by zero');
  return $lnorm(BigInt(a) % d);
}
function $lneg(a) { return typeof a === 'number' ? 0 - a : $lwrap(-a); }
function $lnot(a) { return typeof a === 'number' ? -a - 1 : $lnorm(~a); }
/** True when both are whole numbers of at most 32 bits, where the bit operators of JavaScript agree with Java's. */
function $both32(a, b) { return (a | 0) === a && (b | 0) === b; }
function $land(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    if ($both32(a, b)) return a & b;
    if (a >= 0 && b >= 0) return ((Math.floor(a / 4294967296) & Math.floor(b / 4294967296)) >>> 0) * 4294967296 + (((a % 4294967296) & (b % 4294967296)) >>> 0);
  }
  return $lnorm(BigInt(a) & BigInt(b));
}
function $lor(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    if ($both32(a, b)) return a | b;
    if (a >= 0 && b >= 0) return ((Math.floor(a / 4294967296) | Math.floor(b / 4294967296)) >>> 0) * 4294967296 + (((a % 4294967296) | (b % 4294967296)) >>> 0);
  }
  return $lnorm(BigInt(a) | BigInt(b));
}
function $lxor(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    if ($both32(a, b)) return a ^ b;
    if (a >= 0 && b >= 0) return ((Math.floor(a / 4294967296) ^ Math.floor(b / 4294967296)) >>> 0) * 4294967296 + (((a % 4294967296) ^ (b % 4294967296)) >>> 0);
  }
  return $lnorm(BigInt(a) ^ BigInt(b));
}
const $POW2 = [];
for (let i = 0, p = 1; i < 64; i++, p *= 2) $POW2.push(p);
function $lshl(a, n) {
  n &= 63;
  if (typeof a === 'number') {
    const r = a * $POW2[n];
    if (r <= $SAFE && r >= -$SAFE) return r;
  }
  return $lwrap(BigInt(a) << BigInt(n));
}
function $lshr(a, n) {
  n &= 63;
  if (typeof a === 'number') return Math.floor(a / $POW2[n]);
  return $lnorm(a >> BigInt(n));
}
function $lushr(a, n) {
  n &= 63;
  if (typeof a === 'number' && a >= 0) return Math.floor(a / $POW2[n]);
  return $lwrap(BigInt.asUintN(64, BigInt(a)) >> BigInt(n));
}
function $l2i(x) { return typeof x === 'number' ? x | 0 : Number(BigInt.asIntN(32, x)); }
function $l2d(x) { return typeof x === 'number' ? x : Number(x); }
function $d2l(x) {
  if (x !== x) return 0;
  if (x >= 9223372036854775807) return 9223372036854775807n;
  if (x <= -9223372036854775808) return -9223372036854775808n;
  const t = Math.trunc(x) + 0;
  return t <= $SAFE && t >= -$SAFE ? t : BigInt(t);
}
/** Long.hashCode: the two 32-bit halves, combined. */
function $lhash(x) {
  if (typeof x === 'number') return (x | 0) ^ (Math.floor(x / 4294967296) | 0);
  return Number(BigInt.asIntN(32, x ^ (x >> 32n)));
}
/** Boxes a long. A Long is always a BigInt, which is what tells it from an Integer inside a collection. */
function $bl(x) { return typeof x === 'bigint' ? x : BigInt(x); }
/** Unboxes a Long. */
function $ul(x) { if (x === null || x === undefined) $npe(); return $lnorm(x); }
const $lcmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Unboxes an Integer, Long or Boolean: the value itself, or a NullPointerException for null. */
function $u(x) { if (x === null || x === undefined) $npe(); return x; }
function $nn(x) { if (x === null || x === undefined) $npe(); return x; }

class $Ch {
  constructor(v) { this.v = v; }
  toString() { return String.fromCharCode(this.v); }
  equals(o) { return o instanceof $Ch && o.v === this.v; }
  hashCode() { return this.v; }
  compareTo(o) { return this.v - o.v; }
}
$Ch.$jn = 'java.lang.Character';
const $chCache = [];
/** Boxes a char. One object per character, so two boxed chars with the same value are the same object. */
function $bc(c) {
  let x = $chCache[c];
  if (x === undefined) x = $chCache[c] = new $Ch(c);
  return x;
}

class $Dbl {
  constructor(v) { this.v = v; }
  toString() { return $dstr(this.v); }
  equals(o) { return o instanceof $Dbl && $Double.compare(this.v, o.v) === 0; }
  hashCode() { return $Double.hash(this.v); }
  compareTo(o) { return $Double.compare(this.v, o.v); }
}
$Dbl.$jn = 'java.lang.Double';
function $bd(d) { return new $Dbl(d); }

function $className(x) {
  if (x === null) return 'null';
  switch (typeof x) {
    case 'string': return 'java.lang.String';
    case 'number': return 'java.lang.Integer';
    case 'bigint': return 'java.lang.Long';
    case 'boolean': return 'java.lang.Boolean';
    default: break;
  }
  if (x instanceof Int32Array) return '[I';
  if (x instanceof Uint16Array) return '[C';
  if (x instanceof Float64Array) return '[D';
  if (x instanceof Int8Array) return '[B';
  if (x instanceof Int16Array) return '[S';
  if (Array.isArray(x)) return '[Ljava.lang.Object;';
  return x.constructor && x.constructor.$jn ? x.constructor.$jn : 'java.lang.Object';
}

function $isJavaArray(x) { return Array.isArray(x) || ArrayBuffer.isView(x); }

/** String.valueOf for any reference: "null", the text of a boxed value, or toString(). */
function $str(x) {
  if (x === null || x === undefined) return 'null';
  switch (typeof x) {
    case 'string': return x;
    case 'number':
    case 'bigint':
    case 'boolean': return String(x);
    default: break;
  }
  if ($isJavaArray(x)) return $className(x) + '@' + ($idHash(x) >>> 0).toString(16);
  return x.toString();
}

/** Objects.equals. */
function $eq(a, b) {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object') return false;
  return a.equals !== undefined ? a.equals(b) : false;
}

/** hashCode() of any reference, with Java's own formulas so that HashMap orders its keys as Java does. */
function $hash(x) {
  if (x === null) return 0;
  switch (typeof x) {
    case 'number': return x | 0;
    case 'string': return $S.hashCode(x);
    case 'bigint': return Number(BigInt.asIntN(32, x ^ (x >> 32n)));
    case 'boolean': return x ? 1231 : 1237;
    default: return x.hashCode !== undefined ? x.hashCode() : $idHash(x);
  }
}

/** Where the JVM says a class lives, which it adds to a ClassCastException's message. */
function $moduleOf(name) { return name.startsWith('java.') ? "module java.base of loader 'bootstrap'" : "unnamed module of loader 'app'"; }
function $cce(x, target) {
  const from = $className(x);
  const a = $moduleOf(from);
  const b = $moduleOf(target);
  const where = a === b ? from + ' and ' + target + ' are in ' + a : from + ' is in ' + a + '; ' + target + ' is in ' + b;
  throw new $ClassCastException().$i1('class ' + from + ' cannot be cast to class ' + target + ' (' + where + ')');
}

/** compareTo between two Comparable values. */
function $cmp(a, b) {
  if (a === null || b === null) $npe();
  switch (typeof a) {
    case 'number':
      if (typeof b !== 'number') $cce(b, 'java.lang.Integer');
      return a < b ? -1 : a > b ? 1 : 0;
    case 'string':
      if (typeof b !== 'string') $cce(b, 'java.lang.String');
      return $S.compareTo(a, b);
    case 'bigint':
      if (typeof b !== 'bigint') $cce(b, 'java.lang.Long');
      return a < b ? -1 : a > b ? 1 : 0;
    case 'boolean':
      return a === b ? 0 : a ? 1 : -1;
    default:
      if (typeof a.compareTo !== 'function') $cce(a, 'java.lang.Comparable');
      return a.compareTo(b);
  }
}

// The same three, called as methods on a receiver that may be null.
function $eqv(a, b) { if (a === null) $npe(); return $eq(a, b); }
function $hashv(a) { if (a === null) $npe(); return $hash(a); }
function $strv(a) { if (a === null) $npe(); return $str(a); }
function $cmpv(a, b) { if (a === null) $npe(); return $cmp(a, b); }
/** A CharSequence as a string. */
function $cs(x) { if (x === null) $npe(); return typeof x === 'string' ? x : x.toString(); }

const $cast = {
  String(x) { if (x === null || typeof x === 'string') return x; return $cce(x, 'java.lang.String'); },
  Integer(x) { if (x === null || typeof x === 'number') return x; return $cce(x, 'java.lang.Integer'); },
  Short(x) { if (x === null || typeof x === 'number') return x; return $cce(x, 'java.lang.Short'); },
  Byte(x) { if (x === null || typeof x === 'number') return x; return $cce(x, 'java.lang.Byte'); },
  Long(x) { if (x === null || typeof x === 'bigint') return x; return $cce(x, 'java.lang.Long'); },
  Boolean(x) { if (x === null || typeof x === 'boolean') return x; return $cce(x, 'java.lang.Boolean'); },
  Double(x) { if (x === null || x instanceof $Dbl) return x; return $cce(x, 'java.lang.Double'); },
  Character(x) { if (x === null || x instanceof $Ch) return x; return $cce(x, 'java.lang.Character'); },
  to(x, C) { if (x === null || x instanceof C) return x; return $cce(x, C.$jn); },
};

function $isNumber(x) { return typeof x === 'number' || typeof x === 'bigint' || x instanceof $Dbl; }
function $isCharSequence(x) { return typeof x === 'string' || x instanceof $StringBuilder; }
function $instOf(x, name) {
  return x !== null && typeof x === 'object' && x.constructor.$ifs !== undefined && x.constructor.$ifs.includes(name);
}
function $isComparable(x) {
  if (x === null) return false;
  const t = typeof x;
  return t === 'string' || t === 'number' || t === 'bigint' || t === 'boolean' || x instanceof $Ch || x instanceof $Dbl || $instOf(x, 'Comparable');
}

const $num = {
  i(x) { if (x === null) $npe(); return typeof x === 'number' ? x : typeof x === 'bigint' ? Number(BigInt.asIntN(32, x)) : $d2i(x.v); },
  l(x) { if (x === null) $npe(); return typeof x === 'number' ? x : typeof x === 'bigint' ? $lnorm(x) : $d2l(x.v); },
  d(x) { if (x === null) $npe(); return typeof x === 'number' ? x : typeof x === 'bigint' ? Number(x) : x.v; },
};

// ---- arrays ----

function $nase(n) { throw new $NegativeArraySizeException().$i1(String(n)); }
function $newI(n) { if (n < 0) $nase(n); return new Int32Array(n); }
function $newC(n) { if (n < 0) $nase(n); return new Uint16Array(n); }
function $newJ(n) { if (n < 0) $nase(n); return new Array(n).fill(0); }
function $newD(n) { if (n < 0) $nase(n); return new Float64Array(n); }
function $newB(n) { if (n < 0) $nase(n); return new Int8Array(n); }
function $newS(n) { if (n < 0) $nase(n); return new Int16Array(n); }
function $newZ(n) { if (n < 0) $nase(n); return new Array(n).fill(false); }
function $newL(n) { if (n < 0) $nase(n); return new Array(n).fill(null); }
const $NEW = { I: $newI, C: $newC, J: $newJ, D: $newD, B: $newB, S: $newS, Z: $newZ, L: $newL };
/** `new int[a][b]...`: nested arrays, with `leaf` naming the kind of the innermost ones. */
function $newMulti(dims, leaf) {
  for (const d of dims) if (d < 0) $nase(d);
  const make = (k) => {
    if (k === dims.length - 1) return $NEW[leaf](dims[k]);
    const a = new Array(dims[k]);
    for (let i = 0; i < a.length; i++) a[i] = make(k + 1);
    return a;
  };
  return make(0);
}
const $ARRAY_CLASS = { I: Int32Array, C: Uint16Array, D: Float64Array, B: Int8Array, S: Int16Array };
function $isArray(x, kind) {
  const C = $ARRAY_CLASS[kind];
  return C ? x instanceof C : Array.isArray(x);
}

/** A string from part of a char array, built in pieces so a long one does not overflow the call stack. */
function $decode(a, from, to) {
  let out = '';
  for (let i = from; i < to; i += 8192) out += String.fromCharCode.apply(null, a.subarray(i, Math.min(to, i + 8192)));
  return out;
}

// ---- double to text ----

/** The digits of a positive finite double and the power of ten of the first one, the shortest that reads back as it. */
function $digits(d) {
  let s = d.toExponential();
  let at = s.indexOf('e');
  let m = s.slice(0, at).replace('.', '');
  if (m.length === 1) {
    // Java chooses among two-digit forms when one digit would do, which matters for a few tiny values.
    const two = d.toPrecision(2);
    if (Number(two) === d) {
      s = Number(two).toExponential(1);
      at = s.indexOf('e');
      m = s.slice(0, at).replace('.', '');
      if (m[1] === '0') m = m[0];
    }
  }
  return { digits: m, exp: Number(s.slice(at + 1)) };
}

/** Double.toString. */
function $dstr(d) {
  if (d !== d) return 'NaN';
  if (d === Infinity) return 'Infinity';
  if (d === -Infinity) return '-Infinity';
  if (d === 0) return 1 / d < 0 ? '-0.0' : '0.0';
  const sign = d < 0 ? '-' : '';
  const a = Math.abs(d);
  const { digits, exp } = $digits(a);
  if (a >= 1e-3 && a < 1e7) {
    if (exp < 0) return sign + '0.' + '0'.repeat(-exp - 1) + digits;
    const whole = digits.length > exp + 1 ? digits.slice(0, exp + 1) : digits + '0'.repeat(exp + 1 - digits.length);
    const frac = digits.length > exp + 1 ? digits.slice(exp + 1) : '0';
    return sign + whole + '.' + frac;
  }
  return sign + digits[0] + '.' + (digits.length > 1 ? digits.slice(1) : '0') + 'E' + exp;
}

/** %.Nf: the shortest digits of the double, rounded half up at N places, as java.util.Formatter does. */
function $fixed(d, places) {
  if (d !== d) return 'NaN';
  if (d === Infinity) return 'Infinity';
  if (d === -Infinity) return '-Infinity';
  const negative = d < 0 || (d === 0 && 1 / d < 0);
  const a = Math.abs(d);
  let whole = '0';
  let frac = '';
  if (a !== 0) {
    const { digits, exp } = $digits(a);
    if (exp < 0) frac = '0'.repeat(-exp - 1) + digits;
    else if (digits.length > exp + 1) { whole = digits.slice(0, exp + 1); frac = digits.slice(exp + 1); }
    else whole = digits + '0'.repeat(exp + 1 - digits.length);
  }
  if (frac.length > places) {
    const up = frac.charCodeAt(places) >= 53;
    const kept = (whole + frac.slice(0, places)).split('');
    if (up) {
      let i = kept.length - 1;
      while (i >= 0 && kept[i] === '9') kept[i--] = '0';
      if (i >= 0) kept[i] = String.fromCharCode(kept[i].charCodeAt(0) + 1);
      else kept.unshift('1');
    }
    const cut = kept.length - places;
    whole = kept.slice(0, cut).join('');
    frac = kept.slice(cut).join('');
  } else {
    frac += '0'.repeat(places - frac.length);
  }
  return (negative ? '-' : '') + whole + (places > 0 ? '.' + frac : '');
}

// ---- Math and the wrapper classes' static methods ----

// The two halves of a double's bits, as the JDK's own maths code reads and writes them.
const $bits = new DataView(new ArrayBuffer(8));
function $hi(x) { $bits.setFloat64(0, x); return $bits.getInt32(0); }
function $setHi(x, hi) { $bits.setFloat64(0, x); $bits.setInt32(0, hi); return $bits.getFloat64(0); }
function $setLo(x, lo) { $bits.setFloat64(0, x); $bits.setInt32(4, lo); return $bits.getFloat64(0); }
/** Two to the power e, for a whole e from -1022 to 1023. */
function $pow2(e) { return $setHi(0, (1023 + e) << 20); }

const $Math = {
  // The JDK computes cbrt and hypot in plain Java, step by step (its FdLibm class). The engine's own
  // versions round differently, so these follow the JDK's steps and give the same bits.
  cbrt(x) {
    if (x === 0 || !Number.isFinite(x)) return x;
    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    let t;
    if (x < 2.2250738585072014e-308) {
      t = $pow2(54) * x;
      t = $setHi(t, (($hi(t) / 3) | 0) + 696219795);
    } else {
      t = $setHi(0, (($hi(x) / 3) | 0) + 715094163);
    }
    // To 23 bits.
    let r = t * t / x;
    let s = 5.42857142857142815906e-01 + r * t;
    t *= 3.57142857142857150787e-01 + 1.60714285714285720630e+00 / (s + 1.41428571428571436819e+00 + -7.05306122448979611050e-01 / s);
    // Chopped to 20 bits and nudged above the root.
    t = $setLo(t, 0);
    t = $setHi(t, $hi(t) + 1);
    // One Newton step to 53 bits.
    s = t * t;
    r = x / s;
    const w = t + t;
    r = (r - t) / (w + r);
    return sign * (t + t * r);
  },
  hypot(x, y) {
    let a = Math.abs(x);
    let b = Math.abs(y);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return a === Infinity || b === Infinity ? Infinity : a + b;
    if (b > a) { const swap = a; a = b; b = swap; }
    let ha = $hi(a);
    let hb = $hi(b);
    if (ha - hb > 0x3c00000) return a + b;
    let k = 0;
    if (ha > 0x5f300000) {
      // a is above 2 to the 500: scale both down by 2 to the 600.
      ha -= 0x25800000;
      hb -= 0x25800000;
      a *= $pow2(-600);
      b *= $pow2(-600);
      k += 600;
    }
    let t1;
    let t2;
    if (hb < 0x20b00000) {
      // b is below 2 to the -500.
      if (b < 2.2250738585072014e-308) {
        if (b === 0) return a;
        t1 = $pow2(1022);
        b *= t1;
        a *= t1;
        k -= 1022;
      } else {
        ha += 0x25800000;
        hb += 0x25800000;
        a *= $pow2(600);
        b *= $pow2(600);
        k -= 600;
      }
    }
    let w = a - b;
    if (w > b) {
      t1 = $setHi(0, ha);
      t2 = a - t1;
      w = Math.sqrt(t1 * t1 - (b * (-b) - t2 * (a + t1)));
    } else {
      a = a + a;
      const y1 = $setHi(0, hb);
      const y2 = b - y1;
      t1 = $setHi(0, ha + 0x00100000);
      t2 = a - t1;
      w = Math.sqrt(t1 * y1 - (w * (-w) - (t1 * y2 + t2 * b)));
    }
    return k !== 0 ? $pow2(k) * w : w;
  },
  lmax(a, b) { return a >= b ? a : b; },
  lmin(a, b) { return a <= b ? a : b; },
  iabs(x) { return x < 0 ? -x | 0 : x; },
  labs(x) { return x < 0 ? $lneg(x) : x; },
  pow(a, b) {
    // The engine's pow can be one step off for a negative whole exponent (10 to the -4).
    // One divided by the positive power is exact wherever that power is, as Java's result is.
    if (b < 0 && Number.isInteger(b)) {
      const p = Math.pow(a, -b);
      if (p !== 0 && Number.isFinite(p)) return 1 / p;
    }
    return Math.pow(a, b);
  },
  rint(x) {
    const r = Math.round(x);
    return Math.abs(x - Math.trunc(x)) === 0.5 && r % 2 !== 0 ? r - 1 : r;
  },
  round(x) { return $d2l(Math.round(x)); },
  signum(x) { return Math.sign(x); },
  floorDiv(a, b) {
    if (b === 0) $arith('/ by zero');
    const q = (a / b) | 0;
    return a % b !== 0 && (a ^ b) < 0 ? (q - 1) | 0 : q;
  },
  floorMod(a, b) {
    if (b === 0) $arith('/ by zero');
    const m = a % b;
    return m !== 0 && (m ^ b) < 0 ? m + b : m;
  },
  lfloorDiv(a, b) {
    const x = BigInt(a);
    const y = BigInt(b);
    if (y === 0n) $arith('/ by zero');
    const q = x / y;
    return $lwrap(x % y !== 0n && (x < 0n) !== (y < 0n) ? q - 1n : q);
  },
  lfloorMod(a, b) {
    const x = BigInt(a);
    const y = BigInt(b);
    if (y === 0n) $arith('/ by zero');
    const m = x % y;
    return $lnorm(m !== 0n && (m < 0n) !== (y < 0n) ? m + y : m);
  },
  addExact(a, b) { const r = a + b; if (r !== (r | 0)) $arith('integer overflow'); return r; },
  subtractExact(a, b) { const r = a - b; if (r !== (r | 0)) $arith('integer overflow'); return r; },
  multiplyExact(a, b) { const r = BigInt(a) * BigInt(b); if (r !== BigInt.asIntN(32, r)) $arith('integer overflow'); return Number(r); },
  laddExact(a, b) { const r = BigInt(a) + BigInt(b); if (r !== BigInt.asIntN(64, r)) $arith('long overflow'); return $lnorm(r); },
  lsubtractExact(a, b) { const r = BigInt(a) - BigInt(b); if (r !== BigInt.asIntN(64, r)) $arith('long overflow'); return $lnorm(r); },
  lmultiplyExact(a, b) { const r = BigInt(a) * BigInt(b); if (r !== BigInt.asIntN(64, r)) $arith('long overflow'); return $lnorm(r); },
  toIntExact(x) { if (typeof x !== 'number' || (x | 0) !== x) $arith('integer overflow'); return x; },
  absExact(x) { if (x === -2147483648) $arith('Overflow to represent absolute value of Integer.MIN_VALUE'); return x < 0 ? -x : x; },
  labsExact(x) { if (BigInt(x) === -9223372036854775808n) $arith('Overflow to represent absolute value of Long.MIN_VALUE'); return x < 0 ? $lneg(x) : x; },
  ceilDiv(a, b) {
    if (b === 0) $arith('/ by zero');
    const q = (a / b) | 0;
    return a % b !== 0 && (a ^ b) >= 0 ? (q + 1) | 0 : q;
  },
  lceilDiv(a, b) {
    const x = BigInt(a);
    const y = BigInt(b);
    if (y === 0n) $arith('/ by zero');
    const q = x / y;
    return $lwrap(x % y !== 0n && (x < 0n) === (y < 0n) ? q + 1n : q);
  },
  ceilMod(a, b) {
    if (b === 0) $arith('/ by zero');
    const m = a % b;
    return m !== 0 && (m ^ b) >= 0 ? m - b : m;
  },
  clampI(v, lo, hi) {
    if (lo > hi) $iae(lo + ' > ' + hi);
    return v < lo ? lo : v > hi ? hi : Number(v);
  },
  clampL(v, lo, hi) {
    if (lo > hi) $iae($str(lo) + ' > ' + $str(hi));
    return v < lo ? lo : v > hi ? hi : v;
  },
  clampD(v, lo, hi) {
    if (!(lo < hi)) {
      if (lo !== lo) $iae('min is NaN');
      if (hi !== hi) $iae('max is NaN');
      // Java orders -0.0 below 0.0 here, so a minimum of 0.0 with a maximum of -0.0 is refused too.
      if (lo > hi || (lo === 0 && hi === 0 && 1 / lo > 1 / hi)) $iae($dstr(lo) + ' > ' + $dstr(hi));
    }
    return Math.min(hi, Math.max(v, lo));
  },
};

function $nfe(s, radix) {
  const where = radix === 10 || radix === undefined ? '' : ' under radix ' + radix;
  throw new $NumberFormatException().$i1(s === null ? 'Cannot parse null string' : 'For input string: "' + s + '"' + where);
}

function $digitOf(c, radix) {
  let v = -1;
  if (c >= 48 && c <= 57) v = c - 48;
  else if (c >= 97 && c <= 122) v = c - 87;
  else if (c >= 65 && c <= 90) v = c - 55;
  return v >= 0 && v < radix ? v : -1;
}

const $Integer = {
  parseInt(s, radix) {
    if (s === null) $nfe(null);
    const n = s.length;
    let i = 0;
    let negative = false;
    if (n > 0 && (s[0] === '-' || s[0] === '+')) { negative = s[0] === '-'; i = 1; }
    if (i >= n) $nfe(s, radix);
    let value = 0;
    const limit = negative ? 2147483648 : 2147483647;
    for (; i < n; i++) {
      const d = $digitOf(s.charCodeAt(i), radix);
      if (d < 0) $nfe(s, radix);
      value = value * radix + d;
      if (value > limit) $nfe(s, radix);
    }
    return negative ? -value | 0 : value;
  },
  parseDecoded(d) { return $Integer.parseInt(d.text, d.radix); },
  toStringRadix(i, radix) { return i.toString(radix < 2 || radix > 36 ? 10 : radix); },
  bitCount(x) {
    x = x - ((x >>> 1) & 0x55555555);
    x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
    return (Math.imul((x + (x >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24);
  },
  compare(a, b) { return a < b ? -1 : a > b ? 1 : 0; },
  signum(x) { return x > 0 ? 1 : x < 0 ? -1 : 0; },
  reverse(x) {
    let r = 0;
    for (let i = 0; i < 32; i++) { r = (r << 1) | (x & 1); x >>>= 1; }
    return r | 0;
  },
  reverseBytes(x) { return ((x << 24) | ((x & 0xff00) << 8) | ((x >>> 8) & 0xff00) | (x >>> 24)) | 0; },
  highestOneBit(x) { return x === 0 ? 0 : (1 << (31 - Math.clz32(x))) | 0; },
  lowestOneBit(x) { return x & -x; },
  ntz(x) { return x === 0 ? 32 : 31 - Math.clz32(x & -x); },
  rotateLeft(x, n) { return ((x << n) | (x >>> -n)) | 0; },
  /** Integer.decode: decimal, 0x or # for hex, a leading 0 for octal, with an optional sign in front. */
  decode(s) {
    if (s === null) $npe();
    if (s.length === 0) throw new $NumberFormatException().$i1('Zero length string');
    let i = 0;
    let sign = '';
    if (s[0] === '-' || s[0] === '+') { sign = s[0] === '-' ? '-' : ''; i = 1; }
    let radix = 10;
    if (s.startsWith('0x', i) || s.startsWith('0X', i)) { radix = 16; i += 2; }
    else if (s.startsWith('#', i)) { radix = 16; i += 1; }
    else if (s.startsWith('0', i) && s.length > i + 1) { radix = 8; i += 1; }
    const rest = s.slice(i);
    if (rest[0] === '-' || rest[0] === '+') throw new $NumberFormatException().$i1('Sign character in wrong position');
    return { text: sign + rest, radix };
  },
  divideUnsigned(a, b) { if (b === 0) $arith('/ by zero'); return Math.floor((a >>> 0) / (b >>> 0)) | 0; },
  remainderUnsigned(a, b) { if (b === 0) $arith('/ by zero'); return ((a >>> 0) % (b >>> 0)) | 0; },
  compareUnsigned(a, b) { const x = a >>> 0; const y = b >>> 0; return x < y ? -1 : x > y ? 1 : 0; },
};

const $Long = {
  parseLong(s, radix) {
    if (s === null) $nfe(null);
    const n = s.length;
    let i = 0;
    let negative = false;
    if (n > 0 && (s[0] === '-' || s[0] === '+')) { negative = s[0] === '-'; i = 1; }
    if (i >= n) $nfe(s, radix);
    let value = 0n;
    const r = BigInt(radix);
    const limit = negative ? 9223372036854775808n : 9223372036854775807n;
    for (; i < n; i++) {
      const d = $digitOf(s.charCodeAt(i), radix);
      if (d < 0) $nfe(s, radix);
      value = value * r + BigInt(d);
      if (value > limit) $nfe(s, radix);
    }
    return $lwrap(negative ? -value : value);
  },
  parseDecoded(d) { return $Long.parseLong(d.text, d.radix); },
  toStringRadix(x, radix) { return x.toString(radix < 2 || radix > 36 ? 10 : radix); },
  /** The 64 bits of a long as an unsigned BigInt. */
  unsigned(x) { return BigInt.asUintN(64, BigInt(x)); },
  bitCount(x) {
    let u = $Long.unsigned(x);
    let c = 0;
    while (u !== 0n) { c += $Integer.bitCount(Number(u & 0xffffffffn) | 0); u >>= 32n; }
    return c;
  },
  compare(a, b) { return a < b ? -1 : a > b ? 1 : 0; },
  nlz(x) {
    const u = $Long.unsigned(x);
    const hi = Number(u >> 32n);
    return hi !== 0 ? Math.clz32(hi) : 32 + Math.clz32(Number(u & 0xffffffffn));
  },
  ntz(x) {
    const u = $Long.unsigned(x);
    if (u === 0n) return 64;
    const lo = Number(u & 0xffffffffn) | 0;
    return lo !== 0 ? $Integer.ntz(lo) : 32 + $Integer.ntz(Number(u >> 32n) | 0);
  },
  highestOneBit(x) { return $Long.unsigned(x) === 0n ? 0 : $lwrap(1n << BigInt(63 - $Long.nlz(x))); },
  lowestOneBit(x) { const b = BigInt(x); return $lwrap(b & -b); },
  reverse(x) {
    let u = $Long.unsigned(x);
    let r = 0n;
    for (let i = 0; i < 64; i++) { r = (r << 1n) | (u & 1n); u >>= 1n; }
    return $lwrap(r);
  },
  rotateLeft(x, n) {
    const s = BigInt(n & 63);
    const u = $Long.unsigned(x);
    return $lwrap((u << s) | (u >> (64n - s)));
  },
  divideUnsigned(a, b) { const y = $Long.unsigned(b); if (y === 0n) $arith('/ by zero'); return $lwrap($Long.unsigned(a) / y); },
  remainderUnsigned(a, b) { const y = $Long.unsigned(b); if (y === 0n) $arith('/ by zero'); return $lwrap($Long.unsigned(a) % y); },
  compareUnsigned(a, b) { const x = $Long.unsigned(a); const y = $Long.unsigned(b); return x < y ? -1 : x > y ? 1 : 0; },
};

const $f64 = new Float64Array(1);
const $i32 = new Int32Array($f64.buffer);
const $Double = {
  parse(s) {
    if (s === null) $npe();
    const t = s.trim();
    if (t === '') throw new $NumberFormatException().$i1(s === '' ? 'empty String' : 'For input string: "' + s + '"');
    if (!/^[+-]?(NaN|Infinity|(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?[fFdD]?)$/.test(t)) throw new $NumberFormatException().$i1('For input string: "' + s + '"');
    return Number(t.replace(/[fFdD]$/, ''));
  },
  compare(a, b) {
    if (a < b) return -1;
    if (a > b) return 1;
    if (a === b) {
      if (a !== 0) return 0;
      const an = 1 / a < 0;
      const bn = 1 / b < 0;
      return an === bn ? 0 : an ? -1 : 1;
    }
    const aNaN = a !== a;
    const bNaN = b !== b;
    return aNaN ? (bNaN ? 0 : 1) : -1;
  },
  isNaN(x) { return x !== x; },
  isInfinite(x) { return x === Infinity || x === -Infinity; },
  hash(d) {
    $f64[0] = d !== d ? NaN : d;
    return $i32[0] ^ $i32[1];
  },
};

const $Boolean = {
  parse(s) { return s !== null && s.toLowerCase() === 'true'; },
  compare(a, b) { return a === b ? 0 : a ? 1 : -1; },
};

const $Character = {
  isDigit(c) { return (c >= 48 && c <= 57) || (c > 127 && /\p{Nd}/u.test(String.fromCharCode(c))); },
  isLetter(c) { return (c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c > 127 && /\p{L}/u.test(String.fromCharCode(c))); },
  isLetterOrDigit(c) { return $Character.isLetter(c) || $Character.isDigit(c); },
  isUpperCase(c) { return (c >= 65 && c <= 90) || (c > 127 && /\p{Lu}/u.test(String.fromCharCode(c))); },
  isLowerCase(c) { return (c >= 97 && c <= 122) || (c > 127 && /\p{Ll}/u.test(String.fromCharCode(c))); },
  isWhitespace(c) {
    if (c === 32 || (c >= 9 && c <= 13) || (c >= 28 && c <= 31)) return true;
    if (c < 128) return false;
    // The Unicode space separators, without the three non-breaking ones.
    return c === 0x1680 || (c >= 0x2000 && c <= 0x2006) || (c >= 0x2008 && c <= 0x200a) || c === 0x2028 || c === 0x2029 || c === 0x205f || c === 0x3000;
  },
  isSpaceChar(c) {
    return c === 32 || c === 0xa0 || c === 0x1680 || (c >= 0x2000 && c <= 0x200a) || c === 0x2028 || c === 0x2029 || c === 0x202f || c === 0x205f || c === 0x3000;
  },
  toUpperCase(c) {
    if (c >= 97 && c <= 122) return c - 32;
    if (c < 128) return c;
    const s = String.fromCharCode(c).toUpperCase();
    return s.length === 1 ? s.charCodeAt(0) : c;
  },
  toLowerCase(c) {
    if (c >= 65 && c <= 90) return c + 32;
    if (c < 128) return c;
    const s = String.fromCharCode(c).toLowerCase();
    return s.length === 1 ? s.charCodeAt(0) : c;
  },
  getNumericValue(c) { return $digitOf(c, 36); },
  digit(c, radix) { return radix < 2 || radix > 36 ? -1 : $digitOf(c, radix); },
  forDigit(d, radix) {
    if (radix < 2 || radix > 36 || d < 0 || d >= radix) return 0;
    return d < 10 ? 48 + d : 87 + d;
  },
};

// ---- String ----

function $javaRegex(src, flags) {
  // The POSIX classes Java spells with \p{...} have no direct spelling in JavaScript.
  const posix = {
    Alpha: 'a-zA-Z', Digit: '0-9', Alnum: 'a-zA-Z0-9', Upper: 'A-Z', Lower: 'a-z', Punct: '!-\\/:-@\\[-`{-~', Space: '\\s', XDigit: '0-9a-fA-F',
  };
  const text = src.replace(/\\p\{(\w+)\}/g, (all, name) => (posix[name] ? '[' + posix[name] + ']' : all));
  try {
    return new RegExp(text, flags + 'u');
  } catch (unused) {
    try {
      return new RegExp(text, flags);
    } catch (e) {
      throw new $IllegalArgumentException().$i1('This regular expression is not supported here: ' + src);
    }
  }
}

/** A Java replacement string ("$1" is a group, "\\$" a dollar sign) as JavaScript's replace wants it. */
function $javaReplacement(r) {
  let out = '';
  for (let i = 0; i < r.length; i++) {
    const c = r[i];
    if (c === '\\' && i + 1 < r.length) {
      const d = r[++i];
      out += d === '$' ? '$$' : d;
    } else {
      out += c;
    }
  }
  return out;
}

const $S = {
  self(s) { if (s === null) $npe(); return s; },
  charAt(s, i) {
    if (i >>> 0 >= s.length) $sioobe('Index ' + i + ' out of bounds for length ' + s.length);
    return s.charCodeAt(i);
  },
  equals(a, b) { if (a === null) $npe(); return a === b; },
  equalsIC(a, b) { if (a === null) $npe(); return b !== null && a.length === b.length && a.toUpperCase().toLowerCase() === b.toUpperCase().toLowerCase(); },
  compareTo(a, b) {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const d = a.charCodeAt(i) - b.charCodeAt(i);
      if (d !== 0) return d;
    }
    return a.length - b.length;
  },
  compareToIC(a, b) {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) {
      let x = a.charCodeAt(i);
      let y = b.charCodeAt(i);
      if (x === y) continue;
      x = $Character.toLowerCase($Character.toUpperCase(x));
      y = $Character.toLowerCase($Character.toUpperCase(y));
      if (x !== y) return x - y;
    }
    return a.length - b.length;
  },
  hashCode(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
    return h;
  },
  isBlank(s) {
    for (let i = 0; i < s.length; i++) if (!$Character.isWhitespace(s.charCodeAt(i))) return false;
    return true;
  },
  substring(s, b) {
    if (b < 0 || b > s.length) $sioobe('Range [' + b + ', ' + s.length + ') out of bounds for length ' + s.length);
    return s.substring(b);
  },
  substring2(s, b, e) {
    if (b < 0 || b > e || e > s.length) $sioobe('Range [' + b + ', ' + e + ') out of bounds for length ' + s.length);
    return s.substring(b, e);
  },
  indexOfC(s, ch, from) { return s.indexOf(String.fromCharCode(ch), from); },
  indexOfS(s, t, from) { if (t === null) $npe(); return s.indexOf(t, from); },
  lastIndexOfC(s, ch, from) { return from < 0 ? -1 : s.lastIndexOf(String.fromCharCode(ch), from); },
  lastIndexOfS(s, t, from) { if (t === null) $npe(); return from < 0 ? -1 : s.lastIndexOf(t, from); },
  toCharArray(s) {
    const a = new Uint16Array(s.length);
    for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  },
  fromChars(a) { return $decode(a, 0, a.length); },
  fromChars2(a, off, count) {
    if (off < 0 || count < 0 || off > a.length - count) $sioobe('offset ' + off + ', count ' + count + ', length ' + a.length);
    return $decode(a, off, off + count);
  },
  split(s, regex, limit) {
    if (regex === null) $npe();
    if (s.length === 0) return [s];
    const out = [];
    const limited = limit > 0;
    let index = 0;
    // One ordinary character is matched as text, as Java does; anything else is a regular expression.
    let literal = null;
    if (regex.length === 1 && '.$|()[{^?*+\\'.indexOf(regex) < 0) literal = regex;
    else if (regex.length === 2 && regex[0] === '\\' && !/[0-9a-zA-Z]/.test(regex[1])) literal = regex[1];
    if (literal !== null) {
      let next;
      while ((next = s.indexOf(literal, index)) !== -1) {
        if (!limited || out.length < limit - 1) {
          out.push(s.substring(index, next));
          index = next + 1;
        } else {
          out.push(s.substring(index));
          index = s.length;
          break;
        }
      }
      if (index === 0) return [s];
      if (!limited || out.length < limit) out.push(s.substring(index));
    } else {
      const re = $javaRegex(regex, 'g');
      let m;
      while ((m = re.exec(s)) !== null) {
        const start = m.index;
        const end = start + m[0].length;
        if (m[0].length === 0) re.lastIndex = end + 1;
        if (!limited || out.length < limit - 1) {
          // A zero-width match at the very start does not produce an empty first piece.
          if (index === 0 && start === 0 && end === 0) continue;
          out.push(s.substring(index, start));
          index = end;
        } else if (out.length === limit - 1) {
          out.push(s.substring(index));
          index = end;
          break;
        }
        if (start >= s.length) break;
      }
      if (index === 0) return [s];
      if (!limited || out.length < limit) out.push(s.substring(index));
    }
    if (limit === 0) while (out.length > 0 && out[out.length - 1] === '') out.pop();
    return out;
  },
  trim(s) {
    let a = 0;
    let b = s.length;
    while (a < b && s.charCodeAt(a) <= 32) a++;
    while (b > a && s.charCodeAt(b - 1) <= 32) b--;
    return s.substring(a, b);
  },
  /** side: 1 leading, 2 trailing, 3 both. */
  strip(s, side) {
    let a = 0;
    let b = s.length;
    if (side & 1) while (a < b && $Character.isWhitespace(s.charCodeAt(a))) a++;
    if (side & 2) while (b > a && $Character.isWhitespace(s.charCodeAt(b - 1))) b--;
    return s.substring(a, b);
  },
  lower(s) { return s.toLowerCase(); },
  upper(s) { return s.toUpperCase(); },
  startsWith(s, p, off) {
    if (p === null) $npe();
    if (off < 0 || off > s.length - p.length) return false;
    return s.startsWith(p, off);
  },
  endsWith(s, p) { if (p === null) $npe(); return s.endsWith(p); },
  contains(s, t) { return s.indexOf(t) >= 0; },
  replaceC(s, a, b) { return a === b ? $S.self(s) : s.split(String.fromCharCode(a)).join(String.fromCharCode(b)); },
  replaceS(s, a, b) {
    if (a === '') {
      // Java puts the replacement before every character and at the end.
      let out = b;
      for (let i = 0; i < s.length; i++) out += s[i] + b;
      return out;
    }
    return s.split(a).join(b);
  },
  replaceAll(s, regex, repl) { return s.replace($javaRegex(regex, 'g'), $javaReplacement(repl)); },
  replaceFirst(s, regex, repl) { return s.replace($javaRegex(regex, ''), $javaReplacement(repl)); },
  matches(s, regex) { return $javaRegex('^(?:' + regex + ')$', '').test(s); },
  concat(a, b) { if (b === null) $npe(); return a + b; },
  repeat(s, n) { if (n < 0) $iae('count is negative: ' + n); return s.repeat(n); },
  join(sep, parts) {
    let out = '';
    for (let i = 0; i < parts.length; i++) out += (i > 0 ? sep : '') + $str(parts[i]);
    return out;
  },
  joinIt(sep, items) {
    let out = '';
    let first = true;
    for (const it = items.iterator(); it.hasNext();) {
      out += (first ? '' : sep) + $str(it.next());
      first = false;
    }
    return out;
  },
  chars(s) {
    const a = new Array(s.length);
    for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return new $IntStream(a);
  },
  /** String.format for the conversions d s c b x o f e n and %, with width, precision and the - 0 + , flags. */
  format(fmt, args) {
    if (fmt === null) $npe();
    let next = 0;
    return fmt.replace(/%(\d+\$)?([-#+ 0,(]*)(\d+)?(\.\d+)?([a-zA-Z%])/g, (all, pos, flags, width, prec, conv) => {
      if (conv === 'n') return '\n';
      const pad = (body, numeric) => {
        if (width === undefined || body.length >= Number(width)) return body;
        const gap = Number(width) - body.length;
        if (flags.includes('-')) return body + ' '.repeat(gap);
        if (numeric && flags.includes('0')) {
          const signed = body[0] === '-' || body[0] === '+';
          return (signed ? body[0] : '') + '0'.repeat(gap) + (signed ? body.slice(1) : body);
        }
        return ' '.repeat(gap) + body;
      };
      if (conv === '%') return pad('%', false);
      const index = pos ? parseInt(pos, 10) - 1 : next++;
      if (index >= args.length) throw new $IllegalArgumentException().$i1("Format specifier '" + all + "'");
      const arg = args[index];
      const badType = () => { throw new $IllegalArgumentException().$i1(conv + ' != ' + $className(arg)); };
      const plus = (text, negative) => (negative ? '-' + text : flags.includes('+') ? '+' + text : flags.includes(' ') ? ' ' + text : text);
      const group = (digits) => (flags.includes(',') ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : digits);
      switch (conv) {
        case 'd': {
          if (arg === null) return pad('null', false);
          if (typeof arg !== 'number' && typeof arg !== 'bigint') badType();
          const negative = arg < 0;
          return pad(plus(group(String(negative ? -arg : arg)), negative), true);
        }
        case 'x':
        case 'X':
        case 'o': {
          if (arg === null) return pad('null', false);
          if (typeof arg !== 'number' && typeof arg !== 'bigint') badType();
          const radix = conv === 'o' ? 8 : 16;
          const text = typeof arg === 'number' ? (arg >>> 0).toString(radix) : BigInt.asUintN(64, arg).toString(radix);
          return pad(conv === 'X' ? text.toUpperCase() : text, true);
        }
        case 's':
        case 'S': {
          let text = $str(arg);
          if (prec !== undefined) text = text.substring(0, Number(prec.slice(1)));
          return pad(conv === 'S' ? text.toUpperCase() : text, false);
        }
        case 'c':
        case 'C': {
          if (arg === null) return pad('null', false);
          let text;
          if (arg instanceof $Ch) text = arg.toString();
          else if (typeof arg === 'number') text = String.fromCharCode(arg);
          else badType();
          return pad(conv === 'C' ? text.toUpperCase() : text, false);
        }
        case 'b':
        case 'B': {
          const text = arg === null ? 'false' : typeof arg === 'boolean' ? String(arg) : 'true';
          return pad(conv === 'B' ? text.toUpperCase() : text, false);
        }
        case 'f': {
          if (arg === null) return pad('null', false);
          if (!(arg instanceof $Dbl)) badType();
          const v = arg.v;
          const text = $fixed(Math.abs(v), prec === undefined ? 6 : Number(prec.slice(1)));
          const negative = v < 0 || (v === 0 && 1 / v < 0);
          const dot = text.indexOf('.');
          const whole = dot < 0 ? text : text.slice(0, dot);
          return pad(plus(group(whole) + (dot < 0 ? '' : text.slice(dot)), negative), true);
        }
        case 'e':
        case 'E': {
          if (arg === null) return pad('null', false);
          if (!(arg instanceof $Dbl)) badType();
          let text = Math.abs(arg.v).toExponential(prec === undefined ? 6 : Number(prec.slice(1)));
          text = text.replace(/e([+-])(\d)$/, 'e$10$2');
          return pad(plus(conv === 'E' ? text.toUpperCase() : text, arg.v < 0), true);
        }
        default:
          throw new $IllegalArgumentException().$i1("Conversion = '" + conv + "'");
      }
    });
  },
  CIO: { compare(a, b) { return $S.compareToIC(a, b); } },
};

// ---- StringBuilder ----

class $StringBuilder extends $Object {
  constructor() { super(); this.a = new Uint16Array(16); this.n = 0; }
  static cap(c) {
    if (c < 0) $nase(c);
    const s = new $StringBuilder();
    if (c > 16) s.a = new Uint16Array(c);
    return s;
  }
  static of(str) { return new $StringBuilder().appendS(str); }
  grow(min) {
    if (min > this.a.length) {
      const b = new Uint16Array(Math.max(min, this.a.length * 2 + 2));
      b.set(this.a.subarray(0, this.n));
      this.a = b;
    }
  }
  appendC(c) {
    if (this.n === this.a.length) this.grow(this.n + 1);
    this.a[this.n++] = c;
    return this;
  }
  appendS(s) {
    s = '' + s;
    const len = s.length;
    this.grow(this.n + len);
    const a = this.a;
    let n = this.n;
    for (let i = 0; i < len; i++) a[n++] = s.charCodeAt(i);
    this.n = n;
    return this;
  }
  appendCA(arr) {
    this.grow(this.n + arr.length);
    this.a.set(arr, this.n);
    this.n += arr.length;
    return this;
  }
  appendCA2(arr, off, len) {
    if (off < 0 || len < 0 || off > arr.length - len) throw new $IndexOutOfBoundsException().$i1('Range [' + off + ', ' + off + ' + ' + len + ') out of bounds for length ' + arr.length);
    return this.appendCA(arr.subarray(off, off + len));
  }
  appendSub(cs, start, end) {
    const s = cs === null ? 'null' : $cs(cs);
    if (start < 0 || start > end || end > s.length) throw new $IndexOutOfBoundsException().$i1('Range [' + start + ', ' + end + ') out of bounds for length ' + s.length);
    return this.appendS(s.substring(start, end));
  }
  insertAt(i, len) {
    if (i < 0 || i > this.n) $sioobe('offset ' + i + ', length ' + this.n);
    this.grow(this.n + len);
    this.a.copyWithin(i + len, i, this.n);
    this.n += len;
  }
  insertC(i, c) { this.insertAt(i, 1); this.a[i] = c; return this; }
  insertS(i, s) {
    s = '' + s;
    this.insertAt(i, s.length);
    for (let k = 0; k < s.length; k++) this.a[i + k] = s.charCodeAt(k);
    return this;
  }
  insertCA(i, arr) { this.insertAt(i, arr.length); this.a.set(arr, i); return this; }
  delete(start, end) {
    if (end > this.n) end = this.n;
    if (start < 0 || start > end) $sioobe('start ' + start + ', end ' + end + ', length ' + this.n);
    this.a.copyWithin(start, end, this.n);
    this.n -= end - start;
    return this;
  }
  deleteCharAt(i) {
    if (i < 0 || i >= this.n) $sioobe('index ' + i + ',length ' + this.n);
    this.a.copyWithin(i, i + 1, this.n);
    this.n--;
    return this;
  }
  reverse() {
    const a = this.a;
    for (let i = 0, j = this.n - 1; i < j; i++, j--) {
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    // A surrogate pair keeps its order, so a character outside the basic plane is still one character.
    for (let i = 0; i < this.n - 1; i++) {
      if (a[i] >= 0xdc00 && a[i] <= 0xdfff && a[i + 1] >= 0xd800 && a[i + 1] <= 0xdbff) {
        const t = a[i];
        a[i] = a[i + 1];
        a[i + 1] = t;
        i++;
      }
    }
    return this;
  }
  replace(start, end, str) {
    if (end > this.n) end = this.n;
    if (start < 0 || start > this.n || start > end) $sioobe('start ' + start + ', end ' + end + ', length ' + this.n);
    const tail = this.a.slice(end, this.n);
    this.n = start;
    this.appendS(str);
    return this.appendCA(tail);
  }
  setCharAt(i, c) {
    if (i < 0 || i >= this.n) $sioobe('index ' + i + ',length ' + this.n);
    this.a[i] = c;
  }
  setLength(len) {
    if (len < 0) $sioobe('String index out of range: ' + len);
    this.grow(len);
    if (len > this.n) this.a.fill(0, this.n, len);
    this.n = len;
  }
  charAt(i) {
    if (i >>> 0 >= this.n) $sioobe('index ' + i + ',length ' + this.n);
    return this.a[i];
  }
  length() { return this.n; }
  isEmpty() { return this.n === 0; }
  toString() { return $decode(this.a, 0, this.n); }
  indexOf1(s) { return this.toString().indexOf(s); }
  indexOf2(s, from) { return this.toString().indexOf(s, from); }
  lastIndexOf1(s) { return this.toString().lastIndexOf(s); }
  lastIndexOf2(s, from) { return from < 0 ? -1 : this.toString().lastIndexOf(s, from); }
  substring1(b) { return this.substring2(b, this.n); }
  substring2(b, e) {
    if (b < 0 || b > e || e > this.n) $sioobe('start ' + b + ', end ' + e + ', length ' + this.n);
    return $decode(this.a, b, e);
  }
  compareTo(o) { return $S.compareTo(this.toString(), o.toString()); }
  capacity() { return this.a.length; }
  ensureCapacity(c) { this.grow(c); }
  trimToSize() {}
  chars() { return new $IntStream(Array.from(this.a.subarray(0, this.n))); }
}
$StringBuilder.$jn = 'java.lang.StringBuilder';

// ---- System ----

const $out = {
  buf: [],
  size: 0,
  /** How much text one test may print before the rest is dropped. */
  limit: 4000,
  cut: false,
  print(s) {
    if (this.cut) return;
    s = '' + s;
    if (this.size + s.length > this.limit) {
      this.buf.push(s.slice(0, this.limit - this.size), '\n... (output cut)');
      this.cut = true;
      return;
    }
    this.size += s.length;
    this.buf.push(s);
  },
  println(s) { this.print(s + '\n'); },
  printf(f, a) { this.print($S.format(f, a)); return this; },
  /** Hands back what was printed since the last call and starts over. */
  take() {
    const text = this.buf.join('');
    this.buf = [];
    this.size = 0;
    this.cut = false;
    return text;
  },
};

const $System = {
  nanoTime() { return Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 1e6); },
  identityHashCode(o) { return o === null ? 0 : typeof o === 'object' ? $idHash(o) : $hash(o); },
  arraycopy(src, sp, dst, dp, len) {
    if (src === null || dst === null) $npe();
    if (!$isJavaArray(src) || !$isJavaArray(dst)) throw new $ArrayStoreException().$i1('arraycopy: source or destination is not an array');
    if (sp < 0 || dp < 0 || len < 0 || sp > src.length - len || dp > dst.length - len) {
      const which = sp < 0 || len < 0 || sp > src.length - len ? 'last source index ' + (sp + len) + ' out of bounds for length ' + src.length : 'last destination index ' + (dp + len) + ' out of bounds for length ' + dst.length;
      throw new $ArrayIndexOutOfBoundsException().$i1('arraycopy: ' + which);
    }
    if (ArrayBuffer.isView(src) && ArrayBuffer.isView(dst)) {
      dst.set(src.subarray(sp, sp + len), dp);
    } else if (src === dst && sp < dp) {
      for (let i = len - 1; i >= 0; i--) dst[dp + i] = src[sp + i];
    } else {
      for (let i = 0; i < len; i++) dst[dp + i] = src[sp + i];
    }
  },
};

const $Objects = {
  toStringOr(o, d) { return o === null ? d : $str(o); },
  requireNonNull(x, m) { if (x === null) throw new $NullPointerException().$i1(m); return x; },
  requireNonNullElse(a, b) { return a !== null ? a : $Objects.requireNonNull(b, 'defaultObj'); },
};
