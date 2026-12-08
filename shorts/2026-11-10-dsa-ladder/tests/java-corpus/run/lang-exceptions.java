import java.util.*;

class AppException extends Exception {
    int code;
    AppException(String msg, int code) { super(msg); this.code = code; }
}

class BadState extends RuntimeException {
    BadState(String msg) { super(msg); }
}

public class Main {
    static StringBuilder trace = new StringBuilder();

    static int finallyReturn() {
        try { return 1; } finally { trace.append("fin "); }
    }

    static int finallyOverride() {
        try { throw new RuntimeException("x"); } finally { return 2; }
    }

    static int modifyInFinally() {
        int x = 1;
        try { return x; } finally { x = 50; }
    }

    static void thrower(int mode) throws AppException {
        if (mode == 1) throw new AppException("app failure", 42);
        if (mode == 2) throw new BadState("bad state");
        if (mode == 3) throw new IllegalArgumentException("illegal arg");
    }

    static String run(int mode) {
        StringBuilder sb = new StringBuilder();
        try {
            sb.append("try ");
            thrower(mode);
            sb.append("after ");
        } catch (AppException e) {
            sb.append("app:").append(e.getMessage()).append(e.code).append(' ');
        } catch (BadState e) {
            sb.append("bad:").append(e.getMessage()).append(' ');
        } catch (RuntimeException e) {
            sb.append("rt:").append(e.getMessage()).append(' ');
        } finally {
            sb.append("finally");
        }
        return sb.toString();
    }

    static int depth(int n) {
        try {
            if (n == 0) throw new BadState("bottom");
            return depth(n - 1) + 1;
        } finally {
            trace.append(n);
        }
    }

    public static void main(String[] args) {
        for (int m = 0; m <= 3; m++) System.out.println("run" + m + " " + run(m));
        System.out.println(finallyReturn() + " " + trace);
        System.out.println(finallyOverride() + " " + modifyInFinally());
        try { System.out.println(1 / (args.length)); } catch (ArithmeticException e) { System.out.println("arith " + e.getMessage()); }
        try { int[] a = new int[3]; a[3] = 1; } catch (ArrayIndexOutOfBoundsException e) { System.out.println("aioobe " + e.getMessage()); }
        try { "abc".charAt(5); } catch (StringIndexOutOfBoundsException e) { System.out.println("sioobe caught"); }
        try { "abc".substring(2, 1); } catch (StringIndexOutOfBoundsException e) { System.out.println("substring " + e.getMessage()); }
        try { Integer.parseInt("12x"); } catch (NumberFormatException e) { System.out.println("nfe " + e.getMessage()); }
        try { Integer.parseInt(""); } catch (NumberFormatException e) { System.out.println("nfe " + e.getMessage()); }
        try { Long.parseLong("99999999999999999999"); } catch (NumberFormatException e) { System.out.println("nfe " + e.getMessage()); }
        try { String s = null; s.length(); } catch (NullPointerException e) { System.out.println("npe"); }
        try { Object o = "s"; Integer i = (Integer) o; } catch (ClassCastException e) { System.out.println("cce"); }
        try { new ArrayList<Integer>().get(0); } catch (IndexOutOfBoundsException e) { System.out.println("ioobe " + e.getMessage()); }
        try { new ArrayDeque<Integer>().pop(); } catch (NoSuchElementException e) { System.out.println("nsee"); }
        try { List<Integer> l = Arrays.asList(1, 2); for (Integer x : new ArrayList<>(l)) { } Iterator<Integer> it = new ArrayList<Integer>().iterator(); it.next(); } catch (NoSuchElementException e) { System.out.println("nsee2"); }
        try { throw new Exception("checked"); } catch (Exception e) { System.out.println("exc " + e.getMessage()); }
        try {
            try { throw new BadState("inner"); }
            finally { System.out.println("inner finally"); }
        } catch (BadState e) { System.out.println("outer caught " + e.getMessage()); }
        try {
            try { throw new BadState("first"); }
            catch (BadState e) { throw new IllegalStateException("wrapped " + e.getMessage()); }
        } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
        try {
            try { throw new BadState("again"); }
            catch (BadState e) { System.out.println("log " + e.getMessage()); throw e; }
            finally { System.out.println("cleanup"); }
        } catch (RuntimeException e) { System.out.println("rethrown " + e.getMessage()); }
        trace.setLength(0);
        try { depth(3); } catch (BadState e) { System.out.println("unwound " + trace + " " + e.getMessage()); }
        int attempts = 0;
        while (true) {
            try { attempts++; if (attempts < 3) throw new BadState("retry"); break; }
            catch (BadState e) { System.out.println("attempt " + attempts); }
            finally { System.out.println("fin " + attempts); }
        }
        for (int i = 0; i < 3; i++) {
            try { if (i == 1) continue; System.out.println("body " + i); }
            finally { System.out.println("loop-fin " + i); }
        }
        try { throw new AppException("multi", 7); } catch (AppException | RuntimeException e) { System.out.println("multi-catch " + e.getMessage()); }
        Exception ex = new BadState("poly");
        System.out.println((ex instanceof RuntimeException) + " " + (ex instanceof AppException) + " " + ex.getMessage());
        try { throw new UnsupportedOperationException("unsupported"); } catch (RuntimeException e) { System.out.println(e.getMessage()); }
        System.out.println("done");
    }
}
