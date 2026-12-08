import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        TreeMap<Integer, String> tm = new TreeMap<>();
        System.out.println("first entry " + tm.firstEntry());
        System.out.println(tm.firstKey());
    }
}
