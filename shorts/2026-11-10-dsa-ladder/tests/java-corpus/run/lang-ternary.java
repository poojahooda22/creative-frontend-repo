import java.util.*;

public class Main {
    static String show(Object o) { return "obj:" + o; }
    static String show(int o) { return "int:" + o; }
    static Integer maybe(boolean b) { return b ? 5 : null; }
    static int sign(int n) { return n > 0 ? 1 : n < 0 ? -1 : 0; }
    static String classify(int n) { return n < 10 ? "small" : n < 100 ? "medium" : n < 1000 ? "large" : "huge"; }

    public static void main(String[] args) {
        for (int n : new int[]{-5, 0, 5}) System.out.println("sign " + n + " " + sign(n));
        for (int n : new int[]{3, 30, 300, 3000}) System.out.println("class " + classify(n));
        boolean t = true, f = false;
        int i = 7;
        char c = 'a';
        System.out.println("int-char " + (t ? i : c));
        System.out.println("int-char2 " + (t ? 1 : c));
        System.out.println("int-char3 " + (f ? 1 : c));
        System.out.println("char-char " + (t ? c : 'b'));
        System.out.println("char-int-var " + (t ? c : i));
        System.out.println("int-double " + (t ? 1 : 2.0));
        System.out.println("int-double2 " + (f ? 1 : 2.0));
        System.out.println("int-long " + (t ? 1 : 2L));
        System.out.println("long-double " + (t ? 1L : 2.0));
        System.out.println("int-char-neg " + (t ? 1 : 'x') + (t ? -1 : 'x'));
        System.out.println("byte-int " + (t ? (byte) 5 : 300));
        Integer boxed = 10;
        System.out.println("int-Integer " + (t ? i : boxed));
        Integer nul = null;
        Integer res = t ? nul : Integer.valueOf(0);
        System.out.println("Integer-null " + res);
        System.out.println("maybe " + maybe(true) + " " + maybe(false));
        Integer m = maybe(false);
        System.out.println("m==null " + (m == null));
        int dflt = m != null ? m : -1;
        System.out.println("dflt " + dflt);
        String s = null;
        System.out.println("str-null " + (s == null ? "none" : s) + " " + (t ? s : "x") + " " + (f ? "y" : s));
        String name = t ? "yes" : null;
        System.out.println("name " + name);
        System.out.println("overload " + show(t ? 1 : 2) + " " + show(t ? "a" : "b") + " " + show(t ? 1 : "b"));
        Object o = t ? 1 : "s";
        Object o2 = t ? 1 : 2.0;
        System.out.println("obj " + o + " " + o2);
        System.out.println("nested " + (t ? f ? "tf" : "tt" : f ? "ft" : "ff"));
        System.out.println("nested2 " + (f ? 1 : t ? 2 : 3));
        int x = 5;
        x = t ? x + 1 : x - 1;
        System.out.println("x " + x);
        int y = x > 3 ? x++ : x--;
        System.out.println("y " + y + " x " + x);
        System.out.println("lazy " + (t ? "ok" : (1 / (x - x)) + ""));
        int[] arr = {10, 20};
        int idx = 5;
        System.out.println("guard " + (idx < arr.length ? arr[idx] : -1));
        System.out.println("assoc " + (t ? 1 : f ? 2 : 3) + " " + (f ? 1 : f ? 2 : 3));
        System.out.println("cond-cmp " + ((x > 3 ? 10 : 20) > 15));
        long big = t ? Integer.MAX_VALUE : 0L;
        System.out.println("big " + (big + 1));
        double d = t ? 1 : 0;
        System.out.println("to-double " + d);
        List<Integer> list = new ArrayList<>();
        list.add(t ? 1 : 2);
        list.add(f ? 1 : 2);
        System.out.println("list " + list);
        System.out.println("max " + (3 > 2 ? 3 : 2) + " " + (-0.0 < 0.0 ? "lt" : "ge"));
    }
}
