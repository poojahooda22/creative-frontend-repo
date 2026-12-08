import java.util.*;

public class Main {
    public static void main(String[] args) {
        Map<String, List<Integer>> byName = new HashMap<>();
        String[] keys = {"b", "a", "b", "c", "a", "b"};
        for (int i = 0; i < keys.length; i++) byName.computeIfAbsent(keys[i], k -> new ArrayList<>()).add(i);
        System.out.println("computeIfAbsent-list " + byName);
        byName.get("b").remove(Integer.valueOf(2));
        byName.get("a").add(0, 99);
        System.out.println("modified " + byName + " " + byName.get("zzz"));
        System.out.println("getOrDefault-list " + byName.getOrDefault("zzz", new ArrayList<>()) + " " + byName.getOrDefault("c", new ArrayList<>()).size());
        Map<Integer, Map<String, Integer>> deep = new TreeMap<>();
        deep.computeIfAbsent(2, k -> new TreeMap<>()).put("x", 1);
        deep.computeIfAbsent(1, k -> new TreeMap<>()).put("y", 2);
        deep.computeIfAbsent(2, k -> new TreeMap<>()).merge("x", 10, Integer::sum);
        deep.get(2).put("a", 5);
        System.out.println("map-of-map " + deep + " " + deep.get(2).get("x") + " " + deep.get(3));
        Map<Integer, Map<String, Integer>> hdeep = new HashMap<>();
        for (int i = 0; i < 4; i++) hdeep.computeIfAbsent(i % 2, k -> new HashMap<>()).put("k" + i, i);
        System.out.println("hash-map-of-map " + hdeep);
        List<int[]> arrs = new ArrayList<>();
        arrs.add(new int[]{1, 2});
        arrs.add(new int[]{3});
        arrs.add(new int[0]);
        StringBuilder sb = new StringBuilder();
        for (int[] a : arrs) sb.append(Arrays.toString(a)).append(arrs.indexOf(a));
        System.out.println("list-of-int[] " + sb + " " + arrs.size());
        arrs.get(0)[1] = 20;
        System.out.println("mutate-in-place " + Arrays.toString(arrs.get(0)));
        int[][] asArray = arrs.toArray(new int[0][]);
        System.out.println("to-2d " + asArray.length + " " + Arrays.deepToString(asArray));
        List<List<String>> groups = new ArrayList<>();
        groups.add(new ArrayList<>(List.of("a", "b")));
        groups.add(new ArrayList<>());
        groups.add(new LinkedList<>(List.of("c")));
        groups.get(1).add("z");
        System.out.println("list-of-list " + groups + " " + groups.get(0).get(1) + " " + groups.contains(List.of("z")) + " " + groups.indexOf(List.of("c")));
        List<List<Integer>> tri = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            List<Integer> row = new ArrayList<>();
            for (int j = 0; j <= i; j++) row.add(j == 0 || j == i ? 1 : tri.get(i - 1).get(j - 1) + tri.get(i - 1).get(j));
            tri.add(row);
        }
        System.out.println("pascal " + tri);
        Map<List<Integer>, Integer> byList = new HashMap<>();
        byList.put(Arrays.asList(1, 2), 12);
        byList.put(List.of(2, 1), 21);
        byList.put(new ArrayList<>(List.of(1, 2)), 99);
        System.out.println("list-keys " + byList.size() + " " + byList.get(List.of(1, 2)) + " " + byList.get(List.of(2, 1)) + " " + byList.get(List.of(3)) + " " + byList.containsKey(new LinkedList<>(List.of(2, 1))));
        Map<List<Integer>, List<String>> anagram = new HashMap<>();
        for (String w : new String[]{"eat", "tea", "tan", "ate", "nat", "bat"}) {
            int[] cnt = new int[26];
            for (char c : w.toCharArray()) cnt[c - 'a']++;
            List<Integer> key = new ArrayList<>();
            for (int c : cnt) key.add(c);
            anagram.computeIfAbsent(key, k -> new ArrayList<>()).add(w);
        }
        List<List<String>> res = new ArrayList<>(anagram.values());
        System.out.println("anagram-groups " + res);
        Map<String, List<String>> sortedKey = new TreeMap<>();
        for (String w : new String[]{"eat", "tea", "tan", "ate", "nat", "bat"}) {
            char[] cs = w.toCharArray();
            Arrays.sort(cs);
            sortedKey.computeIfAbsent(new String(cs), k -> new ArrayList<>()).add(w);
        }
        System.out.println("anagram-sorted-key " + sortedKey + " " + new ArrayList<>(sortedKey.values()));
        Map<Character, Integer> counts = new HashMap<>();
        for (char c : "banana bandana".toCharArray()) if (c != ' ') counts.merge(c, 1, Integer::sum);
        System.out.println("char-counts " + counts);
        List<Map.Entry<Character, Integer>> entries = new ArrayList<>(counts.entrySet());
        entries.sort((x, y) -> !y.getValue().equals(x.getValue()) ? y.getValue() - x.getValue() : x.getKey() - y.getKey());
        System.out.println("entries-sorted " + entries);
        List<Character> keyList = new ArrayList<>(counts.keySet());
        Collections.sort(keyList);
        List<Integer> valList = new ArrayList<>(counts.values());
        Collections.sort(valList, Collections.reverseOrder());
        System.out.println("converted " + keyList + " " + valList);
        Map<Integer, List<Character>> inverted = new TreeMap<>();
        for (Map.Entry<Character, Integer> e : counts.entrySet()) inverted.computeIfAbsent(e.getValue(), k -> new ArrayList<>()).add(e.getKey());
        for (List<Character> l : inverted.values()) Collections.sort(l);
        System.out.println("inverted " + inverted);
        Map<String, Set<Integer>> sets = new TreeMap<>();
        sets.computeIfAbsent("odd", k -> new TreeSet<>()).addAll(List.of(5, 1, 3));
        sets.computeIfAbsent("even", k -> new TreeSet<>()).add(2);
        System.out.println("map-of-set " + sets);
        int[][] grid = new int[3][];
        grid[0] = new int[]{1};
        grid[1] = new int[]{1, 2};
        System.out.println("jagged " + Arrays.deepToString(grid) + " " + (grid[2] == null));
        Deque<List<Integer>> dq = new ArrayDeque<>();
        dq.add(new ArrayList<>(List.of(1)));
        dq.add(List.of(2, 3));
        System.out.println("deque-of-list " + dq + " " + dq.peekLast().get(1));
    }
}
