import java.util.*;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> m = new HashMap<>();
        System.out.println("putIfAbsent " + m.putIfAbsent("a", 1) + " " + m.putIfAbsent("a", 2) + " " + m.putIfAbsent("b", 3) + " " + m);
        m.put("n", null);
        System.out.println("putIfAbsent-null-value " + m.putIfAbsent("n", 9) + " " + m.get("n"));
        System.out.println("computeIfAbsent " + m.computeIfAbsent("c", k -> 30) + " " + m.computeIfAbsent("c", k -> 99) + " " + m.computeIfAbsent("d", k -> null) + " " + m.containsKey("d") + " " + m.get("c"));
        System.out.println("computeIfPresent " + m.computeIfPresent("c", (k, v) -> v + 1) + " " + m.computeIfPresent("zz", (k, v) -> 1) + " " + m.computeIfPresent("a", (k, v) -> null) + " " + m.containsKey("a"));
        System.out.println("compute " + m.compute("b", (k, v) -> v == null ? 1 : v * 10) + " " + m.compute("new", (k, v) -> v == null ? 1 : v * 10) + " " + m.compute("new", (k, v) -> v == null ? 1 : v * 10) + " " + m.compute("b", (k, v) -> null) + " " + m.containsKey("b"));
        Map<String, Integer> merge = new HashMap<>();
        System.out.println("merge " + merge.merge("x", 1, Integer::sum) + " " + merge.merge("x", 1, Integer::sum) + " " + merge.merge("x", 5, (old, v) -> old * v) + " " + merge.merge("x", 0, (old, v) -> null) + " " + merge);
        merge.put("y", 4);
        System.out.println("merge-lambda " + merge.merge("y", 3, (a, b) -> a * 100 + b) + " " + merge.merge("y", 3, Math::max) + " " + merge);
        Map<String, Integer> forEachMap = new HashMap<>();
        forEachMap.put("one", 1);
        forEachMap.put("two", 2);
        forEachMap.put("three", 3);
        StringBuilder sb = new StringBuilder();
        forEachMap.forEach((k, v) -> sb.append(k).append('=').append(v).append(';'));
        System.out.println("forEach " + sb);
        forEachMap.replaceAll((k, v) -> v * v + k.length());
        System.out.println("replaceAll " + forEachMap);
        System.out.println("replace " + forEachMap.replace("one", 100) + " " + forEachMap.replace("nope", 1) + " " + forEachMap.replace("two", 7, 8) + " " + forEachMap.replace("two", 4 + 3, 8) + " " + forEachMap);
        for (Map.Entry<String, Integer> e : forEachMap.entrySet()) {
            e.setValue(e.getValue() + 1000);
        }
        System.out.println("setValue " + forEachMap);
        StringBuilder es = new StringBuilder();
        for (Map.Entry<String, Integer> e : forEachMap.entrySet()) es.append(e.getKey()).append(':').append(e.getValue()).append(' ');
        System.out.println("entry-access " + es.toString().trim());
        Map.Entry<String, Integer> first = forEachMap.entrySet().iterator().next();
        System.out.println("entry-toString " + first + " " + first.getKey() + " " + first.getValue() + " " + first.equals(first));
        Iterator<String> it = forEachMap.keySet().iterator();
        while (it.hasNext()) if (it.next().length() == 3) it.remove();
        System.out.println("keySet-iterator-remove " + forEachMap);
        forEachMap.values().remove(1100);
        System.out.println("values-remove " + forEachMap);
        forEachMap.keySet().remove("three");
        System.out.println("keySet-remove " + forEachMap + " " + forEachMap.keySet().remove("absent"));
        forEachMap.entrySet().removeIf(e -> e.getValue() > 0);
        System.out.println("entrySet-removeIf " + forEachMap);
        Map<Character, Integer> counts = new HashMap<>();
        for (char c : "abracadabra".toCharArray()) counts.put(c, counts.getOrDefault(c, 0) + 1);
        System.out.println("char-count-getOrDefault " + counts);
        Map<Character, Integer> counts2 = new HashMap<>();
        for (char c : "abracadabra".toCharArray()) counts2.merge(c, 1, Integer::sum);
        System.out.println("char-count-merge " + counts2 + " " + counts.equals(counts2));
        Map<Character, Integer> counts3 = new HashMap<>();
        for (char c : "abracadabra".toCharArray()) counts3.compute(c, (k, v) -> v == null ? 1 : v + 1);
        System.out.println("char-count-compute " + counts3);
        Map<String, Integer> words = new HashMap<>();
        for (String w : "to be or not to be that is the question to".split(" ")) words.merge(w, 1, Integer::sum);
        System.out.println("word-count " + words);
        String best = null;
        int bestCount = -1;
        for (Map.Entry<String, Integer> e : words.entrySet()) {
            if (e.getValue() > bestCount) {
                best = e.getKey();
                bestCount = e.getValue();
            }
        }
        System.out.println("most-frequent " + best + " " + bestCount);
        Map<Integer, Integer> freq = new HashMap<>();
        for (int x : new int[]{4, 1, 2, 1, 2, 1}) freq.put(x, freq.containsKey(x) ? freq.get(x) + 1 : 1);
        System.out.println("int-freq " + freq);
        Map<Integer, List<String>> group = new HashMap<>();
        for (String w : "one two three four five six".split(" ")) group.computeIfAbsent(w.length(), k -> new ArrayList<>()).add(w);
        System.out.println("group-by-length " + group);
        try {
            Map<String, Integer> cm = new HashMap<>(Map.of("a", 1, "b", 2, "c", 3));
            for (String k : cm.keySet()) cm.put(k + "x", 0);
        } catch (ConcurrentModificationException e) {
            System.out.println("modify-during-iteration ConcurrentModificationException");
        }
    }
}
