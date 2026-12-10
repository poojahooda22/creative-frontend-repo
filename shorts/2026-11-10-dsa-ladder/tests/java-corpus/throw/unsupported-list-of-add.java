import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> names = List.of("a", "b");
        System.out.println(names.size());
        names.add("c");
        System.out.println(names.size());
    }
}
