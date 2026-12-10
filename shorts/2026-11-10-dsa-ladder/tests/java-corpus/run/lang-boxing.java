import java.util.*;

public class Main {
    static int unbox(Integer i) { return i + 1; }
    static Object asObj(Object o) { return o; }
    static String kind(Object o) {
        if (o instanceof Integer) return "Integer";
        if (o instanceof Long) return "Long";
        if (o instanceof Double) return "Double";
        if (o instanceof Character) return "Character";
        if (o instanceof Boolean) return "Boolean";
        if (o instanceof String) return "String";
        return "other";
    }

    public static void main(String[] args) {
        Integer a = 1000, b = 1000;
        System.out.println("equals " + a.equals(b) + " " + (a.intValue() == b.intValue()) + " " + (a == 1000) + " " + a.compareTo(b) + " " + a.compareTo(999) + " " + Integer.valueOf(5).compareTo(9));
        Integer i = 5;
        Long l = 5L;
        System.out.println("int-vs-long " + i.equals(l) + " " + l.equals(5L) + " " + l.equals(5) + " " + (i.longValue() == l) + " " + new Object().equals(null));
        Double d = 2.5;
        Character c = 'x';
        Boolean t = true;
        System.out.println(kind(i) + kind(l) + kind(d) + kind(c) + kind(t) + kind("s") + kind(1) + kind(1L) + kind(1.0) + kind('c') + kind(false));
        System.out.println("arith " + (i + l) + " " + (i + d) + " " + (c + 1) + " " + (i / 2) + " " + (i / 2.0) + " " + (l * i) + " " + (d * 2) + " " + (i % 3));
        i++;
        i += 10;
        l = l + 1;
        d /= 2;
        c++;
        System.out.println("updated " + i + " " + l + " " + d + " " + c);
        System.out.println("conv " + i.intValue() + " " + i.longValue() + " " + i.doubleValue() + " " + d.intValue() + " " + l.intValue() + " " + c.charValue() + " " + t.booleanValue());
        System.out.println("methods " + i.hashCode() + " " + l.hashCode() + " " + c.hashCode() + " " + t.hashCode() + " " + Integer.valueOf(-1).hashCode() + " " + Long.valueOf(1L << 32).hashCode() + " " + Boolean.FALSE.hashCode());
        System.out.println("str " + i.toString() + l.toString() + d.toString() + c.toString() + t.toString() + " " + Integer.toString(7) + Double.valueOf(3).toString());
        List<Integer> list = new ArrayList<>(Arrays.asList(10, 20, 30, 40, 3, 2, 1));
        list.remove(1);
        System.out.println("remove(int) " + list);
        list.remove(Integer.valueOf(3));
        System.out.println("remove(Integer) " + list);
        list.remove((Integer) 40);
        System.out.println("remove(cast) " + list + " " + list.indexOf(30) + " " + list.contains(2) + " " + list.indexOf(99));
        int idx = 0;
        list.remove(idx);
        System.out.println("after " + list);
        Map<Long, String> m = new HashMap<>();
        m.put(1L, "one"); m.put(2L, "two");
        System.out.println("map " + m.get(1L) + " " + m.get(1) + " " + m.containsKey(2L) + " " + m.containsKey(2) + " " + m.get((long) 2));
        int key = 2;
        System.out.println(m.get((long) key) + " " + m.containsKey((long) key));
        Map<Integer, Integer> counts = new HashMap<>();
        int[] data = {1, 2, 1, 3, 1, 2};
        for (int x : data) counts.put(x, counts.getOrDefault(x, 0) + 1);
        System.out.println("counts " + counts + " " + counts.get(1) + " " + counts.get(7));
        counts.put(1, counts.get(1) + 100);
        System.out.println(counts.get(1));
        Map<Character, Boolean> seen = new TreeMap<>();
        for (char ch : "hello".toCharArray()) seen.put(ch, seen.containsKey(ch));
        System.out.println(seen);
        Integer nul = null;
        System.out.println("null " + nul + " " + (nul == null) + " " + (nul != null));
        try { int bad = nul; } catch (NullPointerException e) { System.out.println("unbox npe"); }
        try { System.out.println(unbox(nul)); } catch (NullPointerException e) { System.out.println("unbox npe 2"); }
        System.out.println("passing " + unbox(4) + " " + unbox(Integer.valueOf(8)));
        Object o = 7;
        Object o2 = 7L;
        Object o3 = 'a';
        System.out.println(o + " " + o2 + " " + o3 + " " + o.equals(7) + " " + o.equals(7L) + " " + o2.equals(7L) + " " + o3.equals('a') + " " + asObj(2.0));
        long total = 0;
        List<Long> longs = new ArrayList<>();
        for (int k = 0; k < 4; k++) longs.add((long) k * 1_000_000_000L);
        for (long v : longs) total += v;
        System.out.println("longs " + longs + " " + total);
        List<Double> ds = new ArrayList<>();
        ds.add(1.0); ds.add(2.5);
        double dsum = 0;
        for (double v : ds) dsum += v;
        System.out.println("doubles " + ds + " " + dsum);
        List<Character> chars = new ArrayList<>();
        for (char ch = 'a'; ch < 'd'; ch++) chars.add(ch);
        System.out.println("chars " + chars + " " + (chars.get(0) + 1) + " " + (char) (chars.get(1) + 1));
        int sum = 0;
        for (Integer v : Arrays.asList(1, 2, 3)) sum += v;
        System.out.println("sum " + sum);
        System.out.println("max " + Integer.MAX_VALUE + " " + (Integer.valueOf(Integer.MAX_VALUE) + 1) + " " + Long.valueOf(Long.MAX_VALUE).equals(Long.MAX_VALUE));
        System.out.println("cmp " + Integer.compare(3, 5) + " " + Long.compare(5, 3) + " " + Character.compare('a', 'c') + " " + Double.compare(1.0, 1.0) + " " + Boolean.compare(false, true) + " " + "b".compareTo("a"));
        System.out.println("ternary-unbox " + (true ? i : d));
    }
}
