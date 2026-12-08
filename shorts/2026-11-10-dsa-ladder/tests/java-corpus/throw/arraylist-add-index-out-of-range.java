import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> list = new ArrayList<>();
        list.add(0, "a");
        list.add(1, "b");
        System.out.println(list);
        list.add(5, "c");
        System.out.println(list);
    }
}
