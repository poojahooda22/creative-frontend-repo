import java.util.ArrayDeque;
import java.util.Queue;

public class Main {
    public static void main(String[] args) {
        Queue<Integer> q = new ArrayDeque<>();
        System.out.println("peek " + q.peek());
        System.out.println("poll " + q.poll());
        System.out.println(q.element());
    }
}
