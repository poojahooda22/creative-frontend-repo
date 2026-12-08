import java.util.*;

public class Main {
    public static void main(String[] args) {
        Deque<Integer> stack = new ArrayDeque<>();
        stack.push(1);
        stack.push(2);
        stack.push(3);
        System.out.println("stack " + stack + " peek " + stack.peek() + " size " + stack.size());
        System.out.println("pop " + stack.pop() + " " + stack.pop() + " " + stack);
        Queue<Integer> queue = new ArrayDeque<>();
        System.out.println("offer " + queue.offer(1) + " " + queue.offer(2) + " " + queue.add(3) + " " + queue);
        System.out.println("peek " + queue.peek() + " poll " + queue.poll() + " " + queue.poll() + " " + queue);
        Deque<Integer> d = new ArrayDeque<>();
        System.out.println("offerFirst " + d.offerFirst(5) + " offerLast " + d.offerLast(6) + " " + d);
        d.addFirst(4);
        d.addLast(7);
        System.out.println("addFirst/addLast " + d);
        System.out.println("peekFirst " + d.peekFirst() + " peekLast " + d.peekLast() + " getFirst " + d.getFirst() + " getLast " + d.getLast() + " element " + d.element());
        System.out.println("pollFirst " + d.pollFirst() + " pollLast " + d.pollLast() + " " + d);
        System.out.println("removeFirst " + d.removeFirst() + " removeLast " + d.removeLast() + " " + d);
        System.out.println("empty " + d.isEmpty() + " " + d.size());
        System.out.println("empty-poll " + d.poll() + " " + d.pollFirst() + " " + d.pollLast() + " peek " + d.peek() + " " + d.peekFirst() + " " + d.peekLast());
        try {
            d.pop();
        } catch (NoSuchElementException e) {
            System.out.println("pop-empty NoSuchElementException");
        }
        try {
            d.removeLast();
        } catch (NoSuchElementException e) {
            System.out.println("removeLast-empty NoSuchElementException");
        }
        try {
            d.getFirst();
        } catch (NoSuchElementException e) {
            System.out.println("getFirst-empty NoSuchElementException");
        }
        try {
            d.remove();
        } catch (NoSuchElementException e) {
            System.out.println("remove-empty NoSuchElementException");
        }
        try {
            d.addFirst(null);
        } catch (NullPointerException e) {
            System.out.println("addFirst-null NullPointerException");
        }
        try {
            d.offer(null);
        } catch (NullPointerException e) {
            System.out.println("offer-null NullPointerException");
        }
        Deque<String> s = new ArrayDeque<>();
        s.push("a");
        s.addLast("b");
        s.offerFirst("c");
        s.offer("d");
        System.out.println("mixed " + s + " contains " + s.contains("b") + " " + s.contains("zz"));
        StringBuilder sb = new StringBuilder();
        for (String x : s) sb.append(x);
        Iterator<String> desc = s.descendingIterator();
        sb.append('|');
        while (desc.hasNext()) sb.append(desc.next());
        System.out.println("order " + sb);
        System.out.println("remove-object " + s.remove("a") + " " + s.remove("nope") + " " + s + " " + s.removeFirstOccurrence("d") + " " + s);
        s.clear();
        System.out.println("clear " + s + " " + s.size() + " " + s.isEmpty());
        Deque<int[]> pairs = new ArrayDeque<>();
        pairs.offer(new int[]{1, 2});
        pairs.offer(new int[]{3, 4});
        pairs.push(new int[]{0, 0});
        while (!pairs.isEmpty()) {
            int[] p = pairs.poll();
            System.out.println("pair " + p[0] + "," + p[1] + " left " + pairs.size());
        }
        Deque<Character> chars = new ArrayDeque<>();
        for (char c : "({[".toCharArray()) chars.push(c);
        System.out.println("chars " + chars + " " + chars.peek() + " " + (chars.peek() == '[') + " " + chars.pop() + " " + chars);
        Deque<Integer> window = new ArrayDeque<>();
        int[] data = {1, 3, -1, -3, 5, 3, 6, 7};
        List<Integer> maxes = new ArrayList<>();
        for (int i = 0; i < data.length; i++) {
            while (!window.isEmpty() && window.peekFirst() <= i - 3) window.pollFirst();
            while (!window.isEmpty() && data[window.peekLast()] < data[i]) window.pollLast();
            window.offerLast(i);
            if (i >= 2) maxes.add(data[window.peekFirst()]);
        }
        System.out.println("sliding-window-max " + maxes);
        Deque<Integer> big = new ArrayDeque<>();
        for (int i = 0; i < 40; i++) {
            if (i % 3 == 0) big.addFirst(i);
            else big.addLast(i);
        }
        System.out.println("grown " + big + " " + big.size());
    }
}
