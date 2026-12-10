import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> list = new ArrayList<>();
        list.add(1);
        list.set(0, 5);
        System.out.println(list);
        list.set(3, 9);
        System.out.println(list);
    }
}
