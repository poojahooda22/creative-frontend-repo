import java.util.HashMap;
import java.util.Map;

public class Main {
    static int longestUnique(String s) {
        Map<Character, Integer> last = new HashMap<>();
        int best = 0, start = 0;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            Integer prev = last.get(c);
            if (prev != null && prev >= start) start = prev + 1;
            last.put(c, i);
            best = Math.max(best, i - start + 1);
        }
        return best;
    }

    static String minWindow(String s, String t) {
        if (t.length() == 0 || s.length() < t.length()) return "";
        int[] need = new int[128];
        for (char c : t.toCharArray()) need[c]++;
        int missing = t.length();
        int bestLen = Integer.MAX_VALUE, bestStart = 0, left = 0;
        for (int right = 0; right < s.length(); right++) {
            if (need[s.charAt(right)]-- > 0) missing--;
            while (missing == 0) {
                if (right - left + 1 < bestLen) {
                    bestLen = right - left + 1;
                    bestStart = left;
                }
                if (++need[s.charAt(left)] > 0) missing++;
                left++;
            }
        }
        return bestLen == Integer.MAX_VALUE ? "" : s.substring(bestStart, bestStart + bestLen);
    }

    static int maxSumK(int[] a, int k) {
        if (k > a.length || k <= 0) return 0;
        int sum = 0;
        for (int i = 0; i < k; i++) sum += a[i];
        int best = sum;
        for (int i = k; i < a.length; i++) {
            sum += a[i] - a[i - k];
            best = Math.max(best, sum);
        }
        return best;
    }

    static int longestOnes(int[] a, int k) {
        int left = 0, zeros = 0, best = 0;
        for (int right = 0; right < a.length; right++) {
            if (a[right] == 0) zeros++;
            while (zeros > k) {
                if (a[left] == 0) zeros--;
                left++;
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    }

    public static void main(String[] args) {
        String[] words = {"abcabcbb", "bbbbb", "pwwkew", "", "a", "abba"};
        for (String w : words) {
            System.out.println("unique(" + w + ") = " + longestUnique(w));
        }
        System.out.println("[" + minWindow("ADOBECODEBANC", "ABC") + "]");
        System.out.println("[" + minWindow("a", "aa") + "]");
        System.out.println("[" + minWindow("a", "a") + "]");
        System.out.println("[" + minWindow("aab", "ab") + "]");
        System.out.println(maxSumK(new int[] {2, 1, 5, 1, 3, 2}, 3));
        System.out.println(maxSumK(new int[] {-3, -1, -2}, 2));
        System.out.println(maxSumK(new int[] {4}, 2));
        System.out.println(longestOnes(new int[] {1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0}, 2));
        System.out.println(longestOnes(new int[] {0, 0, 0}, 0));
        System.out.println(longestOnes(new int[] {0, 0, 0}, 5));
        System.out.println(longestOnes(new int[0], 1));
    }
}
