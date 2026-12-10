import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class Main {
    static List<Integer> kmp(String text, String pat) {
        List<Integer> hits = new ArrayList<>();
        if (pat.isEmpty()) return hits;
        int[] fail = new int[pat.length()];
        for (int i = 1, k = 0; i < pat.length(); i++) {
            while (k > 0 && pat.charAt(i) != pat.charAt(k)) k = fail[k - 1];
            if (pat.charAt(i) == pat.charAt(k)) k++;
            fail[i] = k;
        }
        for (int i = 0, k = 0; i < text.length(); i++) {
            while (k > 0 && text.charAt(i) != pat.charAt(k)) k = fail[k - 1];
            if (text.charAt(i) == pat.charAt(k)) k++;
            if (k == pat.length()) {
                hits.add(i - k + 1);
                k = fail[k - 1];
            }
        }
        return hits;
    }

    static String longestPalindrome(String s) {
        int bs = 0, bl = 0;
        for (int c = 0; c < s.length(); c++) {
            for (int w = 0; w < 2; w++) {
                int l = c, r = c + w;
                while (l >= 0 && r < s.length() && s.charAt(l) == s.charAt(r)) {
                    l--;
                    r++;
                }
                if (r - l - 1 > bl) {
                    bl = r - l - 1;
                    bs = l + 1;
                }
            }
        }
        return s.substring(bs, bs + bl);
    }

    static List<List<String>> groupAnagrams(String[] words) {
        Map<String, List<String>> m = new HashMap<>();
        for (String w : words) {
            char[] cs = w.toCharArray();
            Arrays.sort(cs);
            String key = new String(cs);
            if (!m.containsKey(key)) m.put(key, new ArrayList<>());
            m.get(key).add(w);
        }
        List<List<String>> out = new ArrayList<>(m.values());
        for (List<String> g : out) Collections.sort(g);
        out.sort((a, b) -> a.get(0).compareTo(b.get(0)));
        return out;
    }

    static String compress(String s) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < s.length(); ) {
            int j = i;
            while (j < s.length() && s.charAt(j) == s.charAt(i)) j++;
            sb.append(s.charAt(i));
            if (j - i > 1) sb.append(j - i);
            i = j;
        }
        return sb.toString();
    }

    static boolean valid(String s) {
        Deque<Character> st = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(' || c == '[' || c == '{') st.push(c);
            else {
                if (st.isEmpty()) return false;
                char o = st.pop();
                if ((c == ')' && o != '(') || (c == ']' && o != '[') || (c == '}' && o != '{')) return false;
            }
        }
        return st.isEmpty();
    }

    static int atoi(String s) {
        int i = 0, n = s.length(), sign = 1;
        while (i < n && s.charAt(i) == ' ') i++;
        if (i < n && (s.charAt(i) == '+' || s.charAt(i) == '-')) sign = s.charAt(i++) == '-' ? -1 : 1;
        long v = 0;
        while (i < n && Character.isDigit(s.charAt(i))) {
            v = v * 10 + (s.charAt(i++) - '0');
            if (v * sign > Integer.MAX_VALUE) return Integer.MAX_VALUE;
            if (v * sign < Integer.MIN_VALUE) return Integer.MIN_VALUE;
        }
        return (int) (v * sign);
    }

    public static void main(String[] args) {
        System.out.println(kmp("abababcabab", "abab") + " " + kmp("aaaaa", "aa") + " " + kmp("abc", "d") + " " + kmp("abc", ""));
        System.out.println(longestPalindrome("babad") + " " + longestPalindrome("cbbd") + " " + longestPalindrome("x") + " [" + longestPalindrome("") + "]");
        System.out.println(groupAnagrams(new String[] {"eat", "tea", "tan", "ate", "nat", "bat"}));
        System.out.println(groupAnagrams(new String[] {""}) + " " + groupAnagrams(new String[0]));
        System.out.println(compress("aaabccdddd") + " " + compress("abc") + " [" + compress("") + "] " + compress("zzzzzzzzzzzz"));
        for (String s : new String[] {"()[]{}", "([)]", "(", "", "{[]}", "]"}) System.out.println("valid(" + s + ") " + valid(s));
        for (String s : new String[] {"42", "   -42", "4193 with words", "words 987", "-91283472332", "91283472332", "+", "", "00012", "-2147483648", "2147483647"}) {
            System.out.println("atoi[" + s + "] = " + atoi(s));
        }
    }
}
