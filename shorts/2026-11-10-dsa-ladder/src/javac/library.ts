// The part of the Java library this page knows: each class, its members, and the JavaScript each member becomes.
// Signatures are written as Java, so the list below doubles as the record of what is supported.
//
// Member lines:
//   [static] [default] [<T, ...>] ReturnType name(ParamTypes) [= spec]     a method
//   new(ParamTypes) [= spec]                                               a constructor
//   field [static] Type NAME = javascript                                  a field
//   const Type NAME = literal                                              a static compile-time constant
// spec is a JavaScript method name, or a template where $0 is the receiver, $1.. are the arguments and $* is all of them.
// Without a spec an instance method calls the runtime method of the same name, and a static one calls $Class.name.
// The parameter type `any` accepts every type; the compiler passes the argument already turned into a string.
// `#N` expands a line to every numeric primitive except long, `#A` to every primitive.
import type { TypeArgNode, TypeNode } from './ast.ts'
import { parseType } from './parser.ts'
import {
  arrayOf,
  classType,
  PRIMS,
  Registry,
  VOID,
  type ClassInfo,
  type ClassType,
  type ConstValue,
  type FieldInfo,
  type MethodInfo,
  type PrimName,
  type TVar,
  type Type,
} from './types.ts'

/** Marks a parameter that takes anything and receives its string form. */
export const STRINGIFY: Type = { k: 'unknown' }

interface Decl {
  name: string
  /** Type parameters, e.g. `K, V`. */
  tp?: string
  form?: 'interface'
  ext?: string
  impl?: string[]
  js?: string
  /** Instances are made with `new X().$iN(...)`, and a learner's class may extend it. */
  protocol?: boolean
  abstract?: boolean
  alias?: string[]
  members: string[]
}

const THROWABLE_CTORS = ['new() = $i0', 'new(String) = $i1', 'new(String, Throwable) = $i2', 'new(Throwable) = $i3']

function exception(name: string, ext: string): Decl {
  return { name, ext, js: `$${name}`, protocol: true, members: THROWABLE_CTORS }
}

