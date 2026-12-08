import java.util.*;

class Range implements Iterable<Integer> {
    private final int start;
    private final int end;
    private final int step;

    Range(int start, int end, int step) {
        this.start = start;
        this.end = end;
        this.step = step;
    }

    @Override
    public Iterator<Integer> iterator() {
        return new Iterator<Integer>() {
            int cur = start;

            @Override
            public boolean hasNext() {
                return step > 0 ? cur < end : cur > end;
            }

            @Override
            public Integer next() {
                if (!hasNext()) throw new NoSuchElementException("range exhausted");
                int v = cur;
                cur += step;
                return v;
            }
        };
    }
}

class Node {
    int val;
    Node next;

    Node(int val, Node next) {
        this.val = val;
        this.next = next;
    }
}

class LinkedBag implements Iterable<Integer> {
    private Node head;
    private int size;

    void add(int v) {
        head = new Node(v, head);
        size++;
    }

    int size() {
        return size;
    }

    public Iterator<Integer> iterator() {
        return new BagIterator(head);
    }

    class BagIterator implements Iterator<Integer> {
        private Node cur;

        BagIterator(Node start) {
            cur = start;
        }

        public boolean hasNext() {
            return cur != null;
        }

        public Integer next() {
            int v = cur.val;
            cur = cur.next;
            return v;
        }
    }
}

class Countdown implements Iterator<Integer> {
    private int n;

    Countdown(int n) {
        this.n = n;
    }

    public boolean hasNext() {
        return n > 0;
    }

    public Integer next() {
        return n--;
    }
}

public class Main {
    static <T> List<T> toList(Iterable<T> it) {
        List<T> out = new ArrayList<>();
        for (T t : it) out.add(t);
        return out;
    }

    public static void main(String[] args) {
        StringBuilder sb = new StringBuilder();
        for (int v : new Range(0, 5, 1)) sb.append(v).append(' ');
        System.out.println("range-foreach " + sb.toString().trim());
        sb.setLength(0);
        for (int v : new Range(10, 0, -3)) sb.append(v).append(' ');
        System.out.println("range-down " + sb.toString().trim());
        sb.setLength(0);
        for (int v : new Range(3, 3, 1)) sb.append(v);
        System.out.println("range-empty [" + sb + "]");
        Iterator<Integer> it = new Range(1, 3, 1).iterator();
        System.out.println("explicit " + it.hasNext() + " " + it.next() + " " + it.hasNext() + " " + it.next() + " " + it.hasNext());
        try {
            it.next();
        } catch (NoSuchElementException e) {
            System.out.println("exhausted " + e.getMessage());
        }
        System.out.println("toList " + toList(new Range(2, 12, 4)));
        System.out.println("two-iterators-independent");
        Range r = new Range(0, 3, 1);
        Iterator<Integer> a = r.iterator();
        Iterator<Integer> b = r.iterator();
        System.out.println(a.next() + " " + a.next() + " " + b.next() + " " + a.next() + " " + b.next());
        int total = 0;
        for (int x : new Range(1, 101, 1)) total += x;
        System.out.println("sum-1-to-100 " + total);
        LinkedBag bag = new LinkedBag();
        for (int i = 1; i <= 4; i++) bag.add(i * i);
        sb.setLength(0);
        for (int v : bag) sb.append(v).append(' ');
        System.out.println("linked " + sb.toString().trim() + " size " + bag.size());
        Iterator<Integer> bi = bag.iterator();
        int count = 0;
        while (bi.hasNext()) {
            int v = bi.next();
            if (v > 4) count++;
        }
        System.out.println("linked-explicit " + count);
        System.out.println("linked-toList " + toList(bag));
        LinkedBag emptyBag = new LinkedBag();
        System.out.println("empty-bag " + emptyBag.iterator().hasNext() + " " + toList(emptyBag));
        Countdown cd = new Countdown(3);
        while (cd.hasNext()) System.out.print(cd.next() + " ");
        System.out.println();
        Iterable<Integer> lambdaIterable = () -> new Countdown(2);
        for (int v : lambdaIterable) System.out.println("lambda-iterable " + v);
        Iterable<String> anon = new Iterable<String>() {
            public Iterator<String> iterator() {
                return List.of("x", "y").iterator();
            }
        };
        sb.setLength(0);
        for (String s : anon) sb.append(s);
        System.out.println("anonymous " + sb);
        List<Integer> copy = new ArrayList<>();
        new Range(0, 4, 1).forEach(copy::add);
        System.out.println("forEach-default " + copy);
        Iterator<Integer> removed = new ArrayList<>(List.of(1, 2)).iterator();
        removed.next();
        try {
            removed.remove();
            System.out.println("list-iterator-remove ok");
        } catch (UnsupportedOperationException e) {
            System.out.println("remove unsupported");
        }
        try {
            new Range(0, 1, 1).iterator().remove();
        } catch (UnsupportedOperationException e) {
            System.out.println("default-remove UnsupportedOperationException");
        }
    }
}
