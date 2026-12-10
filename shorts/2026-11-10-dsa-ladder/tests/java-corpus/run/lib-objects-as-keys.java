import java.util.*;

class Point {
    final int x;
    final int y;

    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Point)) return false;
        Point p = (Point) o;
        return x == p.x && y == p.y;
    }

    @Override
    public int hashCode() {
        return 31 * x + y;
    }

    @Override
    public String toString() {
        return "(" + x + "," + y + ")";
    }
}

record Cell(int row, int col) {
}

class Version implements Comparable<Version> {
    int major;
    int minor;

    Version(int major, int minor) {
        this.major = major;
        this.minor = minor;
    }

    @Override
    public int compareTo(Version o) {
        if (major != o.major) return Integer.compare(major, o.major);
        return Integer.compare(minor, o.minor);
    }

    @Override
    public String toString() {
        return major + "." + minor;
    }
}

public class Main {
    public static void main(String[] args) {
        Map<Point, String> m = new HashMap<>();
        System.out.println("put " + m.put(new Point(1, 2), "a") + " " + m.put(new Point(1, 2), "b") + " " + m.put(new Point(2, 1), "c") + " " + m.put(new Point(0, 0), "origin") + " " + m.put(new Point(0, 33), "z"));
        System.out.println("size " + m.size() + " get " + m.get(new Point(1, 2)) + " " + m.get(new Point(9, 9)) + " " + m.containsKey(new Point(0, 0)));
        System.out.println("order " + m + " " + m.keySet());
        System.out.println("remove " + m.remove(new Point(2, 1)) + " " + m.remove(new Point(2, 1)) + " " + m.size());
        Set<Point> s = new HashSet<>();
        System.out.println("set-add " + s.add(new Point(3, 4)) + " " + s.add(new Point(3, 4)) + " " + s.add(new Point(4, 3)) + " " + s.size() + " " + s.contains(new Point(4, 3)));
        System.out.println("set-order " + s);
        System.out.println("equals " + new Point(1, 1).equals(new Point(1, 1)) + " " + new Point(1, 1).equals(new Point(1, 2)) + " " + new Point(1, 1).equals(null) + " " + new Point(1, 1).equals("x") + " hash " + new Point(2, 3).hashCode());
        List<Point> pl = new ArrayList<>(List.of(new Point(5, 5), new Point(6, 6)));
        System.out.println("list-lookup " + pl.contains(new Point(6, 6)) + " " + pl.indexOf(new Point(6, 6)) + " " + pl.remove(new Point(5, 5)) + " " + pl);
        Map<Cell, Integer> rm = new HashMap<>();
        rm.put(new Cell(0, 1), 5);
        rm.put(new Cell(0, 1), 6);
        rm.put(new Cell(2, 2), 7);
        System.out.println("record-lookups " + rm.size() + " " + rm.get(new Cell(0, 1)) + " " + rm.get(new Cell(2, 2)) + " " + rm.get(new Cell(1, 1)) + " " + rm.containsKey(new Cell(2, 2)));
        Set<Cell> rs = new HashSet<>();
        rs.add(new Cell(1, 1));
        rs.add(new Cell(1, 1));
        System.out.println("record-set " + rs.size() + " " + rs.contains(new Cell(1, 1)) + " " + new Cell(1, 2).equals(new Cell(1, 2)) + " " + new Cell(3, 4) + " " + new Cell(3, 4).row() + " " + new Cell(3, 4).col());
        TreeMap<Version, String> tm = new TreeMap<>();
        tm.put(new Version(1, 10), "b");
        tm.put(new Version(1, 2), "a");
        tm.put(new Version(2, 0), "c");
        tm.put(new Version(1, 2), "A");
        System.out.println("treemap " + tm + " first " + tm.firstKey() + " floor " + tm.floorKey(new Version(1, 5)) + " ceiling " + tm.ceilingKey(new Version(1, 5)) + " " + tm.get(new Version(2, 0)));
        TreeSet<Version> ts = new TreeSet<>(List.of(new Version(3, 1), new Version(0, 9), new Version(3, 0)));
        System.out.println("treeset " + ts + " " + ts.first() + " " + ts.last() + " " + ts.contains(new Version(3, 0)) + " " + ts.higher(new Version(3, 0)));
        PriorityQueue<Version> pq = new PriorityQueue<>();
        pq.add(new Version(2, 2));
        pq.add(new Version(1, 9));
        pq.add(new Version(2, 1));
        System.out.println("pq " + pq.poll() + " " + pq.poll() + " " + pq.poll() + " " + pq.poll());
        List<Version> vl = new ArrayList<>(List.of(new Version(9, 0), new Version(1, 1), new Version(5, 5)));
        Collections.sort(vl);
        System.out.println("sort " + vl + " max " + Collections.max(vl) + " min " + Collections.min(vl));
        Version[] va = {new Version(2, 0), new Version(1, 0)};
        Arrays.sort(va);
        System.out.println("array-sort " + Arrays.toString(va) + " " + new Version(1, 0).compareTo(new Version(1, 0)));
        System.out.println("Objects.equals " + Objects.equals(null, null) + " " + Objects.equals("a", null) + " " + Objects.equals(null, "a") + " " + Objects.equals(new Point(1, 1), new Point(1, 1)) + " " + Objects.equals(1, 1) + " " + Objects.equals(1, 1L));
        System.out.println("Objects.hash " + Objects.hash(1, 2, 3) + " " + Objects.hash() + " " + Objects.hash("a") + " " + Objects.hash(1, "a", 2.5) + " " + Objects.hash((Object) null) + " " + Objects.hash(true, 'c', 10L));
        System.out.println("Objects.hashCode " + Objects.hashCode(null) + " " + Objects.hashCode("a") + " " + Objects.hashCode(new Point(1, 1)));
        System.out.println("Objects.isNull " + Objects.isNull(null) + " " + Objects.nonNull(null) + " " + Objects.isNull("x") + " " + Objects.requireNonNull("kept"));
        try {
            Objects.requireNonNull(null);
        } catch (NullPointerException e) {
            System.out.println("requireNonNull NullPointerException");
        }
        System.out.println("boxed-hash " + Integer.valueOf(7).hashCode() + " " + Long.valueOf(4294967296L).hashCode() + " " + Double.valueOf(1.5).hashCode() + " " + Boolean.TRUE.hashCode() + " " + Boolean.FALSE.hashCode() + " " + Character.valueOf('a').hashCode() + " " + Long.hashCode(-1L));
    }
}
