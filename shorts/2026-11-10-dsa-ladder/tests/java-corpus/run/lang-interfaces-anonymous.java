import java.util.*;

interface Shape { double area(); String name(); }
interface Visitor { void visit(int v); }
interface Op { int apply(int a, int b); }

class Rect implements Shape {
    double w, h;
    Rect(double w, double h) { this.w = w; this.h = h; }
    public double area() { return w * h; }
    public String name() { return "rect"; }
}

class Circle implements Shape {
    int r;
    Circle(int r) { this.r = r; }
    public double area() { return 3 * r * r; }
    public String name() { return "circle"; }
}

class Add implements Op { public int apply(int a, int b) { return a + b; } }
class Mul implements Op { public int apply(int a, int b) { return a * b; } }

public class Main {
    int base = 100;
    static int sbase = 1000;

    Op makeOp(final int bonus) {
        return new Op() {
            int calls = 0;
            public int apply(int a, int b) { calls++; return a + b + bonus + base + calls; }
        };
    }

    public static void main(String[] args) {
        Shape[] shapes = {new Rect(2, 3.5), new Circle(2), new Rect(1, 1)};
        for (Shape s : shapes) System.out.println(s.name() + " " + s.area());
        Op[] ops = {new Add(), new Mul(), new Op() { public int apply(int a, int b) { return a - b; } }};
        for (Op o : ops) System.out.println("op " + o.apply(6, 3));
        Map<String, Op> table = new LinkedHashMap<>();
        table.put("add", new Add());
        table.put("mul", new Mul());
        table.put("max", new Op() { public int apply(int a, int b) { return a > b ? a : b; } });
        for (Map.Entry<String, Op> e : table.entrySet()) System.out.println(e.getKey() + " " + e.getValue().apply(4, 9));
        int local = 7;
        final int[] box = {0};
        Visitor v = new Visitor() {
            public void visit(int x) { box[0] += x * local; }
        };
        for (int i = 1; i <= 3; i++) v.visit(i);
        System.out.println("visited " + box[0]);
        Main m = new Main();
        Op o1 = m.makeOp(5);
        System.out.println(o1.apply(1, 1) + " " + o1.apply(1, 1));
        m.base = 200;
        System.out.println(o1.apply(1, 1));
        Op o2 = m.makeOp(0);
        System.out.println(o2.apply(0, 0));
        Comparator<String> byLen = new Comparator<String>() {
            public int compare(String a, String b) {
                if (a.length() != b.length()) return a.length() - b.length();
                return a.compareTo(b);
            }
        };
        List<String> words = new ArrayList<>(Arrays.asList("pear", "fig", "apple", "kiwi", "date", "banana"));
        Collections.sort(words, byLen);
        System.out.println(words);
        words.sort(new Comparator<String>() {
            public int compare(String a, String b) { return b.compareTo(a); }
        });
        System.out.println(words);
        TreeSet<String> ts = new TreeSet<>(byLen);
        ts.addAll(words);
        System.out.println(ts.first() + " " + ts.last());
        PriorityQueue<int[]> pq = new PriorityQueue<>(new Comparator<int[]>() {
            public int compare(int[] a, int[] b) { return a[1] != b[1] ? Integer.compare(a[1], b[1]) : Integer.compare(b[0], a[0]); }
        });
        pq.add(new int[]{1, 5}); pq.add(new int[]{2, 3}); pq.add(new int[]{3, 3}); pq.add(new int[]{4, 9});
        StringBuilder sb = new StringBuilder();
        while (!pq.isEmpty()) { int[] t = pq.poll(); sb.append(t[0]).append(':').append(t[1]).append(' '); }
        System.out.println(sb.toString().trim());
        Runnable r = new Runnable() {
            int n = 0;
            public void run() { n++; sbase += n; System.out.println("run " + n + " " + sbase); }
        };
        r.run(); r.run();
        Object anon = new Object() { public String toString() { return "anon-object"; } };
        System.out.println(anon);
        Shape sh = new Shape() {
            public double area() { return 42; }
            public String name() { return "custom"; }
        };
        System.out.println(sh.name() + sh.area() + " " + (sh instanceof Shape));
        List<Shape> list = new ArrayList<>(Arrays.asList(shapes));
        list.add(sh);
        double total = 0;
        for (Shape s : list) total += s.area();
        System.out.println("total " + total);
    }
}
