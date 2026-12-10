import java.util.*;

public class Main {
    static void dump(String label, Map<?, ?> m) {
        System.out.println(label + " keys=" + m.keySet() + " values=" + m.values());
        System.out.println(label + " entries=" + m.entrySet() + " map=" + m);
    }

    public static void main(String[] args) {
        Map<Integer, String> small = new HashMap<>();
        for (int i : new int[]{5, 3, 9, 1, 7}) small.put(i, "v" + i);
        dump("small", small);
        Map<Integer, String> large = new HashMap<>();
        for (int i : new int[]{1000, 100000, 17, 65536, 2147483647, 123456}) large.put(i, "v" + i);
        dump("large", large);
        Map<Integer, String> neg = new HashMap<>();
        for (int i : new int[]{-1, -16, 5, -100, 0, -2147483648}) neg.put(i, "n");
        dump("negative", neg);
        Map<Integer, String> collide = new HashMap<>();
        for (int i : new int[]{48, 16, 32, 0, 64, 1, 17}) collide.put(i, "c" + i);
        dump("collide", collide);
        Map<String, Integer> str = new HashMap<>();
        for (String s : "banana apple cherry date elderberry fig grape".split(" ")) str.put(s, s.length());
        dump("strings", str);
        Map<String, Integer> shortStr = new HashMap<>();
        for (String s : new String[]{"a", "b", "c", "aa", "ab", "ba", "Aa", "BB", "z", ""}) shortStr.put(s, s.length());
        dump("short-strings", shortStr);
        Map<Character, Integer> ch = new HashMap<>();
        for (char c : "hello world".toCharArray()) ch.merge(c, 1, Integer::sum);
        dump("chars", ch);
        Map<Long, Integer> longs = new HashMap<>();
        for (long l : new long[]{1L, 4294967296L, -1L, 100L, 4294967297L}) longs.put(l, 0);
        dump("longs", longs);
        Map<Integer, Integer> rem = new HashMap<>();
        for (int i = 0; i < 20; i++) rem.put(i * 3, i);
        for (int i = 0; i < 20; i += 2) rem.remove(i * 3);
        dump("after-removals", rem);
        for (int n : new int[]{12, 13, 24, 25, 48, 49, 100}) {
            Map<Integer, Integer> g = new HashMap<>();
            for (int i = 0; i < n; i++) g.put((i * 37) % 1009, i);
            StringBuilder sb = new StringBuilder();
            int shown = 0;
            for (int k : g.keySet()) {
                if (shown++ >= 30) break;
                sb.append(k).append(' ');
            }
            System.out.println("grow-" + n + " size=" + g.size() + " first30=" + sb.toString().trim());
        }
        Map<Integer, Integer> seq = new HashMap<>();
        for (int i = 100; i > 0; i--) seq.put(i, i);
        StringBuilder sq = new StringBuilder();
        for (int k : seq.keySet()) sq.append(k).append(' ');
        System.out.println("seq-100 " + sq.toString().trim());
        Set<Integer> hs = new HashSet<>();
        for (int i : new int[]{50, 3, 18, 34, 2, 66, 1, 17, 33, 100, -7}) hs.add(i);
        System.out.println("hashset-ints " + hs);
        Set<Integer> hsGrow = new HashSet<>();
        for (int i = 0; i < 30; i++) hsGrow.add(i * 11 % 97);
        System.out.println("hashset-grow " + hsGrow);
        Set<String> hss = new HashSet<>(List.of("one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen"));
        System.out.println("hashset-strings " + hss);
        Set<String> hss2 = new HashSet<>();
        for (String w : "the quick brown fox jumps over the lazy dog".split(" ")) hss2.add(w);
        System.out.println("hashset-words " + hss2);
        Set<Character> hsc = new HashSet<>();
        for (char c : "programming".toCharArray()) hsc.add(c);
        System.out.println("hashset-chars " + hsc);
        Set<List<Integer>> lists = new HashSet<>();
        lists.add(List.of(1, 2));
        lists.add(List.of(2, 1));
        lists.add(List.of(3));
        lists.add(Arrays.asList(1, 2));
        lists.add(new ArrayList<>());
        System.out.println("hashset-lists " + lists);
        Map<List<Integer>, String> lm = new HashMap<>();
        lm.put(List.of(0, 0), "origin");
        lm.put(List.of(1, 0), "east");
        lm.put(List.of(0, 1), "north");
        System.out.println("map-list-keys " + lm);
        Set<Boolean> hb = new HashSet<>(List.of(true, false));
        System.out.println("hashset-bools " + hb);
        Set<Double> hd = new HashSet<>(List.of(0.5, 1.0, 2.5, -1.0));
        System.out.println("hashset-doubles " + hd);
    }
}