const DECLS: Decl[] = [
  {
    name: 'Object',
    js: '$Object',
    protocol: true,
    members: ['new() = $i0', 'boolean equals(Object) = $eqv($0, $1)', 'int hashCode() = $hashv($0)', 'String toString() = $strv($0)'],
  },
  { name: 'Comparable', tp: 'T', form: 'interface', members: ['int compareTo(T) = $cmpv($0, $1)'] },
  { name: 'CharSequence', form: 'interface', members: ['int length() = $cs($0).length', 'char charAt(int) = $S.charAt($cs($0), $1)', 'String toString() = $cs($0)', 'boolean isEmpty() = ($cs($0).length === 0)'] },
  { name: 'Runnable', form: 'interface', members: ['void run()'] },
  { name: 'Number', abstract: true, members: ['int intValue() = $num.i($0)', 'long longValue() = $num.l($0)', 'double doubleValue() = $num.d($0)'] },
  {
    name: 'String',
    impl: ['Comparable<String>', 'CharSequence'],
    members: [
      'new() = ""',
      'new(char[]) = $S.fromChars($1)',
      'new(char[], int, int) = $S.fromChars2($1, $2, $3)',
      'new(CharSequence) = $S.self($cs($1))',
      'int length() = $0.length',
      'char charAt(int) = $S.charAt($0, $1)',
      'int codePointAt(int) = $S.charAt($0, $1)',
      'boolean isEmpty() = ($0.length === 0)',
      'boolean isBlank() = $S.isBlank($0)',
      'String substring(int) = $S.substring($0, $1)',
      'String substring(int, int) = $S.substring2($0, $1, $2)',
      'CharSequence subSequence(int, int) = $S.substring2($0, $1, $2)',
      'int indexOf(int) = $S.indexOfC($0, $1, 0)',
      'int indexOf(int, int) = $S.indexOfC($0, $1, $2)',
      'int indexOf(String) = $S.indexOfS($0, $1, 0)',
      'int indexOf(String, int) = $S.indexOfS($0, $1, $2)',
      'int lastIndexOf(int) = $S.lastIndexOfC($0, $1, 2147483647)',
      'int lastIndexOf(int, int) = $S.lastIndexOfC($0, $1, $2)',
      'int lastIndexOf(String) = $S.lastIndexOfS($0, $1, 2147483647)',
      'int lastIndexOf(String, int) = $S.lastIndexOfS($0, $1, $2)',
      'boolean equals(Object) = $S.equals($0, $1)',
      'boolean equalsIgnoreCase(String) = $S.equalsIC($0, $1)',
      'boolean contentEquals(CharSequence) = $S.equals($0, $cs($1))',
      'int compareTo(String) = $S.compareTo($0, $1)',
      'int compareToIgnoreCase(String) = $S.compareToIC($0, $1)',
      'int hashCode() = $S.hashCode($0)',
      'String toString() = $S.self($0)',
      'String intern() = $S.self($0)',
      'char[] toCharArray() = $S.toCharArray($0)',
      'String[] split(String) = $S.split($0, $1, 0)',
      'String[] split(String, int) = $S.split($0, $1, $2)',
      'String trim() = $S.trim($0)',
      'String strip() = $S.strip($0, 3)',
      'String stripLeading() = $S.strip($0, 1)',
      'String stripTrailing() = $S.strip($0, 2)',
      'String toLowerCase() = $S.lower($0)',
      'String toUpperCase() = $S.upper($0)',
      'boolean startsWith(String) = $S.startsWith($0, $1, 0)',
      'boolean startsWith(String, int) = $S.startsWith($0, $1, $2)',
      'boolean endsWith(String) = $S.endsWith($0, $1)',
      'boolean contains(CharSequence) = $S.contains($0, $cs($1))',
      'String replace(char, char) = $S.replaceC($0, $1, $2)',
      'String replace(CharSequence, CharSequence) = $S.replaceS($0, $cs($1), $cs($2))',
      'String replaceAll(String, String) = $S.replaceAll($0, $1, $2)',
      'String replaceFirst(String, String) = $S.replaceFirst($0, $1, $2)',
      'boolean matches(String) = $S.matches($0, $1)',
      'String concat(String) = $S.concat($0, $1)',
      'String repeat(int) = $S.repeat($0, $1)',
      'IntStream chars() = $S.chars($0)',
      'String formatted(Object...) = $S.format($0, $1)',
      'static String valueOf(char[]) = $S.fromChars($1)',
      'static String valueOf(char[], int, int) = $S.fromChars2($1, $2, $3)',
      'static String copyValueOf(char[]) = $S.fromChars($1)',
      'static String valueOf(any) = $1',
      'static String join(CharSequence, CharSequence...) = $S.join($cs($1), $2)',
      'static String join(CharSequence, Iterable<? extends CharSequence>) = $S.joinIt($cs($1), $2)',
      'static String format(String, Object...) = $S.format($1, $2)',
      'field static Comparator<String> CASE_INSENSITIVE_ORDER = $S.CIO',
    ],
  },
  {
    name: 'StringBuilder',
    js: '$StringBuilder',
    impl: ['CharSequence', 'Comparable<StringBuilder>'],
    alias: ['StringBuffer'],
    members: [
      'new() = new $StringBuilder()',
      'new(int) = $StringBuilder.cap($1)',
      'new(CharSequence) = $StringBuilder.of($cs($1))',
      'StringBuilder append(char) = appendC',
      'StringBuilder append(char[]) = appendCA',
      'StringBuilder append(char[], int, int) = appendCA2',
      'StringBuilder append(CharSequence, int, int) = appendSub',
      'StringBuilder append(any) = appendS',
      'StringBuilder insert(int, char) = insertC',
      'StringBuilder insert(int, char[]) = insertCA',
      'StringBuilder insert(int, any) = insertS',
      'StringBuilder delete(int, int)',
      'StringBuilder deleteCharAt(int)',
      'StringBuilder reverse()',
      'StringBuilder replace(int, int, String)',
      'void setCharAt(int, char)',
      'void setLength(int)',
      'char charAt(int)',
      'int length()',
      'boolean isEmpty()',
      'int indexOf(String) = indexOf1',
      'int indexOf(String, int) = indexOf2',
      'int lastIndexOf(String) = lastIndexOf1',
      'int lastIndexOf(String, int) = lastIndexOf2',
      'String substring(int) = substring1',
      'String substring(int, int) = substring2',
      'CharSequence subSequence(int, int) = substring2',
      'String toString()',
      'int compareTo(StringBuilder)',
      'int capacity()',
      'void ensureCapacity(int)',
      'void trimToSize()',
      'IntStream chars()',
    ],
  },
  {
    name: 'Math',
    members: [
      'const double PI = 3.141592653589793',
      'const double E = 2.718281828459045',
      'static int max(int, int) = Math.max($1, $2)',
      'static long max(long, long) = $Math.lmax($1, $2)',
      'static double max(double, double) = Math.max($1, $2)',
      'static int min(int, int) = Math.min($1, $2)',
      'static long min(long, long) = $Math.lmin($1, $2)',
      'static double min(double, double) = Math.min($1, $2)',
      'static int abs(int) = $Math.iabs($1)',
      'static long abs(long) = $Math.labs($1)',
      'static double abs(double) = Math.abs($1)',
      'static double pow(double, double) = $Math.pow($1, $2)',
      'static double sqrt(double) = Math.sqrt($1)',
      'static double cbrt(double) = $Math.cbrt($1)',
      'static double floor(double) = Math.floor($1)',
      'static double ceil(double) = Math.ceil($1)',
      'static double rint(double) = $Math.rint($1)',
      'static long round(double) = $Math.round($1)',
      'static double exp(double) = Math.exp($1)',
      'static double log(double) = Math.log($1)',
      'static double log10(double) = Math.log10($1)',
      'static double sin(double) = Math.sin($1)',
      'static double cos(double) = Math.cos($1)',
      'static double tan(double) = Math.tan($1)',
      'static double asin(double) = Math.asin($1)',
      'static double acos(double) = Math.acos($1)',
      'static double atan(double) = Math.atan($1)',
      'static double atan2(double, double) = Math.atan2($1, $2)',
      'static double hypot(double, double) = $Math.hypot($1, $2)',
      'static double signum(double) = $Math.signum($1)',
      // The JDK multiplies by a stored constant, which is not always what dividing by 180 gives.
      'static double toRadians(double) = ($1 * 0.017453292519943295)',
      'static double toDegrees(double) = ($1 * 57.29577951308232)',
      'static double random() = Math.random()',
      'static int floorDiv(int, int) = $Math.floorDiv($1, $2)',
      'static long floorDiv(long, long) = $Math.lfloorDiv($1, $2)',
      'static int floorMod(int, int) = $Math.floorMod($1, $2)',
      'static long floorMod(long, long) = $Math.lfloorMod($1, $2)',
      'static int addExact(int, int) = $Math.addExact($1, $2)',
      'static long addExact(long, long) = $Math.laddExact($1, $2)',
      'static int subtractExact(int, int) = $Math.subtractExact($1, $2)',
      'static long subtractExact(long, long) = $Math.lsubtractExact($1, $2)',
      'static int multiplyExact(int, int) = $Math.multiplyExact($1, $2)',
      'static long multiplyExact(long, long) = $Math.lmultiplyExact($1, $2)',
      'static int negateExact(int) = $Math.subtractExact(0, $1)',
      'static int incrementExact(int) = $Math.addExact($1, 1)',
      'static int decrementExact(int) = $Math.subtractExact($1, 1)',
      'static int toIntExact(long) = $Math.toIntExact($1)',
      'static long negateExact(long) = $Math.lsubtractExact(0, $1)',
      'static int absExact(int) = $Math.absExact($1)',
      'static long absExact(long) = $Math.labsExact($1)',
      'static int ceilDiv(int, int) = $Math.ceilDiv($1, $2)',
      'static long ceilDiv(long, long) = $Math.lceilDiv($1, $2)',
      'static int ceilMod(int, int) = $Math.ceilMod($1, $2)',
      'static int clamp(long, int, int) = $Math.clampI($1, $2, $3)',
      'static long clamp(long, long, long) = $Math.clampL($1, $2, $3)',
      'static double clamp(double, double, double) = $Math.clampD($1, $2, $3)',
    ],
  },
  {
    name: 'Integer',
    ext: 'Number',
    impl: ['Comparable<Integer>'],
    members: [
      'const int MAX_VALUE = 2147483647',
      'const int MIN_VALUE = -2147483648',
      'const int SIZE = 32',
      'const int BYTES = 4',
      'new(int) = $1',
      'static int parseInt(String) = $Integer.parseInt($1, 10)',
      'static int parseInt(String, int) = $Integer.parseInt($1, $2)',
      'static Integer valueOf(int) = $1',
      'static Integer valueOf(String) = $Integer.parseInt($1, 10)',
      'static Integer valueOf(String, int) = $Integer.parseInt($1, $2)',
      'static String toString(int) = ("" + $1)',
      'static String toString(int, int) = $Integer.toStringRadix($1, $2)',
      'static String toBinaryString(int) = ($1 >>> 0).toString(2)',
      'static String toHexString(int) = ($1 >>> 0).toString(16)',
      'static String toOctalString(int) = ($1 >>> 0).toString(8)',
      'static int bitCount(int) = $Integer.bitCount($1)',
      'static int compare(int, int) = $Integer.compare($1, $2)',
      'static int signum(int) = $Integer.signum($1)',
      'static int max(int, int) = Math.max($1, $2)',
      'static int min(int, int) = Math.min($1, $2)',
      'static int sum(int, int) = ($1 + $2 | 0)',
      'static int reverse(int) = $Integer.reverse($1)',
      'static int reverseBytes(int) = $Integer.reverseBytes($1)',
      'static int highestOneBit(int) = $Integer.highestOneBit($1)',
      'static int lowestOneBit(int) = $Integer.lowestOneBit($1)',
      'static int numberOfLeadingZeros(int) = Math.clz32($1)',
      'static int numberOfTrailingZeros(int) = $Integer.ntz($1)',
      'static int rotateLeft(int, int) = $Integer.rotateLeft($1, $2)',
      'static int rotateRight(int, int) = $Integer.rotateLeft($1, -$2)',
      'static int hashCode(int) = $1',
      'static int abs(int) = $Math.iabs($1)',
      'static Integer decode(String) = $Integer.parseDecoded($Integer.decode($1))',
      'static String toUnsignedString(int) = ($1 >>> 0).toString()',
      'static long toUnsignedLong(int) = ($1 >>> 0)',
      'static int divideUnsigned(int, int) = $Integer.divideUnsigned($1, $2)',
      'static int remainderUnsigned(int, int) = $Integer.remainderUnsigned($1, $2)',
      'static int compareUnsigned(int, int) = $Integer.compareUnsigned($1, $2)',
      'int intValue() = $u($0)',
      'long longValue() = $u($0)',
      'double doubleValue() = $u($0)',
      'int compareTo(Integer) = $Integer.compare($u($0), $u($1))',
    ],
  },
  {
    name: 'Long',
    ext: 'Number',
    impl: ['Comparable<Long>'],
    members: [
      'const long MAX_VALUE = 9223372036854775807n',
      'const long MIN_VALUE = -9223372036854775808n',
      'const int SIZE = 64',
      'const int BYTES = 8',
      'new(long) = $bl($1)',
      'static long parseLong(String) = $Long.parseLong($1, 10)',
      'static long parseLong(String, int) = $Long.parseLong($1, $2)',
      'static Long valueOf(long) = $bl($1)',
      'static Long valueOf(String) = $bl($Long.parseLong($1, 10))',
      'static String toString(long) = ("" + $1)',
      'static String toString(long, int) = $Long.toStringRadix($1, $2)',
      'static String toBinaryString(long) = $Long.unsigned($1).toString(2)',
      'static String toHexString(long) = $Long.unsigned($1).toString(16)',
      'static String toOctalString(long) = $Long.unsigned($1).toString(8)',
      'static int bitCount(long) = $Long.bitCount($1)',
      'static int compare(long, long) = $Long.compare($1, $2)',
      'static int signum(long) = $Long.compare($1, 0)',
      'static long max(long, long) = $Math.lmax($1, $2)',
      'static long min(long, long) = $Math.lmin($1, $2)',
      'static long sum(long, long) = $ladd($1, $2)',
      'static long abs(long) = $Math.labs($1)',
      'static int numberOfLeadingZeros(long) = $Long.nlz($1)',
      'static int numberOfTrailingZeros(long) = $Long.ntz($1)',
      'static long highestOneBit(long) = $Long.highestOneBit($1)',
      'static long lowestOneBit(long) = $Long.lowestOneBit($1)',
      'static int hashCode(long) = $lhash($1)',
      'static Long decode(String) = $bl($Long.parseDecoded($Integer.decode($1)))',
      'static long reverse(long) = $Long.reverse($1)',
      'static long rotateLeft(long, int) = $Long.rotateLeft($1, $2)',
      'static long rotateRight(long, int) = $Long.rotateLeft($1, -$2)',
      'static String toUnsignedString(long) = $Long.unsigned($1).toString()',
      'static long divideUnsigned(long, long) = $Long.divideUnsigned($1, $2)',
      'static long remainderUnsigned(long, long) = $Long.remainderUnsigned($1, $2)',
      'static int compareUnsigned(long, long) = $Long.compareUnsigned($1, $2)',
      'int intValue() = Number(BigInt.asIntN(32, $u($0)))',
      'long longValue() = $ul($0)',
      'double doubleValue() = Number($u($0))',
      'int compareTo(Long) = $Long.compare($u($0), $u($1))',
    ],
  },
  {
    name: 'Double',
    ext: 'Number',
    impl: ['Comparable<Double>'],
    members: [
      'const double MAX_VALUE = 1.7976931348623157e308',
      'const double MIN_VALUE = 5e-324',
      'const double MIN_NORMAL = 2.2250738585072014e-308',
      'field static double POSITIVE_INFINITY = Infinity',
      'field static double NEGATIVE_INFINITY = -Infinity',
      'field static double NaN = NaN',
      'new(double) = $bd($1)',
      'static double parseDouble(String) = $Double.parse($1)',
      'static Double valueOf(double) = $bd($1)',
      'static Double valueOf(String) = $bd($Double.parse($1))',
      'static String toString(double) = $dstr($1)',
      'static int compare(double, double) = $Double.compare($1, $2)',
      'static boolean isNaN(double) = $Double.isNaN($1)',
      'static boolean isInfinite(double) = $Double.isInfinite($1)',
      'static boolean isFinite(double) = Number.isFinite($1)',
      'static double max(double, double) = Math.max($1, $2)',
      'static double min(double, double) = Math.min($1, $2)',
      'static double sum(double, double) = ($1 + $2)',
      'static int hashCode(double) = $Double.hash($1)',
      'int intValue() = $d2i($0.v)',
      'long longValue() = $d2l($0.v)',
      'double doubleValue() = $0.v',
      'boolean isNaN() = $Double.isNaN($0.v)',
      'boolean isInfinite() = $Double.isInfinite($0.v)',
      'int compareTo(Double) = $Double.compare($0.v, $1.v)',
    ],
  },
  { name: 'Short', ext: 'Number', impl: ['Comparable<Short>'], members: ['const short MAX_VALUE = 32767', 'const short MIN_VALUE = -32768', 'static Short valueOf(short) = $1', 'short shortValue() = $u($0)', 'int intValue() = $u($0)'] },
  { name: 'Byte', ext: 'Number', impl: ['Comparable<Byte>'], members: ['const byte MAX_VALUE = 127', 'const byte MIN_VALUE = -128', 'static Byte valueOf(byte) = $1', 'byte byteValue() = $u($0)', 'int intValue() = $u($0)'] },
  {
    name: 'Character',
    impl: ['Comparable<Character>'],
    members: [
      'const char MAX_VALUE = 65535',
      'const char MIN_VALUE = 0',
      'new(char) = $bc($1)',
      'static boolean isDigit(int) = $Character.isDigit($1)',
      'static boolean isLetter(int) = $Character.isLetter($1)',
      'static boolean isLetterOrDigit(int) = $Character.isLetterOrDigit($1)',
      'static boolean isAlphabetic(int) = $Character.isLetter($1)',
      'static boolean isUpperCase(int) = $Character.isUpperCase($1)',
      'static boolean isLowerCase(int) = $Character.isLowerCase($1)',
      'static boolean isWhitespace(int) = $Character.isWhitespace($1)',
      'static boolean isSpaceChar(int) = $Character.isSpaceChar($1)',
      'static char toUpperCase(char) = $Character.toUpperCase($1)',
      'static int toUpperCase(int) = $Character.toUpperCase($1)',
      'static char toLowerCase(char) = $Character.toLowerCase($1)',
      'static int toLowerCase(int) = $Character.toLowerCase($1)',
      'static int getNumericValue(int) = $Character.getNumericValue($1)',
      'static int digit(int, int) = $Character.digit($1, $2)',
      'static char forDigit(int, int) = $Character.forDigit($1, $2)',
      'static String toString(int) = String.fromCharCode($1)',
      'static Character valueOf(char) = $bc($1)',
      'static int compare(char, char) = ($1 - $2)',
      'static int hashCode(char) = $1',
      'char charValue() = $0.v',
      'int compareTo(Character) = ($0.v - $1.v)',
    ],
  },
  {
    name: 'Boolean',
    impl: ['Comparable<Boolean>'],
    members: [
      'field static Boolean TRUE = true',
      'field static Boolean FALSE = false',
      'static boolean parseBoolean(String) = $Boolean.parse($1)',
      'static Boolean valueOf(boolean) = $1',
      'static Boolean valueOf(String) = $Boolean.parse($1)',
      'static String toString(boolean) = ("" + $1)',
      'static int compare(boolean, boolean) = $Boolean.compare($1, $2)',
      'static int hashCode(boolean) = ($1 ? 1231 : 1237)',
      'static boolean logicalAnd(boolean, boolean) = ($1 && $2)',
      'static boolean logicalOr(boolean, boolean) = ($1 || $2)',
      'static boolean logicalXor(boolean, boolean) = ($1 !== $2)',
      'boolean booleanValue() = $u($0)',
      'int compareTo(Boolean) = $Boolean.compare($u($0), $u($1))',
    ],
  },
  {
    name: 'PrintStream',
    members: ['void println() = $out.println("")', 'void println(any) = $out.println($1)', 'void print(any) = $out.print($1)', 'PrintStream printf(String, Object...) = $out.printf($1, $2)', 'PrintStream format(String, Object...) = $out.printf($1, $2)', 'void flush() = undefined'],
  },
  {
    name: 'System',
    members: [
      'field static PrintStream out = $out',
      'field static PrintStream err = $out',
      'static long currentTimeMillis() = Date.now()',
      'static long nanoTime() = $System.nanoTime()',
      'static void arraycopy(Object, int, Object, int, int) = $System.arraycopy($*)',
      'static int identityHashCode(Object) = $System.identityHashCode($1)',
      'static String lineSeparator() = "\\n"',
    ],
  },
  {
    name: 'Objects',
    members: [
      'static boolean equals(Object, Object) = $eq($1, $2)',
      'static int hash(Object...) = $Arrays.hashCode($1)',
      'static int hashCode(Object) = $hash($1)',
      'static String toString(Object) = $str($1)',
      'static String toString(Object, String) = $Objects.toStringOr($1, $2)',
      'static boolean isNull(Object) = ($1 === null)',
      'static boolean nonNull(Object) = ($1 !== null)',
      'static <T> T requireNonNull(T) = $Objects.requireNonNull($1, null)',
      'static <T> T requireNonNull(T, String) = $Objects.requireNonNull($1, $2)',
      'static <T> T requireNonNullElse(T, T) = $Objects.requireNonNullElse($1, $2)',
    ],
  },
  {
    name: 'Arrays',
    members: [
      'static void sort(#N[]) = $Arrays.sortP($1)',
      'static void sort(#N[], int, int) = $Arrays.sortPR($1, $2, $3)',
      'static void sort(long[]) = $Arrays.sortJ($1)',
      'static void sort(long[], int, int) = $Arrays.sortJR($1, $2, $3)',
      'static void sort(Object[]) = $Arrays.sortO($1, null)',
      'static void sort(Object[], int, int) = $Arrays.sortOR($1, $2, $3, null)',
      'static <T> void sort(T[], Comparator<? super T>) = $Arrays.sortO($1, $2)',
      'static <T> void sort(T[], int, int, Comparator<? super T>) = $Arrays.sortOR($1, $2, $3, $4)',
      'static void fill(#A[], #A) = $Arrays.fill($1, $2)',
      'static void fill(#A[], int, int, #A) = $Arrays.fillR($1, $2, $3, $4)',
      'static void fill(Object[], Object) = $Arrays.fill($1, $2)',
      'static void fill(Object[], int, int, Object) = $Arrays.fillR($1, $2, $3, $4)',
      'static #N[] copyOf(#N[], int) = $Arrays.copyOf($1, $2)',
      'static boolean[] copyOf(boolean[], int) = $Arrays.copyOfZ($1, $2)',
      'static long[] copyOf(long[], int) = $Arrays.copyOfJ($1, $2)',
      'static <T> T[] copyOf(T[], int) = $Arrays.copyOf($1, $2)',
      'static #N[] copyOfRange(#N[], int, int) = $Arrays.copyOfRange($1, $2, $3)',
      'static boolean[] copyOfRange(boolean[], int, int) = $Arrays.copyOfRangeZ($1, $2, $3)',
      'static long[] copyOfRange(long[], int, int) = $Arrays.copyOfRangeJ($1, $2, $3)',
      'static <T> T[] copyOfRange(T[], int, int) = $Arrays.copyOfRange($1, $2, $3)',
      'static String toString(#A[]) = $Arrays.toString($1)',
      'static String toString(Object[]) = $Arrays.toString($1)',
      'static String deepToString(Object[]) = $Arrays.deepToString($1)',
      'static boolean equals(#A[], #A[]) = $Arrays.equals($1, $2)',
      'static boolean equals(Object[], Object[]) = $Arrays.equals($1, $2)',
      'static boolean deepEquals(Object[], Object[]) = $Arrays.deepEquals($1, $2)',
      'static int hashCode(#N[]) = $Arrays.hashCode($1)',
      'static int hashCode(boolean[]) = $Arrays.hashCode($1)',
      'static int hashCode(long[]) = $Arrays.hashCodeJ($1)',
      'static int hashCode(Object[]) = $Arrays.hashCode($1)',
      'static int deepHashCode(Object[]) = $Arrays.deepHashCode($1)',
      'static <T> List<T> asList(T...) = $Arrays.asList($1)',
      'static int binarySearch(#N[], #N) = $Arrays.binarySearchAll($1, $2, null)',
      'static int binarySearch(#N[], int, int, #N) = $Arrays.binarySearch($1, $2, $3, $4, null)',
      'static int binarySearch(long[], long) = $Arrays.binarySearchAllJ($1, $2)',
      'static int binarySearch(long[], int, int, long) = $Arrays.binarySearchJ($1, $2, $3, $4)',
      'static int binarySearch(Object[], Object) = $Arrays.binarySearchAll($1, $2, null)',
      'static <T> int binarySearch(T[], T, Comparator<? super T>) = $Arrays.binarySearchAll($1, $2, $3)',
      'static IntStream stream(int[]) = $IntStream.of($1)',
      'static IntStream stream(int[], int, int) = $IntStream.of($Arrays.copyOfRange($1, $2, $3))',
      'static <T> Stream<T> stream(T[]) = $Stream.of($1)',
      'static void setAll(int[], IntUnaryOperator) = $Arrays.setAll($1, $2)',
    ],
  },
  {
    name: 'Collections',
    members: [
      'static <T> void sort(List<T>) = $Collections.sort($1, null)',
      'static <T> void sort(List<T>, Comparator<? super T>) = $Collections.sort($1, $2)',
      'static void reverse(List<?>)',
      'static void shuffle(List<?>)',
      'static void swap(List<?>, int, int)',
      'static void rotate(List<?>, int)',
      'static <T> void fill(List<? super T>, T)',
      'static <T> T max(Collection<? extends T>) = $Collections.max($1, null)',
      'static <T> T max(Collection<? extends T>, Comparator<? super T>) = $Collections.max($1, $2)',
      'static <T> T min(Collection<? extends T>) = $Collections.min($1, null)',
      'static <T> T min(Collection<? extends T>, Comparator<? super T>) = $Collections.min($1, $2)',
      'static int frequency(Collection<?>, Object)',
      'static boolean disjoint(Collection<?>, Collection<?>)',
      'static <T> Comparator<T> reverseOrder() = $Comparator.reverseOrder()',
      'static <T> Comparator<T> reverseOrder(Comparator<T>) = $Comparator.reversed($1)',
      'static <T> List<T> emptyList() = $List.imm([])',
      'static <T> Set<T> emptySet() = $Set.imm([])',
      'static <K, V> Map<K, V> emptyMap() = $Map.imm([])',
      'static <T> List<T> singletonList(T) = $List.imm([$1])',
      'static <T> Set<T> singleton(T) = $Set.imm([$1])',
      'static <K, V> Map<K, V> singletonMap(K, V) = $Map.imm([$1, $2])',
      'static <T> List<T> nCopies(int, T)',
      'static <T> boolean addAll(Collection<? super T>, T...)',
      'static <T> List<T> unmodifiableList(List<? extends T>)',
      'static <T> Set<T> unmodifiableSet(Set<? extends T>)',
      'static <T> Collection<T> unmodifiableCollection(Collection<? extends T>)',
      'static <K, V> Map<K, V> unmodifiableMap(Map<? extends K, ? extends V>)',
      'static <T> int binarySearch(List<? extends T>, T) = $Collections.binarySearch($1, $2, null)',
      'static <T> int binarySearch(List<? extends T>, T, Comparator<? super T>) = $Collections.binarySearch($1, $2, $3)',
    ],
  },
  { name: 'Iterable', tp: 'T', form: 'interface', members: ['Iterator<T> iterator()', 'default void forEach(Consumer<? super T>) = $forEach($0, $1)'] },
  { name: 'Iterator', tp: 'E', form: 'interface', members: ['boolean hasNext()', 'E next()', 'default void remove() = $itRemove($0)'] },
  {
    name: 'ListIterator',
    tp: 'E',
    form: 'interface',
    impl: ['Iterator<E>'],
    members: ['boolean hasNext()', 'E next()', 'boolean hasPrevious()', 'E previous()', 'int nextIndex()', 'int previousIndex()', 'void remove()', 'void set(E)', 'void add(E)'],
  },
  {
    name: 'Collection',
    tp: 'E',
    form: 'interface',
    impl: ['Iterable<E>'],
    members: [
      'int size()',
      'boolean isEmpty()',
      'boolean contains(Object)',
      'boolean add(E)',
      'boolean remove(Object)',
      'boolean addAll(Collection<? extends E>)',
      'boolean removeAll(Collection<?>)',
      'boolean retainAll(Collection<?>)',
      'boolean containsAll(Collection<?>)',
      'void clear()',
      'Object[] toArray()',
      '<T> T[] toArray(T[]) = toArrayT',
      '<T> T[] toArray(IntFunction<T[]>) = toArrayGen',
      'boolean removeIf(Predicate<? super E>)',
      'Stream<E> stream()',
    ],
  },
  {
    name: 'List',
    tp: 'E',
    form: 'interface',
    impl: ['Collection<E>'],
    members: [
      'E get(int)',
      'E set(int, E)',
      'void add(int, E) = addAt',
      'E remove(int) = removeAt',
      'boolean addAll(int, Collection<? extends E>) = addAllAt',
      'int indexOf(Object)',
      'int lastIndexOf(Object)',
      'List<E> subList(int, int)',
      'void sort(Comparator<? super E>)',
      'void replaceAll(UnaryOperator<E>)',
      'ListIterator<E> listIterator()',
      'ListIterator<E> listIterator(int) = listIteratorAt',
      'E getFirst()',
      'E getLast()',
      'E removeFirst()',
      'E removeLast()',
      'void addFirst(E)',
      'void addLast(E)',
      'List<E> reversed()',
      'static <T> List<T> of(T...) = $List.of($1)',
      'static <T> List<T> copyOf(Collection<? extends T>) = $List.copyOf($1)',
    ],
  },
  { name: 'ArrayList', tp: 'E', js: '$ArrayList', impl: ['List<E>'], members: ['new() = new $ArrayList()', 'new(int) = $ArrayList.cap($1)', 'new(Collection<? extends E>) = $ArrayList.from($1)', 'void ensureCapacity(int)', 'void trimToSize()'] },
  {
    name: 'Queue',
    tp: 'E',
    form: 'interface',
    impl: ['Collection<E>'],
    members: ['boolean offer(E)', 'E poll()', 'E peek()', 'E remove() = removeHead', 'E element()'],
  },
  {
    name: 'Deque',
    tp: 'E',
    form: 'interface',
    impl: ['Queue<E>'],
    members: [
      'void addFirst(E)',
      'void addLast(E)',
      'boolean offerFirst(E)',
      'boolean offerLast(E)',
      'E removeFirst()',
      'E removeLast()',
      'E pollFirst()',
      'E pollLast()',
      'E getFirst()',
      'E getLast()',
      'E peekFirst()',
      'E peekLast()',
      'void push(E)',
      'E pop()',
      'boolean removeFirstOccurrence(Object)',
      'boolean removeLastOccurrence(Object)',
      'Iterator<E> descendingIterator()',
    ],
  },
  { name: 'ArrayDeque', tp: 'E', js: '$ArrayDeque', impl: ['Deque<E>'], members: ['new() = new $ArrayDeque()', 'new(int) = $ArrayDeque.cap($1)', 'new(Collection<? extends E>) = $ArrayDeque.from($1)'] },
  { name: 'LinkedList', tp: 'E', js: '$LinkedList', impl: ['List<E>', 'Deque<E>'], members: ['new() = new $LinkedList()', 'new(Collection<? extends E>) = $LinkedList.from($1)'] },
  {
    name: 'Stack',
    tp: 'E',
    js: '$Stack',
    impl: ['List<E>'],
    alias: ['Vector'],
    members: [
      'new() = new $Stack()',
      'E push(E)',
      'E pop()',
      'E peek()',
      'boolean empty()',
      'int search(Object)',
      'E elementAt(int) = get',
      'E firstElement()',
      'E lastElement()',
      'void addElement(E) = add',
      'void removeAllElements() = clear',
    ],
  },
  {
    name: 'PriorityQueue',
    tp: 'E',
    js: '$PriorityQueue',
    impl: ['Queue<E>'],
    members: [
      'new() = new $PriorityQueue(null)',
      'new(int) = $PriorityQueue.cap($1, null)',
      'new(Comparator<? super E>) = new $PriorityQueue($1)',
      'new(int, Comparator<? super E>) = $PriorityQueue.cap($1, $2)',
      'new(Collection<? extends E>) = $PriorityQueue.from($1)',
      'Comparator<? super E> comparator()',
    ],
  },
  {
    name: 'Map.Entry',
    tp: 'K, V',
    form: 'interface',
    alias: ['Entry'],
    members: [
      'K getKey()',
      'V getValue()',
      'V setValue(V)',
      'static <K, V> Comparator<Map.Entry<K, V>> comparingByKey() = $Comparator.entryByKey()',
      'static <K, V> Comparator<Map.Entry<K, V>> comparingByValue() = $Comparator.entryByValue()',
    ],
  },
  { name: 'AbstractMap.SimpleEntry', tp: 'K, V', js: '$SimpleEntry', impl: ['Map.Entry<K, V>'], alias: ['SimpleEntry'], members: ['new(K, V) = new $SimpleEntry($1, $2)'] },
  {
    name: 'Map',
    tp: 'K, V',
    form: 'interface',
    members: [
      'int size()',
      'boolean isEmpty()',
      'V get(Object)',
      'V put(K, V)',
      'V remove(Object)',
      'boolean remove(Object, Object) = remove2',
      'boolean containsKey(Object)',
      'boolean containsValue(Object)',
      'V getOrDefault(Object, V)',
      'V putIfAbsent(K, V)',
      'void putAll(Map<? extends K, ? extends V>)',
      'void clear()',
      'Set<K> keySet()',
      'Collection<V> values()',
      'Set<Map.Entry<K, V>> entrySet()',
      'V computeIfAbsent(K, Function<? super K, ? extends V>)',
      'V computeIfPresent(K, BiFunction<? super K, ? super V, ? extends V>)',
      'V compute(K, BiFunction<? super K, ? super V, ? extends V>)',
      'V merge(K, V, BiFunction<? super V, ? super V, ? extends V>)',
      'void forEach(BiConsumer<? super K, ? super V>)',
      'void replaceAll(BiFunction<? super K, ? super V, ? extends V>)',
      'V replace(K, V)',
      'boolean replace(K, V, V) = replace3',
      'static <K, V> Map<K, V> of(Object...) = $Map.of($1)',
      'static <K, V> Map.Entry<K, V> entry(K, V) = new $SimpleEntry($1, $2)',
      'static <K, V> Map<K, V> copyOf(Map<? extends K, ? extends V>) = $Map.copyOf($1)',
    ],
  },
  { name: 'HashMap', tp: 'K, V', js: '$HashMap', impl: ['Map<K, V>'], members: ['new() = new $HashMap()', 'new(int) = $HashMap.cap($1)', 'new(int, double) = $HashMap.cap($1)', 'new(Map<? extends K, ? extends V>) = $HashMap.from($1)'] },
  {
    name: 'LinkedHashMap',
    tp: 'K, V',
    js: '$LinkedHashMap',
    ext: 'HashMap<K, V>',
    members: ['new() = new $LinkedHashMap()', 'new(int) = $LinkedHashMap.cap($1)', 'new(int, double) = $LinkedHashMap.cap($1)', 'new(Map<? extends K, ? extends V>) = $LinkedHashMap.from($1)'],
  },
  { name: 'SortedMap', tp: 'K, V', form: 'interface', impl: ['Map<K, V>'], members: ['K firstKey()', 'K lastKey()', 'SortedMap<K, V> headMap(K) = headMap1', 'SortedMap<K, V> tailMap(K) = tailMap1', 'SortedMap<K, V> subMap(K, K) = subMap2', 'Comparator<? super K> comparator()'] },
  {
    name: 'NavigableMap',
    tp: 'K, V',
    form: 'interface',
    impl: ['SortedMap<K, V>'],
    members: [
      'K floorKey(K)',
      'K ceilingKey(K)',
      'K lowerKey(K)',
      'K higherKey(K)',
      'Map.Entry<K, V> firstEntry()',
      'Map.Entry<K, V> lastEntry()',
      'Map.Entry<K, V> floorEntry(K)',
      'Map.Entry<K, V> ceilingEntry(K)',
      'Map.Entry<K, V> lowerEntry(K)',
      'Map.Entry<K, V> higherEntry(K)',
      'Map.Entry<K, V> pollFirstEntry()',
      'Map.Entry<K, V> pollLastEntry()',
      'NavigableMap<K, V> headMap(K, boolean) = headMap2',
      'NavigableMap<K, V> tailMap(K, boolean) = tailMap2',
      'NavigableMap<K, V> subMap(K, boolean, K, boolean) = subMap4',
      'NavigableMap<K, V> descendingMap()',
      'NavigableSet<K> navigableKeySet()',
      'NavigableSet<K> descendingKeySet()',
    ],
  },
  { name: 'TreeMap', tp: 'K, V', js: '$TreeMap', impl: ['NavigableMap<K, V>'], members: ['new() = new $TreeMap(null)', 'new(Comparator<? super K>) = new $TreeMap($1)', 'new(Map<? extends K, ? extends V>) = $TreeMap.from($1)'] },
  { name: 'Set', tp: 'E', form: 'interface', impl: ['Collection<E>'], members: ['static <T> Set<T> of(T...) = $Set.of($1)', 'static <T> Set<T> copyOf(Collection<? extends T>) = $Set.copyOf($1)'] },
  { name: 'HashSet', tp: 'E', js: '$HashSet', impl: ['Set<E>'], members: ['new() = new $HashSet()', 'new(int) = $HashSet.cap($1)', 'new(Collection<? extends E>) = $HashSet.from($1)'] },
  { name: 'LinkedHashSet', tp: 'E', js: '$LinkedHashSet', ext: 'HashSet<E>', members: ['new() = new $LinkedHashSet()', 'new(int) = $LinkedHashSet.cap($1)', 'new(Collection<? extends E>) = $LinkedHashSet.from($1)'] },
  { name: 'SortedSet', tp: 'E', form: 'interface', impl: ['Set<E>'], members: ['E first()', 'E last()', 'SortedSet<E> headSet(E) = headSet1', 'SortedSet<E> tailSet(E) = tailSet1', 'SortedSet<E> subSet(E, E) = subSet2', 'Comparator<? super E> comparator()'] },
  {
    name: 'NavigableSet',
    tp: 'E',
    form: 'interface',
    impl: ['SortedSet<E>'],
    members: [
      'E floor(E)',
      'E ceiling(E)',
      'E lower(E)',
      'E higher(E)',
      'E pollFirst()',
      'E pollLast()',
      'NavigableSet<E> headSet(E, boolean) = headSet2',
      'NavigableSet<E> tailSet(E, boolean) = tailSet2',
      'NavigableSet<E> subSet(E, boolean, E, boolean) = subSet4',
      'NavigableSet<E> descendingSet()',
      'Iterator<E> descendingIterator()',
    ],
  },
  { name: 'TreeSet', tp: 'E', js: '$TreeSet', impl: ['NavigableSet<E>'], members: ['new() = new $TreeSet(null)', 'new(Comparator<? super E>) = new $TreeSet($1)', 'new(Collection<? extends E>) = $TreeSet.from($1)'] },
  {
    name: 'Comparator',
    tp: 'T',
    form: 'interface',
    members: [
      'int compare(T, T)',
      'default Comparator<T> reversed() = $Comparator.reversed($0)',
      'default Comparator<T> thenComparing(Comparator<? super T>) = $Comparator.then($0, $1)',
      'default <U> Comparator<T> thenComparing(Function<? super T, ? extends U>) = $Comparator.then($0, $Comparator.comparing($1))',
      'default <U> Comparator<T> thenComparing(Function<? super T, ? extends U>, Comparator<? super U>) = $Comparator.then($0, $Comparator.comparing2($1, $2))',
      'default Comparator<T> thenComparingInt(ToIntFunction<? super T>) = $Comparator.then($0, $Comparator.comparingInt($1))',
      'default Comparator<T> thenComparingLong(ToLongFunction<? super T>) = $Comparator.then($0, $Comparator.comparingLong($1))',
      'default Comparator<T> thenComparingDouble(ToDoubleFunction<? super T>) = $Comparator.then($0, $Comparator.comparingDouble($1))',
      'static <T, U> Comparator<T> comparing(Function<? super T, ? extends U>) = $Comparator.comparing($1)',
      'static <T, U> Comparator<T> comparing(Function<? super T, ? extends U>, Comparator<? super U>) = $Comparator.comparing2($1, $2)',
      'static <T> Comparator<T> comparingInt(ToIntFunction<? super T>) = $Comparator.comparingInt($1)',
      'static <T> Comparator<T> comparingLong(ToLongFunction<? super T>) = $Comparator.comparingLong($1)',
      'static <T> Comparator<T> comparingDouble(ToDoubleFunction<? super T>) = $Comparator.comparingDouble($1)',
      'static <T> Comparator<T> naturalOrder() = $Comparator.naturalOrder()',
      'static <T> Comparator<T> reverseOrder() = $Comparator.reverseOrder()',
    ],
  },
  { name: 'Pair', tp: 'K, V', js: '$Pair', members: ['new(K, V) = new $Pair($1, $2)', 'K getKey()', 'V getValue()'] },
  {
    name: 'Random',
    js: '$Random',
    members: [
      'new() = new $Random(null)',
      'new(long) = new $Random($1)',
      'int nextInt() = nextInt0',
      'int nextInt(int) = nextInt1',
      'int nextInt(int, int) = nextInt2',
      'long nextLong()',
      'double nextDouble()',
      'boolean nextBoolean()',
    ],
  },
  // java.util.function
  { name: 'Supplier', tp: 'T', form: 'interface', members: ['T get()'] },
  { name: 'Consumer', tp: 'T', form: 'interface', members: ['void accept(T)'] },
  { name: 'BiConsumer', tp: 'T, U', form: 'interface', members: ['void accept(T, U)'] },
  {
    name: 'Function',
    tp: 'T, R',
    form: 'interface',
    members: [
      'R apply(T)',
      'default <V> Function<T, V> andThen(Function<? super R, ? extends V>) = $fn.andThen($0, $1)',
      'default <V> Function<V, R> compose(Function<? super V, ? extends T>) = $fn.andThen($1, $0)',
      'static <T> Function<T, T> identity() = $fn.identity()',
    ],
  },
  { name: 'BiFunction', tp: 'T, U, R', form: 'interface', members: ['R apply(T, U)', 'default <V> BiFunction<T, U, V> andThen(Function<? super R, ? extends V>) = $fn.biAndThen($0, $1)'] },
  { name: 'UnaryOperator', tp: 'T', form: 'interface', impl: ['Function<T, T>'], members: ['static <T> UnaryOperator<T> identity() = $fn.identity()'] },
  { name: 'BinaryOperator', tp: 'T', form: 'interface', impl: ['BiFunction<T, T, T>'], members: [] },
  {
    name: 'Predicate',
    tp: 'T',
    form: 'interface',
    members: [
      'boolean test(T)',
      'default Predicate<T> negate() = $fn.negate($0)',
      'default Predicate<T> and(Predicate<? super T>) = $fn.and($0, $1)',
      'default Predicate<T> or(Predicate<? super T>) = $fn.or($0, $1)',
    ],
  },
  { name: 'BiPredicate', tp: 'T, U', form: 'interface', members: ['boolean test(T, U)'] },
  { name: 'IntFunction', tp: 'R', form: 'interface', members: ['R apply(int)'] },
  { name: 'IntPredicate', form: 'interface', members: ['boolean test(int)'] },
  { name: 'IntUnaryOperator', form: 'interface', members: ['int applyAsInt(int)'] },
  { name: 'IntBinaryOperator', form: 'interface', members: ['int applyAsInt(int, int)'] },
  { name: 'IntConsumer', form: 'interface', members: ['void accept(int)'] },
  { name: 'IntSupplier', form: 'interface', members: ['int getAsInt()'] },
  { name: 'BooleanSupplier', form: 'interface', members: ['boolean getAsBoolean()'] },
  { name: 'ToIntFunction', tp: 'T', form: 'interface', members: ['int applyAsInt(T)'] },
  { name: 'ToLongFunction', tp: 'T', form: 'interface', members: ['long applyAsLong(T)'] },
  { name: 'ToDoubleFunction', tp: 'T', form: 'interface', members: ['double applyAsDouble(T)'] },
  { name: 'ToIntBiFunction', tp: 'T, U', form: 'interface', members: ['int applyAsInt(T, U)'] },
  { name: 'IntToLongFunction', form: 'interface', members: ['long applyAsLong(int)'] },
  { name: 'IntToDoubleFunction', form: 'interface', members: ['double applyAsDouble(int)'] },
  // The small part of streams that interview code uses.
  { name: 'OptionalInt', members: ['int getAsInt()', 'boolean isPresent()', 'boolean isEmpty()', 'int orElse(int)'] },
  { name: 'OptionalDouble', members: ['double getAsDouble()', 'boolean isPresent()', 'boolean isEmpty()', 'double orElse(double)'] },
  { name: 'Optional', tp: 'T', members: ['T get()', 'boolean isPresent()', 'boolean isEmpty()', 'T orElse(T)'] },
  { name: 'Collector', tp: 'T, A, R', form: 'interface', members: [] },
  {
    name: 'Collectors',
    members: [
      'static <T> Collector<T, ?, List<T>> toList() = $Collectors.toList()',
      'static <T> Collector<T, ?, Set<T>> toSet() = $Collectors.toSet()',
      'static Collector<CharSequence, ?, String> joining() = $Collectors.joining("", "", "")',
      'static Collector<CharSequence, ?, String> joining(CharSequence) = $Collectors.joining($cs($1), "", "")',
      'static Collector<CharSequence, ?, String> joining(CharSequence, CharSequence, CharSequence) = $Collectors.joining($cs($1), $cs($2), $cs($3))',
      'static <T> Collector<T, ?, Long> counting() = $Collectors.counting()',
      'static <T, K> Collector<T, ?, Map<K, List<T>>> groupingBy(Function<? super T, ? extends K>) = $Collectors.groupingBy($1, $Collectors.toList())',
      'static <T, K, A, D> Collector<T, ?, Map<K, D>> groupingBy(Function<? super T, ? extends K>, Collector<? super T, A, D>) = $Collectors.groupingBy($1, $2)',
      'static <T, K, U> Collector<T, ?, Map<K, U>> toMap(Function<? super T, ? extends K>, Function<? super T, ? extends U>) = $Collectors.toMap($1, $2, null)',
      'static <T, K, U> Collector<T, ?, Map<K, U>> toMap(Function<? super T, ? extends K>, Function<? super T, ? extends U>, BinaryOperator<U>) = $Collectors.toMap($1, $2, $3)',
    ],
  },
  {
    name: 'IntStream',
    members: [
      'static IntStream range(int, int) = $IntStream.range($1, $2)',
      'static IntStream rangeClosed(int, int) = $IntStream.range($1, $2 + 1)',
      'static IntStream of(int...) = $IntStream.of($1)',
      'int sum()',
      'OptionalInt max()',
      'OptionalInt min()',
      'OptionalDouble average()',
      'long count()',
      'int[] toArray()',
      'Stream<Integer> boxed()',
      'IntStream map(IntUnaryOperator)',
      'IntStream filter(IntPredicate)',
      '<U> Stream<U> mapToObj(IntFunction<? extends U>)',
      'void forEach(IntConsumer)',
      'IntStream sorted()',
      'IntStream distinct()',
      'IntStream limit(long)',
      'IntStream skip(long)',
      'boolean anyMatch(IntPredicate)',
      'boolean allMatch(IntPredicate)',
      'boolean noneMatch(IntPredicate)',
      'int reduce(int, IntBinaryOperator)',
    ],
  },
  {
    name: 'Stream',
    tp: 'T',
    members: [
      'static <T> Stream<T> of(T...) = $Stream.of($1)',
      '<R> Stream<R> map(Function<? super T, ? extends R>)',
      'Stream<T> filter(Predicate<? super T>)',
      'IntStream mapToInt(ToIntFunction<? super T>)',
      'Stream<T> sorted() = sorted0',
      'Stream<T> sorted(Comparator<? super T>)',
      'Stream<T> distinct()',
      'Stream<T> limit(long)',
      'Stream<T> skip(long)',
      'long count()',
      'void forEach(Consumer<? super T>)',
      'Object[] toArray()',
      '<A> A[] toArray(IntFunction<A[]>) = toArrayGen',
      '<R> R collect(Collector<? super T, ?, R>)',
      'List<T> toList()',
      'boolean anyMatch(Predicate<? super T>)',
      'boolean allMatch(Predicate<? super T>)',
      'boolean noneMatch(Predicate<? super T>)',
      'Optional<T> findFirst()',
      'Optional<T> max(Comparator<? super T>)',
      'Optional<T> min(Comparator<? super T>)',
      'T reduce(T, BinaryOperator<T>)',
    ],
  },
  // Exceptions. A learner's class may extend any of these.
  {
    name: 'Throwable',
    js: '$Throwable',
    protocol: true,
    members: [...THROWABLE_CTORS, 'String getMessage()', 'String getLocalizedMessage() = getMessage', 'Throwable getCause()', 'void printStackTrace()', 'String toString()'],
  },
  exception('Exception', 'Throwable'),
  exception('Error', 'Throwable'),
  exception('RuntimeException', 'Exception'),
  exception('IllegalArgumentException', 'RuntimeException'),
  exception('IllegalStateException', 'RuntimeException'),
  exception('NumberFormatException', 'IllegalArgumentException'),
  exception('ArithmeticException', 'RuntimeException'),
  exception('IndexOutOfBoundsException', 'RuntimeException'),
  exception('ArrayIndexOutOfBoundsException', 'IndexOutOfBoundsException'),
  exception('StringIndexOutOfBoundsException', 'IndexOutOfBoundsException'),
  exception('NullPointerException', 'RuntimeException'),
  exception('ClassCastException', 'RuntimeException'),
  exception('NegativeArraySizeException', 'RuntimeException'),
  exception('ArrayStoreException', 'RuntimeException'),
  exception('UnsupportedOperationException', 'RuntimeException'),
  exception('ConcurrentModificationException', 'RuntimeException'),
  exception('NoSuchElementException', 'RuntimeException'),
  exception('InputMismatchException', 'NoSuchElementException'),
  exception('EmptyStackException', 'RuntimeException'),
  exception('CloneNotSupportedException', 'Exception'),
  exception('InterruptedException', 'Exception'),
  exception('StackOverflowError', 'Error'),
  exception('OutOfMemoryError', 'Error'),
  exception('AssertionError', 'Error'),
]

