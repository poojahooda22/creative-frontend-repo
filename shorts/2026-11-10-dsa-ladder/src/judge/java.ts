// Builds the Java program that runs a learner's Solution against test inputs, and reads its output.
// The program is plain JDK Java: it reads one JSON array of arguments per line on stdin, calls the
// method, and prints one result line per test. Nothing here touches the network or the disk.
import type { Problem, ValueType } from '../content/types.ts'
import type { RawCase } from './protocol.ts'

/** Lines the judge puts above the learner's code in Solution.java. Compiler and stack-trace line numbers are shifted back by this. */
export const JAVA_PRELUDE = 'import java.util.*;\n'
export const JAVA_PRELUDE_LINES = 1

const JAVA_TYPE: Record<ValueType | 'void', string> = {
  int: 'int',
  long: 'long',
  double: 'double',
  boolean: 'boolean',
  char: 'char',
  String: 'String',
  'int[]': 'int[]',
  'char[]': 'char[]',
  'String[]': 'String[]',
  'int[][]': 'int[][]',
  'char[][]': 'char[][]',
  'List<Integer>': 'List<Integer>',
  'List<String>': 'List<String>',
  'List<List<Integer>>': 'List<List<Integer>>',
  'List<List<String>>': 'List<List<String>>',
  void: 'void',
}

const READER: Record<ValueType, string> = {
  int: 'toInt',
  long: 'toLong',
  double: 'toDouble',
  boolean: 'toBool',
  char: 'toChar',
  String: 'toStr',
  'int[]': 'toIntArr',
  'char[]': 'toCharArr',
  'String[]': 'toStrArr',
  'int[][]': 'toIntMat',
  'char[][]': 'toCharMat',
  'List<Integer>': 'toIntList',
  'List<String>': 'toStrList',
  'List<List<Integer>>': 'toIntListList',
  'List<List<String>>': 'toStrListList',
}

export function javaType(t: ValueType | 'void'): string {
  return JAVA_TYPE[t]
}

/** The method header a learner must keep, e.g. `public int[] twoSum(int[] nums, int target)`. */
export function javaMethodHeader(problem: Problem): string {
  const { name, params, returns } = problem.signature
  return `public ${JAVA_TYPE[returns]} ${name}(${params.map((p) => `${JAVA_TYPE[p.type]} ${p.name}`).join(', ')})`
}

export function javaSolutionFile(code: string): string {
  return JAVA_PRELUDE + code
}

/** One line of JSON per test, in the order the tests run. */
export function javaStdin(argLists: unknown[][]): string {
  return argLists.map((args) => JSON.stringify(args)).join('\n') + '\n'
}

export function javaMainFile(problem: Problem): string {
  const { name, params, returns } = problem.signature
  const answer = problem.answer ?? { from: 'return' }
  const reads = params.map((p, i) => `                ${JAVA_TYPE[p.type]} p${i} = ${READER[p.type]}(a.get(${i}));`).join('\n')
  const argList = params.map((_, i) => `p${i}`).join(', ')
  const call = returns === 'void' ? `sol.${name}(${argList});` : `${JAVA_TYPE[returns]} r = sol.${name}(${argList});`
  let emit: string
  if (answer.from === 'return') emit = 'put(out, r);'
  else if (answer.from === 'arg') emit = `put(out, p${answer.index});`
  else emit = `out.append('['); put(out, r); out.append(','); put(out, p${answer.index}); out.append(']');`
  // Function replacements, so a `$` in generated code is never read as a replacement pattern.
  return MAIN_TEMPLATE.replace('/*READS*/', () => reads)
    .replace('/*CALL*/', () => call)
    .replace('/*EMIT*/', () => emit)
}

const MARK = '\u0001'

/** Reads the result lines the Java program printed. Tests that never reported are left out. */
export function parseJavaOutput(stdout: string): { cases: Map<number, RawCase>; started: number; finished: boolean } {
  const cases = new Map<number, RawCase>()
  let started = -1
  let finished = false
  for (const line of stdout.split('\n')) {
    if (!line.startsWith(MARK)) continue
    const kind = line[1]
    const rest = line.slice(3).trimEnd()
    if (kind === 'S') started = Number(rest)
    else if (kind === 'Z') finished = true
    else if (kind === 'R') {
      const r = JSON.parse(rest) as { i: number; ok: boolean; us: number; out: unknown; log: string }
      cases.set(r.i, {
        state: 'done',
        ok: r.ok,
        out: r.ok ? r.out : undefined,
        error: r.ok ? undefined : String(r.out),
        ms: r.us / 1000,
        // println writes the platform's line ending; on Windows that is CR LF.
        log: r.log.replace(/\r\n/g, '\n').trimEnd(),
      })
    }
  }
  return { cases, started, finished }
}

export interface JavaDiagnostic {
  /** Line in the learner's code, or null when the error is outside it. */
  line: number | null
  message: string
}

/**
 * Turns javac's output into messages with line numbers that match the editor.
 * javac prints `File.java:LINE: error: MESSAGE` followed by the source line and a caret.
 */
