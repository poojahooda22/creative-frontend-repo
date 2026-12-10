import java.util.ArrayDeque;
import java.util.Deque;

public class Main {
    public static void main(String[] args) {
        Deque<String> dq = new ArrayDeque<>();
        dq.addLast("x");
        System.out.println(dq.removeFirst());
        System.out.println("now empty: " + dq.isEmpty());
        dq.removeFirst();
        System.out.println("unreachable");
    }
}