/** A template may use each argument once: used twice, the argument's code would run twice. */
function checkTemplate(owner: string, line: string, spec: string): void {
  const seen = new Set<string>()
  for (const m of spec.matchAll(/\$(\d)/g)) {
    if (m[1] !== '0' && seen.has(m[1])) throw new Error(`internal: ${owner}: "${line}" uses $${m[1]} twice`)
    seen.add(m[1])
  }
}

// #N: the numeric types held in typed arrays. A long[] is a plain array and has its own lines above.
const NUMERIC: PrimName[] = ['int', 'double', 'char', 'short', 'byte']
const ALL_PRIMS: PrimName[] = [...NUMERIC, 'long', 'boolean']

function splitTop(text: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '<') depth++
    else if (c === '>') depth--
    else if (c === ',' && depth === 0) {
      out.push(text.slice(start, i).trim())
      start = i + 1
    }
  }
  const last = text.slice(start).trim()
  if (last) out.push(last)
  return out
}

function build(): Registry {
  const reg = new Registry()
  const scopes = new Map<ClassInfo, Map<string, TVar>>()

  // First every class and its type parameters, so members can name any class.
  for (const d of DECLS) {
    const tvars = new Map<string, TVar>()
    const typeParams: TVar[] = splitTop(d.tp ?? '').map((name) => {
      const v: TVar = { k: 'tvar', name, bound: null }
      tvars.set(name, v)
      return v
    })
    const cls: ClassInfo = {
      name: d.name,
      js: d.js ?? '',
      form: d.form ?? 'class',
      typeParams,
      superclass: null,
      interfaces: [],
      fields: new Map(),
      methods: new Map(),
      ctors: [],
      library: true,
      isAbstract: d.abstract === true || d.form === 'interface',
      protocol: d.protocol === true,
      outer: null,
      isStatic: true,
      decl: null,
      isRecord: false,
    }
    reg.add(cls)
    scopes.set(cls, tvars)
    for (const a of d.alias ?? []) reg.alias(a, cls)
  }

  function resolve(node: TypeNode | TypeArgNode, tvars: Map<string, TVar>[]): Type {
    switch (node.kind) {
      case 'prim':
        if (node.name === 'float') throw new Error('internal: float in the library')
        return PRIMS[node.name]
      case 'array':
        return arrayOf(resolve(node.elem, tvars))
      case 'var':
        throw new Error('internal: var in the library')
      case 'wild':
        return { k: 'wild', bound: node.bound, type: node.type ? resolve(node.type, tvars) : null }
      case 'named': {
        if (node.name === 'any') return STRINGIFY
        for (const scope of tvars) {
          const v = scope.get(node.name)
          if (v) return v
        }
        const cls = reg.get(node.name)
        if (!cls) throw new Error(`internal: the library names an unknown type ${node.name}`)
        return classType(cls, (node.args ?? []).map((a) => resolve(a, tvars)))
      }
    }
  }

  const typeOf = (text: string, tvars: Map<string, TVar>[]): Type => (text === 'void' ? VOID : resolve(parseType(text), tvars))

  const object = reg.need('Object')
  for (const d of DECLS) {
    const cls = reg.need(d.name)
    const classScope = scopes.get(cls) as Map<string, TVar>
    if (d.ext) cls.superclass = typeOf(d.ext, [classScope]) as ClassType
    else if (cls !== object && cls.form === 'class') cls.superclass = classType(object)
    cls.interfaces = (d.impl ?? []).map((t) => typeOf(t, [classScope]) as ClassType)

    const lines: string[] = []
    for (const m of d.members) {
      if (m.includes('#N')) for (const p of NUMERIC) lines.push(m.replace(/#N/g, p))
      else if (m.includes('#A')) for (const p of ALL_PRIMS) lines.push(m.replace(/#A/g, p))
      else lines.push(m)
    }
    const shortName = d.name.replace(/^.*\./, '')
    for (const line of lines) {
      const eq = line.indexOf(' = ')
      const sig = eq === -1 ? line : line.slice(0, eq)
      const spec = eq === -1 ? null : line.slice(eq + 3)
      if (sig.startsWith('const ') || sig.startsWith('field ')) {
        const isConst = sig.startsWith('const ')
        const words = sig.slice(6).trim().split(/\s+/)
        const isStatic = isConst || words[0] === 'static'
        if (words[0] === 'static') words.shift()
        const name = words.pop() as string
        const type = typeOf(words.join(' '), [classScope])
        const field: FieldInfo = { name, owner: cls, type, isStatic, isFinal: true, isPrivate: false, js: spec }
        if (isConst) {
          const text = spec as string
          let value: ConstValue
          if (text.endsWith('n')) value = BigInt(text.slice(0, -1))
          else value = Number(text)
          field.constant = value
        }
        cls.fields.set(name, field)
        continue
      }
      let rest = sig
      let isStatic = false
      let isDefault = false
      for (;;) {
        if (rest.startsWith('static ')) {
          isStatic = true
          rest = rest.slice(7)
        } else if (rest.startsWith('default ')) {
          isDefault = true
          rest = rest.slice(8)
        } else break
      }
      const methodScope = new Map<string, TVar>()
      const typeParams: TVar[] = []
      if (rest.startsWith('<')) {
        let depth = 0
        let end = 0
        for (let i = 0; i < rest.length; i++) {
          if (rest[i] === '<') depth++
          else if (rest[i] === '>' && --depth === 0) {
            end = i
            break
          }
        }
        for (const part of splitTop(rest.slice(1, end))) {
          const v: TVar = { k: 'tvar', name: part.split(/\s+/)[0], bound: null }
          methodScope.set(v.name, v)
          typeParams.push(v)
        }
        rest = rest.slice(end + 1).trim()
      }
      const open = rest.indexOf('(')
      const head = rest.slice(0, open).trim()
      const paramText = rest.slice(open + 1, rest.lastIndexOf(')'))
      const scope = [methodScope, classScope]
      let varargs = false
      const params = splitTop(paramText).map((p) => {
        if (p.endsWith('...')) {
          varargs = true
          return arrayOf(typeOf(p.slice(0, -3).trim(), scope))
        }
        return typeOf(p, scope)
      })
      if (head === 'new') {
        cls.ctors.push({
          name: '<init>',
          owner: cls,
          typeParams: [],
          params,
          varargs,
          ret: VOID,
          isStatic: false,
          isAbstract: false,
          isPrivate: false,
          js: cls.protocol ? { kind: 'method', name: spec as string } : { kind: 'template', text: spec as string },
          decl: null,
        })
        continue
      }
      const cut = head.lastIndexOf(' ')
      const name = head.slice(cut + 1)
      const ret = typeOf(head.slice(0, cut).trim(), scope)
      let js: MethodInfo['js']
      if (spec === null) js = isStatic ? { kind: 'template', text: `$${shortName}.${name}($*)` } : { kind: 'method', name }
      else if (/^[A-Za-z_]\w*$/.test(spec)) js = isStatic ? { kind: 'template', text: `$${shortName}.${spec}($*)` } : { kind: 'method', name: spec }
      else js = { kind: 'template', text: spec }
      if (spec !== null) checkTemplate(d.name, line, spec)
      const method: MethodInfo = {
        name,
        owner: cls,
        typeParams,
        params,
        varargs,
        ret,
        isStatic,
        isAbstract: cls.form === 'interface' && !isStatic && !isDefault,
        isPrivate: false,
        js,
        decl: null,
      }
      const list = cls.methods.get(name)
      if (list) list.push(method)
      else cls.methods.set(name, [method])
    }
  }
  return reg
}

/** Every library class, built once. A compilation layers the learner's classes over it. */
export const library: Registry = build()
