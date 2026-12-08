import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<Integer, String> m = new HashMap<>();
        m.put(1, "a");
        m.put(2, "b");
        for (Integer k : m.keySet()) {
            System.out.println("key " + k);
            m.put(k + 100, "new");
        }
        System.out.println(m.size());
    }
}
