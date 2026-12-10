public class Main {
    static class ListNode {
        int val;
        ListNode next;

        ListNode(int val) {
            this.val = val;
        }
    }

    static ListNode build(int... vals) {
        ListNode dummy = new ListNode(0), tail = dummy;
        for (int v : vals) {
            tail.next = new ListNode(v);
            tail = tail.next;
        }
        return dummy.next;
    }

    static String show(ListNode h) {
        StringBuilder sb = new StringBuilder();
        for (ListNode n = h; n != null; n = n.next) {
            sb.append(n.val);
            sb.append(n.next == null ? "" : "->");
        }
        return sb.length() == 0 ? "(empty)" : sb.toString();
    }

    static ListNode reverse(ListNode h) {
        ListNode prev = null;
        while (h != null) {
            ListNode nx = h.next;
            h.next = prev;
            prev = h;
            h = nx;
        }
        return prev;
    }

    static ListNode reverseRec(ListNode h) {
        if (h == null || h.next == null) return h;
        ListNode rest = reverseRec(h.next);
        h.next.next = h;
        h.next = null;
        return rest;
    }

    static ListNode merge(ListNode a, ListNode b) {
        ListNode dummy = new ListNode(0), t = dummy;
        while (a != null && b != null) {
            if (a.val <= b.val) {
                t.next = a;
                a = a.next;
            } else {
                t.next = b;
                b = b.next;
            }
            t = t.next;
        }
        t.next = a != null ? a : b;
        return dummy.next;
    }

    static ListNode middle(ListNode h) {
        ListNode slow = h, fast = h;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
        }
        return slow;
    }

    static boolean hasCycle(ListNode h) {
        ListNode slow = h, fast = h;
        while (fast != null && fast.next != null) {
            slow = slow.next;
            fast = fast.next.next;
            if (slow == fast) return true;
        }
        return false;
    }

    static ListNode removeNthFromEnd(ListNode h, int n) {
        ListNode dummy = new ListNode(0);
        dummy.next = h;
        ListNode fast = dummy, slow = dummy;
        for (int i = 0; i < n; i++) fast = fast.next;
        while (fast.next != null) {
            fast = fast.next;
            slow = slow.next;
        }
        slow.next = slow.next.next;
        return dummy.next;
    }

    public static void main(String[] args) {
        System.out.println(show(build(1, 2, 3, 4, 5)));
        System.out.println(show(build()));
        System.out.println(show(reverse(build(1, 2, 3, 4))));
        System.out.println(show(reverseRec(build(1, 2, 3, 4))));
        System.out.println(show(reverse(build())) + " " + show(reverseRec(build(9))));
        System.out.println(show(merge(build(1, 3, 5, 5), build(-2, 3, 4, 6, 7))));
        System.out.println(show(merge(build(), build(2))));
        System.out.println(middle(build(1, 2, 3, 4, 5)).val + " " + middle(build(1, 2, 3, 4)).val + " " + middle(build(8)).val);
        ListNode c = build(1, 2, 3, 4);
        System.out.println(hasCycle(c));
        c.next.next.next.next = c.next;
        System.out.println(hasCycle(c));
        System.out.println(hasCycle(null));
        System.out.println(show(removeNthFromEnd(build(1, 2, 3, 4, 5), 2)));
        System.out.println(show(removeNthFromEnd(build(1, 2), 2)));
        System.out.println(show(removeNthFromEnd(build(1), 1)));
        System.out.println(show(removeNthFromEnd(build(1, 2, 3), 1)));
    }
}
