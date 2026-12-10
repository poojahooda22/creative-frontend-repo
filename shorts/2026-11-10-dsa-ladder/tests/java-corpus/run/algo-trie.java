import java.util.HashMap;
import java.util.Map;

public class Main {
    static class ArrayTrie {
        private static class Node {
            Node[] kids = new Node[26];
            boolean end;
        }

        private final Node root = new Node();

        void insert(String w) {
            Node cur = root;
            for (char c : w.toCharArray()) {
                int i = c - 'a';
                if (cur.kids[i] == null) cur.kids[i] = new Node();
                cur = cur.kids[i];
            }
            cur.end = true;
        }

        private Node walk(String s) {
            Node cur = root;
            for (int i = 0; i < s.length() && cur != null; i++) cur = cur.kids[s.charAt(i) - 'a'];
            return cur;
        }

        boolean search(String w) {
            Node n = walk(w);
            return n != null && n.end;
        }

        boolean startsWith(String p) {
            return walk(p) != null;
        }
    }

    static class TrieNode {
        Map<Character, TrieNode> next = new HashMap<>();
        boolean isWord;
        int passes;
    }

    static class MapTrie {
        TrieNode root = new TrieNode();

        void insert(String w) {
            TrieNode cur = root;
            for (int i = 0; i < w.length(); i++) {
                char c = w.charAt(i);
                TrieNode nxt = cur.next.get(c);
                if (nxt == null) {
                    nxt = new TrieNode();
                    cur.next.put(c, nxt);
                }
                cur = nxt;
                cur.passes++;
            }
            cur.isWord = true;
        }

        int countPrefix(String p) {
            TrieNode cur = root;
            for (char c : p.toCharArray()) {
                cur = cur.next.get(c);
                if (cur == null) return 0;
            }
            return cur.passes;
        }

        boolean contains(String w) {
            TrieNode cur = root;
            for (char c : w.toCharArray()) {
                cur = cur.next.get(c);
                if (cur == null) return false;
            }
            return cur.isWord;
        }
    }

    public static void main(String[] args) {
        ArrayTrie t = new ArrayTrie();
        for (String w : new String[] {"apple", "app", "bat", "bath", "a"}) t.insert(w);
        String[] probes = {"apple", "app", "ap", "bat", "bath", "bathe", "a", "b", "", "cat"};
        for (String p : probes) {
            System.out.println("[" + p + "] search=" + t.search(p) + " prefix=" + t.startsWith(p));
        }
        MapTrie m = new MapTrie();
        for (String w : new String[] {"tea", "ten", "to", "inn", "in", "tea"}) m.insert(w);
        for (String p : new String[] {"t", "te", "tea", "i", "inn", "x", ""}) {
            System.out.println("prefix " + p + " -> " + m.countPrefix(p) + " word=" + m.contains(p));
        }
    }
}
