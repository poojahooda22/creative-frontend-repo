import java.util.ArrayDeque;
import java.util.Deque;

public class Main {
    public static void main(String[] args) {
        Deque<String> dq = new ArrayDeque<>();
        dq.add("a");
        String missing = null;
        System.out.println("adding " + missing);
        dq.add(missing);
        System.out.println(dq.size());
    }
}
