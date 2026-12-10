import java.util.*;

public class Main {
    int total = 0;
    String tag = "outer";
    static int sCount = 0;

    class Adder {
        int step;
        String tag = "inner";
        Adder(int step) { this.step = step; }
        void add() { total += step; sCount++; }
        String names() { return tag + "/" + Main.this.tag + "/" + this.tag; }
        int peek() { return total * 10; }
    }

    static class Node {
        int val;
        Node next;
        Node(int v) { val = v; }
    }

    static class LinkedStack {
        private Node head;
        private int size;
        void push(int v) { Node n = new Node(v); n.next = head; head = n; size++; }
        int pop() { int v = head.val; head = head.next; size--; return v; }
        boolean isEmpty() { return head == null; }
        int size() { return size; }
        String show() {
            StringBuilder sb = new StringBuilder("[");
            for (Node c = head; c != null; c = c.next) { sb.append(c.val); if (c.next != null) sb.append("->"); }
            return sb.append("]").toString();
        }
        void reverse() {
            Node prev = null, cur = head;
            while (cur != null) { Node nx = cur.next; cur.next = prev; prev = cur; cur = nx; }
            head = prev;
        }
    }

    static class TreeNode {
        int key; TreeNode left, right;
        TreeNode(int k) { key = k; }
    }

    static TreeNode insert(TreeNode r, int k) {
        if (r == null) return new TreeNode(k);
        if (k < r.key) r.left = insert(r.left, k); else r.right = insert(r.right, k);
        return r;
    }

    static void inorder(TreeNode r, List<Integer> out) {
        if (r == null) return;
        inorder(r.left, out); out.add(r.key); inorder(r.right, out);
    }

    static int height(TreeNode r) { return r == null ? 0 : 1 + Math.max(height(r.left), height(r.right)); }

    class Counter {
        int n;
        void inc() { n++; total++; }
    }

    public static void main(String[] args) {
        Main m = new Main();
        Main.Adder a1 = m.new Adder(5);
        Adder a2 = m.new Adder(7);
        a1.add(); a1.add(); a2.add();
        System.out.println("total " + m.total + " sCount " + sCount + " peek " + a2.peek());
        m.total = 1;
        System.out.println("after write " + a1.peek() + " " + a1.names());
        Main other = new Main();
        other.tag = "other";
        Adder a3 = other.new Adder(1);
        a3.add();
        System.out.println(a3.names() + " " + other.total + " " + m.total);
        Counter c = m.new Counter();
        c.inc(); c.inc();
        System.out.println("counter " + c.n + " " + m.total);
        LinkedStack st = new LinkedStack();
        for (int i = 1; i <= 4; i++) st.push(i * i);
        System.out.println(st.show() + " size " + st.size());
        st.reverse();
        System.out.println(st.show());
        System.out.println("pop " + st.pop() + " " + st.pop() + " " + st.show() + " " + st.isEmpty());
        while (!st.isEmpty()) st.pop();
        System.out.println(st.show() + " " + st.size() + " " + st.isEmpty());
        Node head = new Node(1);
        head.next = new Node(2);
        head.next.next = new Node(3);
        head.next.next.next = head.next;
        int steps = 0;
        Node slow = head, fast = head;
        while (fast != null && fast.next != null) { slow = slow.next; fast = fast.next.next; steps++; if (slow == fast) break; }
        System.out.println("cycle at " + slow.val + " steps " + steps);
        TreeNode root = null;
        for (int k : new int[]{50, 30, 70, 20, 40, 60, 80, 35}) root = insert(root, k);
        List<Integer> out = new ArrayList<>();
        inorder(root, out);
        System.out.println(out + " h=" + height(root));
        Node dummy = new Node(-1), tail = dummy;
        for (int i = 0; i < 3; i++) { tail.next = new Node(i); tail = tail.next; }
        StringBuilder sb = new StringBuilder();
        for (Node n = dummy.next; n != null; n = n.next) sb.append(n.val);
        System.out.println("list " + sb);
        Main.Node viaQualified = new Main.Node(9);
        System.out.println(viaQualified.val + " " + (viaQualified.next == null));
    }
}
