import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
public class Main {
    static class Node {
        int key, val;
        Node prev, next;
        Node(int k, int v) {
            key = k;
            val = v;
        }
    }
    static class LRUCache {
        private final int capacity;
        private final Map<Integer, Node> map = new HashMap<>();
        private final Node head = new Node(0, 0), tail = new Node(0, 0);
        LRUCache(int capacity) {
            this.capacity = capacity;
            head.next = tail;
            tail.prev = head;
        }
        private void unlink(Node n) {
            n.prev.next = n.next;
            n.next.prev = n.prev;
        }
        private void pushFront(Node n) {
            n.next = head.next;
            n.prev = head;
            head.next.prev = n;
            head.next = n;
        }
        int get(int key) {
            Node n = map.get(key);
            if (n == null) return -1;
            unlink(n);
            pushFront(n);
            return n.val;
        }
        void put(int key, int val) {
            Node n = map.get(key);
            if (n != null) {
                n.val = val;
                unlink(n);
                pushFront(n);
                return;
            }
            if (map.size() == capacity) {
                Node lru = tail.prev;
                unlink(lru);
                map.remove(lru.key);
                System.out.println("  evict " + lru.key);
            }
            n = new Node(key, val);
            map.put(key, n);
            pushFront(n);
        }
    }
    static class SimpleLRU {
        private final int capacity;
        private final LinkedHashMap<String, Integer> map = new LinkedHashMap<>();
        SimpleLRU(int capacity) {
            this.capacity = capacity;
        }
        Integer get(String k) {
            Integer v = map.remove(k);
            if (v != null) map.put(k, v);
            return v;
        }
        void put(String k, int v) {
            map.remove(k);
            if (map.size() >= capacity) {
                Iterator<String> it = map.keySet().iterator();
                String oldest = it.next();
                it.remove();
                System.out.println("  drop " + oldest);
            }
            map.put(k, v);
        }
        String order() {
            return map.toString();
        }
    }
    public static void main(String[] args) {
        LRUCache c = new LRUCache(2);
        c.put(1, 10);
        c.put(2, 20);
        System.out.println(c.get(1));
        c.put(3, 30);
        System.out.println(c.get(2));
        c.put(4, 40);
        System.out.println(c.get(1) + " " + c.get(3) + " " + c.get(4));
        c.put(3, 33);
        c.put(5, 50);
        System.out.println(c.get(3) + " " + c.get(4) + " " + c.get(5));
        LRUCache one = new LRUCache(1);
        one.put(7, 70);
        one.put(8, 80);
        System.out.println(one.get(7) + " " + one.get(8));
        SimpleLRU s = new SimpleLRU(3);
        s.put("a", 1);
        s.put("b", 2);
        s.put("c", 3);
        System.out.println(s.order());
        System.out.println(s.get("a"));
        System.out.println(s.order());
        s.put("d", 4);
        System.out.println(s.order());
        System.out.println(s.get("b"));
        s.put("c", 30);
        s.put("e", 5);
        System.out.println(s.order());
    }
}
