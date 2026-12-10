import java.util.Stack;

public class Main {
    public static void main(String[] args) {
        Stack<Character> st = new Stack<>();
        System.out.println("size " + st.size());
        char top = st.peek();
        System.out.println(top);
    }
}
