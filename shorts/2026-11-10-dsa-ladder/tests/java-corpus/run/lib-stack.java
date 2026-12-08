import java.util.*;

public class Main {
    public static void main(String[] args) {
        Stack<Integer> st = new Stack<>();
        System.out.println("empty " + st.empty() + " " + st.isEmpty() + " " + st.size() + " " + st);
        try {
            st.pop();
        } catch (EmptyStackException e) {
            System.out.println("pop-empty EmptyStackException");
        }
        try {
            st.peek();
        } catch (EmptyStackException e) {
            System.out.println("peek-empty EmptyStackException");
        }
        System.out.println("push " + st.push(10) + " " + st.push(20) + " " + st.push(30) + " " + st.push(20));
        System.out.println("toString " + st + " size " + st.size());
        System.out.println("peek " + st.peek() + " " + st.size());
        System.out.println("get " + st.get(0) + " " + st.get(st.size() - 1) + " " + st.firstElement() + " " + st.lastElement() + " " + st.elementAt(1));
        System.out.println("search " + st.search(20) + " " + st.search(30) + " " + st.search(10) + " " + st.search(99));
        System.out.println("indexOf " + st.indexOf(20) + " " + st.lastIndexOf(20) + " " + st.contains(30));
        StringBuilder sb = new StringBuilder();
        for (int v : st) sb.append(v).append(' ');
        System.out.println("iteration-bottom-to-top " + sb.toString().trim());
        System.out.println("pop " + st.pop() + " " + st.pop() + " " + st);
        System.out.println("add " + st.add(5) + " " + st);
        st.add(0, -1);
        System.out.println("add-index " + st + " " + st.remove(0) + " " + st.remove(Integer.valueOf(5)) + " " + st);
        System.out.println("set " + st.set(0, 11) + " " + st);
        Stack<Character> chars = new Stack<>();
        String expr = "{[()]}(";
        boolean ok = true;
        for (char c : expr.toCharArray()) {
            if (c == '(' || c == '[' || c == '{') {
                chars.push(c);
            } else {
                if (chars.isEmpty()) {
                    ok = false;
                    break;
                }
                char open = chars.pop();
                if ((c == ')' && open != '(') || (c == ']' && open != '[') || (c == '}' && open != '{')) {
                    ok = false;
                    break;
                }
            }
        }
        System.out.println("balanced " + (ok && chars.isEmpty()) + " leftover " + chars);
        Stack<String> words = new Stack<>();
        for (String w : "to be or not".split(" ")) words.push(w);
        StringBuilder rev = new StringBuilder();
        while (!words.isEmpty()) rev.append(words.pop()).append(' ');
        System.out.println("reverse-words " + rev.toString().trim());
        Stack<int[]> frames = new Stack<>();
        frames.push(new int[]{1, 2});
        frames.push(new int[]{3, 4});
        System.out.println("frames " + frames.peek()[0] + " " + frames.size());
        Stack<Integer> eval = new Stack<>();
        for (String tok : "3 4 + 2 * 7 -".split(" ")) {
            if (tok.equals("+") || tok.equals("-") || tok.equals("*")) {
                int b = eval.pop();
                int a = eval.pop();
                eval.push(tok.equals("+") ? a + b : tok.equals("-") ? a - b : a * b);
            } else {
                eval.push(Integer.parseInt(tok));
            }
        }
        System.out.println("rpn " + eval.pop() + " " + eval.empty());
        Stack<Integer> st2 = new Stack<>();
        st2.push(null);
        System.out.println("null " + st2 + " " + st2.peek() + " " + st2.search(null));
        st2.clear();
        System.out.println("clear " + st2 + " " + st2.size());
        Stack<Integer> eq1 = new Stack<>();
        eq1.push(1);
        eq1.push(2);
        System.out.println("equals " + eq1.equals(List.of(1, 2)) + " " + eq1.hashCode());
    }
}
