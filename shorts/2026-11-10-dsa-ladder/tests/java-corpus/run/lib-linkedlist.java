import java.util.*;

public class Main {
    public static void main(String[] args) {
        LinkedList<Integer> ll = new LinkedList<>();
        System.out.println("empty-peek " + ll.peek() + " " + ll.peekFirst() + " " + ll.peekLast() + " poll " + ll.poll() + " " + ll.pollFirst() + " " + ll.pollLast());
        System.out.println("add " + ll.add(1) + " " + ll.add(2) + " " + ll.offer(3) + " " + ll.offerFirst(0) + " " + ll.offerLast(4) + " " + ll);
        ll.addFirst(-1);
        ll.addLast(5);
        System.out.println("addFirst/addLast " + ll);
        System.out.println("get " + ll.getFirst() + " " + ll.getLast() + " " + ll.get(3) + " " + ll.element() + " " + ll.peek());
        System.out.println("removeFirst " + ll.removeFirst() + " " + ll);
        System.out.println("removeLast " + ll.removeLast() + " " + ll);
        System.out.println("poll " + ll.poll() + " " + ll);
        System.out.println("pollLast " + ll.pollLast() + " " + ll);
        System.out.println("push " + ll.size());
        ll.push(10);
        ll.push(20);
        System.out.println(ll + " pop " + ll.pop() + " " + ll + " peek " + ll.peek());
        ll.add(1, 99);
        ll.add(0, 98);
        ll.add(ll.size(), 97);
        System.out.println("add-index " + ll);
        System.out.println("remove-index " + ll.remove(1) + " " + ll);
        System.out.println("remove-object " + ll.remove(Integer.valueOf(97)) + " " + ll.remove(Integer.valueOf(12345)) + " " + ll);
        System.out.println("remove-head " + ll.remove() + " " + ll);
        System.out.println("set " + ll.set(0, 7) + " " + ll);
        System.out.println("indexOf " + ll.indexOf(7) + " " + ll.indexOf(1000) + " " + ll.contains(7) + " " + ll.size());
        LinkedList<String> s = new LinkedList<>(List.of("a", "b", "c", "b"));
        System.out.println("removeFirstOccurrence " + s.removeFirstOccurrence("b") + " " + s);
        System.out.println("removeLastOccurrence " + s.removeLastOccurrence("b") + " " + s + " " + s.removeLastOccurrence("zz"));
        s.addAll(List.of("x", "y"));
        s.addAll(1, List.of("p", "q"));
        System.out.println("addAll " + s);
        System.out.println("lastIndexOf " + s.lastIndexOf("x") + " " + s.getFirst() + " " + s.getLast());
        StringBuilder sb = new StringBuilder();
        for (String x : s) sb.append(x);
        Iterator<String> d = s.descendingIterator();
        sb.append('|');
        while (d.hasNext()) sb.append(d.next());
        System.out.println("iterate " + sb);
        Iterator<String> it = s.iterator();
        while (it.hasNext()) if (it.next().compareTo("q") > 0) it.remove();
        System.out.println("iterator-remove " + s);
        List<Integer> asList = new LinkedList<>(List.of(5, 6, 7));
        asList.remove(Integer.valueOf(6));
        asList.remove(0);
        System.out.println("as-list " + asList + " " + asList.equals(List.of(7)) + " " + asList.hashCode());
        LinkedList<Integer> q = new LinkedList<>();
        q.add(1);
        q.add(2);
        q.add(3);
        while (!q.isEmpty()) System.out.print(q.poll() + (q.isEmpty() ? "\n" : ","));
        Deque<Character> dq = new LinkedList<>();
        dq.push('a');
        dq.push('b');
        dq.addLast('c');
        System.out.println("deque-char " + dq + " " + dq.peekFirst() + " " + dq.peekLast() + " " + dq.pop() + " " + dq);
        LinkedList<Integer> nul = new LinkedList<>();
        nul.add(null);
        nul.addFirst(null);
        System.out.println("nulls " + nul + " " + nul.size() + " " + nul.peek() + " " + nul.contains(null));
        try {
            new LinkedList<Integer>().removeFirst();
        } catch (NoSuchElementException e) {
            System.out.println("removeFirst-empty NoSuchElementException");
        }
        try {
            new LinkedList<Integer>().pop();
        } catch (NoSuchElementException e) {
            System.out.println("pop-empty NoSuchElementException");
        }
        try {
            new LinkedList<Integer>().getFirst();
        } catch (NoSuchElementException e) {
            System.out.println("getFirst-empty NoSuchElementException");
        }
    }
}
