import java.util.*;

public class Main {
    static int counter = 0;
    static StringBuilder log = new StringBuilder();

    static int v(String name, int value) { log.append(name).append(' '); return value; }
    static int next() { return ++counter; }
    static int[] arr(String name, int[] a) { log.append(name).append(' '); return a; }
    static void flush(String label) { System.out.println(label + " " + log.toString().trim()); log.setLength(0); }
    static int sum3(int a, int b, int c) { return a * 100 + b * 10 + c; }

    int f = 1;
    Main self(String n) { log.append(n).append(' '); return this; }

    public static void main(String[] args) {
        int r = v("a", 1) + v("b", 2) * v("c", 3);
        System.out.println("expr " + r);
        flush("order1");
        r = v("a", 1) - v("b", 2) - v("c", 3);
        System.out.println("minus " + r);
        flush("order2");
        System.out.println("args " + sum3(next(), next(), next()));
        counter = 0;
        System.out.println("args2 " + sum3(counter++, counter++, counter));
        int[] a = new int[5];
        int i = 0;
        a[i++] = i++ + i++;
        System.out.println("arr " + Arrays.toString(a) + " i=" + i);
        i = 0;
        a[i] = i = 2;
        System.out.println("arr2 " + Arrays.toString(a) + " i=" + i);
        int[] x = {1, 2, 3, 4, 5};
        i = 1;
        x[i++] += x[i++] * 10;
        System.out.println("compound " + Arrays.toString(x) + " i=" + i);
        int[] p = {0, 0, 0}, q = {0, 0, 0};
        arr("p", p)[v("i", 1)] = v("rhs", 5);
        flush("assign-order");
        arr("p", p)[v("i", 1)] += v("rhs", 5);
        flush("compound-order");
        System.out.println("p " + Arrays.toString(p));
        boolean b = v("l", 0) > 0 && v("r", 1) > 0;
        flush("short-circuit");
        b = v("l", 1) > 0 || v("r", 1) > 0;
        flush("short-circuit2");
        int t = v("c", 1) > 0 ? v("then", 10) : v("else", 20);
        flush("ternary");
        System.out.println("t " + t);
        int y = 10;
        int z = y + (y = 20) + y;
        System.out.println("assign-in-expr " + z + " " + y);
        y = 10;
        z = y++ + y++ * y++;
        System.out.println("post-chain " + z + " " + y);
        y = 5;
        y = y + y++ + y;
        System.out.println("y+y++ " + y);
        y = 5;
        y += y++ + ++y;
        System.out.println("y+=y+++++y " + y);
        String s = "s" + next() + next() + counter;
        System.out.println(s);
        new Main().self("m1").self("m2").f++;
        flush("chain");
        Main obj = null;
        try {
            obj.f = v("rhs", 1);
        } catch (NullPointerException e) {
            flush("npe-rhs-first?");
            System.out.println("npe caught");
        }
        try {
            int[] nul = null;
            nul[v("idx", 0)] = v("rhs", 1);
        } catch (NullPointerException e) {
            flush("npe-arr");
        }
        try {
            int[] small = new int[1];
            small[v("idx", 3)] = v("rhs", 1);
        } catch (ArrayIndexOutOfBoundsException e) {
            flush("aioobe-order");
        }
        try {
            int zero = 0;
            int bad = v("num", 1) / v("den", zero);
        } catch (ArithmeticException e) {
            flush("div-order");
        }
        List<Integer> list = new ArrayList<>();
        list.add(next()); list.add(next() * 10);
        System.out.println("list " + list);
        System.out.println("cond " + (v("a", 1) == v("b", 1)) + " " + (v("c", 2) < v("d", 1)));
        flush("cmp");
        long lg = v("a", 1) + (long) v("b", 2) * v("c", 3);
        flush("long");
        System.out.println("lg " + lg);
        int k = 0;
        k = k++ + ++k;
        System.out.println("k " + k);
        int[] w = {0, 0};
        int j = 0;
        w[j] = j + 1;
        w[j + 1] = j++;
        System.out.println("w " + Arrays.toString(w) + " j=" + j);
    }
}