export function parseJavacOutput(text: string): JavaDiagnostic[] {
  const out: JavaDiagnostic[] = []
  const lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const m = /^(?:.*[\\/])?(Solution|Main)\.java:(\d+): (error|warning): (.*)$/.exec(lines[i])
    if (!m || m[3] !== 'error') continue
    let message = m[4]
    // Continuation lines such as "  symbol: ..." and "  location: ..." belong to the same error.
    let j = i + 1
    while (j < lines.length && /^\s{2,}(symbol|location|required|found|reason):/.test(lines[j])) {
      message += '\n' + lines[j].trim()
      j++
    }
    if (m[1] === 'Solution') out.push({ line: Number(m[2]) - JAVA_PRELUDE_LINES, message })
    else out.push({ line: null, message })
  }
  return out
}

const MAIN_TEMPLATE = String.raw`import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class Main {
    private static String src;
    private static int pos;

    static Object parse(String s) {
        src = s;
        pos = 0;
        return value();
    }

    private static void ws() {
        while (pos < src.length() && src.charAt(pos) <= ' ') pos++;
    }

    private static Object value() {
        ws();
        char c = src.charAt(pos);
        if (c == '[') {
            pos++;
            ArrayList<Object> list = new ArrayList<>();
            ws();
            if (src.charAt(pos) == ']') {
                pos++;
                return list;
            }
            while (true) {
                list.add(value());
                ws();
                char d = src.charAt(pos++);
                if (d == ']') return list;
            }
        }
        if (c == '"') {
            pos++;
            StringBuilder sb = new StringBuilder();
            while (true) {
                char d = src.charAt(pos++);
                if (d == '"') break;
                if (d != '\\') {
                    sb.append(d);
                    continue;
                }
                char e = src.charAt(pos++);
                switch (e) {
                    case 'n': sb.append('\n'); break;
                    case 't': sb.append('\t'); break;
                    case 'r': sb.append('\r'); break;
                    case 'b': sb.append('\b'); break;
                    case 'f': sb.append('\f'); break;
                    case 'u':
                        sb.append((char) Integer.parseInt(src.substring(pos, pos + 4), 16));
                        pos += 4;
                        break;
                    default: sb.append(e);
                }
            }
            return sb.toString();
        }
        if (c == 't') { pos += 4; return Boolean.TRUE; }
        if (c == 'f') { pos += 5; return Boolean.FALSE; }
        if (c == 'n') { pos += 4; return null; }
        int start = pos;
        boolean real = false;
        while (pos < src.length()) {
            char d = src.charAt(pos);
            if (d == '.' || d == 'e' || d == 'E') real = true;
            else if (!(d == '-' || d == '+' || (d >= '0' && d <= '9'))) break;
            pos++;
        }
        String num = src.substring(start, pos);
        if (real) return Double.valueOf(num);
        return Long.valueOf(num);
    }

    static int toInt(Object o) { return (int) ((Number) o).longValue(); }
    static long toLong(Object o) { return ((Number) o).longValue(); }
    static double toDouble(Object o) { return ((Number) o).doubleValue(); }
    static boolean toBool(Object o) { return (Boolean) o; }
    static char toChar(Object o) { return ((String) o).charAt(0); }
    static String toStr(Object o) { return (String) o; }

    static int[] toIntArr(Object o) {
        List<?> l = (List<?>) o;
        int[] a = new int[l.size()];
        for (int i = 0; i < a.length; i++) a[i] = toInt(l.get(i));
        return a;
    }

    static char[] toCharArr(Object o) {
        List<?> l = (List<?>) o;
        char[] a = new char[l.size()];
        for (int i = 0; i < a.length; i++) a[i] = toChar(l.get(i));
        return a;
    }

    static String[] toStrArr(Object o) {
        List<?> l = (List<?>) o;
        String[] a = new String[l.size()];
        for (int i = 0; i < a.length; i++) a[i] = toStr(l.get(i));
        return a;
    }

    static int[][] toIntMat(Object o) {
        List<?> l = (List<?>) o;
        int[][] a = new int[l.size()][];
        for (int i = 0; i < a.length; i++) a[i] = toIntArr(l.get(i));
        return a;
    }

    static char[][] toCharMat(Object o) {
        List<?> l = (List<?>) o;
        char[][] a = new char[l.size()][];
        for (int i = 0; i < a.length; i++) a[i] = toCharArr(l.get(i));
        return a;
    }

    static List<Integer> toIntList(Object o) {
        List<Integer> out = new ArrayList<>();
        for (Object x : (List<?>) o) out.add(toInt(x));
        return out;
    }

    static List<String> toStrList(Object o) {
        List<String> out = new ArrayList<>();
        for (Object x : (List<?>) o) out.add(toStr(x));
        return out;
    }

    static List<List<Integer>> toIntListList(Object o) {
        List<List<Integer>> out = new ArrayList<>();
        for (Object x : (List<?>) o) out.add(toIntList(x));
        return out;
    }

    static List<List<String>> toStrListList(Object o) {
        List<List<String>> out = new ArrayList<>();
        for (Object x : (List<?>) o) out.add(toStrList(x));
        return out;
    }

    static void quote(StringBuilder sb, String s) {
        sb.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"') sb.append("\\\"");
            else if (c == '\\') sb.append("\\\\");
            else if (c == '\n') sb.append("\\n");
            else if (c == '\r') sb.append("\\r");
            else if (c == '\t') sb.append("\\t");
            else if (c < 0x20 || c > 0x7e) sb.append(String.format("\\u%04x", (int) c));
            else sb.append(c);
        }
        sb.append('"');
    }

    static void put(StringBuilder sb, Object v) {
        if (v == null) {
            sb.append("null");
        } else if (v instanceof Boolean || v instanceof Integer || v instanceof Long || v instanceof Short || v instanceof Byte) {
            sb.append(v.toString());
        } else if (v instanceof Double || v instanceof Float) {
            double d = ((Number) v).doubleValue();
            if (Double.isNaN(d) || Double.isInfinite(d)) quote(sb, String.valueOf(d));
            else sb.append(d);
        } else if (v instanceof Character || v instanceof CharSequence) {
            quote(sb, v.toString());
        } else if (v instanceof int[]) {
            int[] a = (int[]) v;
            sb.append('[');
            for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(','); sb.append(a[i]); }
            sb.append(']');
        } else if (v instanceof long[]) {
            long[] a = (long[]) v;
            sb.append('[');
            for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(','); sb.append(a[i]); }
            sb.append(']');
        } else if (v instanceof double[]) {
            double[] a = (double[]) v;
            sb.append('[');
            for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(','); put(sb, a[i]); }
            sb.append(']');
        } else if (v instanceof boolean[]) {
            boolean[] a = (boolean[]) v;
            sb.append('[');
            for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(','); sb.append(a[i]); }
            sb.append(']');
        } else if (v instanceof char[]) {
            char[] a = (char[]) v;
            sb.append('[');
            for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(','); quote(sb, String.valueOf(a[i])); }
            sb.append(']');
        } else if (v instanceof Object[]) {
            Object[] a = (Object[]) v;
            sb.append('[');
            for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(','); put(sb, a[i]); }
            sb.append(']');
        } else if (v instanceof Collection) {
            sb.append('[');
            boolean first = true;
            for (Object x : (Collection<?>) v) { if (!first) sb.append(','); first = false; put(sb, x); }
            sb.append(']');
        } else {
            quote(sb, v.toString());
        }
    }

    static String describe(Throwable e) {
        StringBuilder sb = new StringBuilder(e.getClass().getSimpleName());
        if (e.getMessage() != null) sb.append(": ").append(e.getMessage());
        int shown = 0;
        for (StackTraceElement el : e.getStackTrace()) {
            if (!"Solution.java".equals(el.getFileName())) continue;
            sb.append("\n  at ").append(el.getMethodName()).append(", line ").append(el.getLineNumber() - ` + JAVA_PRELUDE_LINES + String.raw`);
            if (++shown == 4) break;
        }
        return sb.toString();
    }

    static void runAll(List<String> lines, PrintStream wire) {
        for (int i = 0; i < lines.size(); i++) {
            wire.print("\u0001S " + i + "\n");
            wire.flush();
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            PrintStream cap = new PrintStream(buf, true, StandardCharsets.UTF_8);
            PrintStream oldOut = System.out;
            PrintStream oldErr = System.err;
            System.setOut(cap);
            System.setErr(cap);
            StringBuilder out = new StringBuilder();
            boolean ok = true;
            long ns = 0;
            try {
                List<?> a = (List<?>) parse(lines.get(i));
/*READS*/
                Solution sol = new Solution();
                long t0 = System.nanoTime();
                /*CALL*/
                ns = System.nanoTime() - t0;
                /*EMIT*/
            } catch (Throwable e) {
                ok = false;
                out.setLength(0);
                quote(out, describe(e));
            } finally {
                System.setOut(oldOut);
                System.setErr(oldErr);
            }
            cap.flush();
            String printed = new String(buf.toByteArray(), StandardCharsets.UTF_8);
            if (printed.length() > 4000) printed = printed.substring(0, 4000) + "\n... (output cut)";
            StringBuilder line = new StringBuilder();
            line.append("\u0001R {\"i\":").append(i).append(",\"ok\":").append(ok).append(",\"us\":").append(ns / 1000).append(",\"out\":").append(out).append(",\"log\":");
            quote(line, printed);
            line.append("}\n");
            wire.print(line);
            wire.flush();
        }
        wire.print("\u0001Z\n");
        wire.flush();
    }

    public static void main(String[] argv) throws Exception {
        final PrintStream wire = new PrintStream(new FileOutputStream(FileDescriptor.out), false, StandardCharsets.UTF_8);
        final List<String> lines = new ArrayList<>();
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
        for (String line; (line = in.readLine()) != null; ) if (!line.isEmpty()) lines.add(line);
        // A large stack so a deep but correct recursion is not reported as a crash.
        Thread t = new Thread(null, () -> runAll(lines, wire), "judge", 512L * 1024 * 1024);
        t.start();
        t.join();
        wire.flush();
        System.exit(0);
    }
}
`
