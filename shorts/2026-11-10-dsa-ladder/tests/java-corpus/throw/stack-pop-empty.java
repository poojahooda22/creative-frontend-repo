import java.util.Stack;

public class Main {
    public static void main(String[] args) {
        Stack<Integer> st = new Stack<>();
        st.push(8);
        System.out.println(st.pop());
        System.out.println("empty " + st.isEmpty());
        System.out.println(st.pop());
    }
}
