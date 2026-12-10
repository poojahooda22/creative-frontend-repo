import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> stock = new HashMap<>();
        stock.put("apple", 3);
        int a = stock.get("apple");
        System.out.println("apple " + a);
        int p = stock.get("pear");
        System.out.println("pear " + p);
    }
}
