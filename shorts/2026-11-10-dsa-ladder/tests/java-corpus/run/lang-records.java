import java.util.*;

record P(int x, int y) {
    int dist() { return Math.abs(x) + Math.abs(y); }
    P plus(P o) { return new P(x + o.x, y + o.y); }
    static P origin() { return new P(0, 0); }
}

record Named(String name, double score, boolean ok) {}

record Pair(Object a, Object b) {}

record Range(int lo, int hi) {
    int len() { return hi - lo; }
    boolean valid() { return lo <= hi; }
}

record Cell(char c, long v) {}

public class Main {
    public static void main(String[] args) {
        P p = new P(3, -4);
        System.out.println(p + " " + p.x() + " " + p.y() + " " + p.dist());
        P q = new P(3, -4);
        System.out.println("equals " + p.equals(q) + " " + p.equals(new P(3, 4)) + " " + (p == q) + " " + p.equals(null) + " " + p.equals("P"));
        System.out.println("hash-eq " + (p.hashCode() == q.hashCode()));
        System.out.println("plus " + p.plus(q) + " " + P.origin() + " " + p.plus(P.origin()).equals(p));
        Named n = new Named("ann", 9.5, true);
        System.out.println(n + " " + n.name() + " " + n.score() + " " + n.ok());
        System.out.println(new Named(null, 1e10, false));
        System.out.println(new Pair(1, "x") + " " + new Pair(null, new P(1, 2)) + " " + new Pair(2.0, 'c'));
        System.out.println(new Cell('z', Long.MAX_VALUE) + " " + new Cell('a', -1).equals(new Cell('a', -1)));
        List<P> list = new ArrayList<>();
        list.add(new P(2, 2)); list.add(new P(1, 5)); list.add(new P(2, 1)); list.add(new P(1, 5));
        System.out.println(list);
        System.out.println("contains " + list.contains(new P(2, 1)) + " " + list.indexOf(new P(1, 5)) + " " + list.lastIndexOf(new P(1, 5)) + " " + list.contains(new P(9, 9)));
        list.sort((a, b) -> a.x() != b.x() ? Integer.compare(a.x(), b.x()) : Integer.compare(a.y(), b.y()));
        System.out.println("sorted " + list);
        list.remove(new P(1, 5));
        System.out.println("removed " + list);
        Set<P> set = new HashSet<>(list);
        set.add(new P(2, 2));
        System.out.println("set " + set.size());
        Map<P, String> map = new HashMap<>();
        map.put(new P(0, 1), "up");
        map.put(new P(0, 1), "UP");
        System.out.println("map " + map.size() + " " + map.get(new P(0, 1)) + " " + map.get(new P(1, 0)));
        Map<String, P> byName = new TreeMap<>();
        byName.put("b", new P(2, 0)); byName.put("a", new P(1, 0));
        System.out.println(byName);
        P[] arr = {new P(1, 1), new P(2, 2)};
        int s = 0;
        for (P e : arr) s += e.x() * e.y();
        System.out.println("arr " + s + " " + arr.length);
        Range r = new Range(2, 9);
        System.out.println(r + " " + r.len());
        System.out.println(new Range(5, 1).valid() + " " + new Range(5, 1).len());
        P[][] grid = new P[2][2];
        grid[1][1] = new P(7, 7);
        System.out.println(grid[0][0] + " " + grid[1][1]);
        var v = new P(-1, -1);
        System.out.println(v.dist() + " " + v);
        P a = new P(Integer.MAX_VALUE, 1);
        System.out.println(a.plus(new P(1, 0)) + " " + a.plus(a).dist());
        System.out.println(new P(1, 2).toString().length());
    }
}
