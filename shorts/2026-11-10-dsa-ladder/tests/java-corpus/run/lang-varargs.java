import java.util.*;

public class Main {
    static int sum(int... xs) {
        int s = 0;
        for (int x : xs) s += x;
        return s;
    }

    static String join(String sep, String... parts) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < parts.length; i++) { if (i > 0) sb.append(sep); sb.append(parts[i]); }
        return "[" + sb + "]" + parts.length;
    }

    static int count(Object... os) { return os == null ? -1 : os.length; }

    static String pick(int a) { return "one-int"; }
    static String pick(int a, int b) { return "two-int"; }
    static String pick(int... a) { return "varargs" + a.length; }

    static long maxOf(long first, long... rest) {
        long m = first;
        for (long r : rest) if (r > m) m = r;
        return m;
    }

    static void mutate(int... xs) { if (xs.length > 0) xs[0] = 99; }

    static double avg(double... ds) {
        if (ds.length == 0) return 0;
        double t = 0;
        for (double d : ds) t += d;
        return t / ds.length;
    }

    static String fmt(String label, char... cs) { return label + new String(cs) + cs.length; }

    static int sumList(List<Integer> list, int... extra) {
        int s = sum(extra);
        for (int v : list) s += v;
        return s;
    }

    static int forward(int... xs) { return sum(xs) + sum(xs); }
    static int forward2(int... xs) { return sum(1, xs.length); }

    public static void main(String[] args) {
        System.out.println("zero " + sum());
        System.out.println("one " + sum(5));
        System.out.println("many " + sum(1, 2, 3, 4, 5));
        System.out.println("array " + sum(new int[]{10, 20}));
        int[] arr = {7, 8, 9};
        System.out.println("var-array " + sum(arr));
        System.out.println(join("-"));
        System.out.println(join("-", "a"));
        System.out.println(join("-", "a", "b", "c"));
        System.out.println(join("+", new String[]{"x", "y"}));
        System.out.println("count " + count() + " " + count(1, "a", 2.5) + " " + count((Object[]) null) + " " + count(new Object[]{1, 2}) + " " + count(new int[]{1, 2}));
        System.out.println("pick " + pick(1) + " " + pick(1, 2) + " " + pick() + " " + pick(1, 2, 3) + " " + pick(new int[]{1, 2}));
        System.out.println("maxOf " + maxOf(5) + " " + maxOf(1, 9, 3) + " " + maxOf(-1L, -5L));
        int[] orig = {1, 2, 3};
        mutate(orig);
        System.out.println("mutate " + orig[0]);
        mutate();
        System.out.println("avg " + avg() + " " + avg(1) + " " + avg(1, 2) + " " + avg(1, 2, 4));
        System.out.println(fmt("c:") + " " + fmt("c:", 'a') + " " + fmt("c:", 'a', 'b'));
        System.out.println("list " + sumList(Arrays.asList(1, 2, 3)) + " " + sumList(new ArrayList<Integer>(), 4, 5));
        System.out.println("forward " + forward(1, 2, 3) + " " + forward() + " " + forward2(4, 5, 6));
        System.out.println(String.join("/", "a", "b", "c") + " " + Arrays.asList(1, 2, 3).size() + " " + Arrays.asList("x").size());
        System.out.println(Arrays.toString(Arrays.asList(5, 6).toArray()));
        System.out.println(sum(1, 'a') + " " + sum((byte) 1, (short) 2));
        System.out.println(Math.max(sum(), sum(-1)));
    }
}
