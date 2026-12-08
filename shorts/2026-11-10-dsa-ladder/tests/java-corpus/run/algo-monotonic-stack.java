import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Deque;

public class Main {
    static int[] nextGreater(int[] a) {
        int[] res = new int[a.length];
        Arrays.fill(res, -1);
        Deque<Integer> st = new ArrayDeque<>();
        for (int i = 0; i < a.length; i++) {
            while (!st.isEmpty() && a[st.peek()] < a[i]) res[st.pop()] = a[i];
            st.push(i);
        }
        return res;
    }

    static int[] daily(int[] t) {
        int[] res = new int[t.length];
        Deque<Integer> st = new ArrayDeque<>();
        for (int i = 0; i < t.length; i++) {
            while (!st.isEmpty() && t[st.peek()] < t[i]) {
                int j = st.pop();
                res[j] = i - j;
            }
            st.push(i);
        }
        return res;
    }

    static int largestRect(int[] h) {
        Deque<Integer> st = new ArrayDeque<>();
        int best = 0;
        for (int i = 0; i <= h.length; i++) {
            int cur = i == h.length ? 0 : h[i];
            while (!st.isEmpty() && h[st.peek()] >= cur) {
                int height = h[st.pop()];
                int left = st.isEmpty() ? -1 : st.peek();
                best = Math.max(best, height * (i - left - 1));
            }
            st.push(i);
        }
        return best;
    }

    static int[] windowMax(int[] a, int k) {
        if (a.length == 0) return new int[0];
        int[] out = new int[a.length - k + 1];
        Deque<Integer> dq = new ArrayDeque<>();
        for (int i = 0; i < a.length; i++) {
            while (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();
            while (!dq.isEmpty() && a[dq.peekLast()] <= a[i]) dq.pollLast();
            dq.addLast(i);
            if (i >= k - 1) out[i - k + 1] = a[dq.peekFirst()];
        }
        return out;
    }

    public static void main(String[] args) {
        System.out.println(Arrays.toString(nextGreater(new int[] {2, 1, 2, 4, 3})));
        System.out.println(Arrays.toString(nextGreater(new int[] {5, 4, 3})));
        System.out.println(Arrays.toString(nextGreater(new int[] {3, 3, 3})));
        System.out.println(Arrays.toString(nextGreater(new int[0])));
        System.out.println(Arrays.toString(daily(new int[] {73, 74, 75, 71, 69, 72, 76, 73})));
        System.out.println(Arrays.toString(daily(new int[] {30})));
        System.out.println(largestRect(new int[] {2, 1, 5, 6, 2, 3}));
        System.out.println(largestRect(new int[] {2, 4}));
        System.out.println(largestRect(new int[] {0}));
        System.out.println(largestRect(new int[] {3, 3, 3, 3}));
        System.out.println(largestRect(new int[0]));
        System.out.println(Arrays.toString(windowMax(new int[] {1, 3, -1, -3, 5, 3, 6, 7}, 3)));
        System.out.println(Arrays.toString(windowMax(new int[] {1}, 1)));
        System.out.println(Arrays.toString(windowMax(new int[] {4, 4, 4, -1}, 2)));
        System.out.println(Arrays.toString(windowMax(new int[] {-5, -9, -1}, 3)));
    }
}
