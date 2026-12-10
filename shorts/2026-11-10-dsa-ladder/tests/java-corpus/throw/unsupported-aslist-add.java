import java.util.Arrays;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> fixed = Arrays.asList(1, 2, 3);
        fixed.set(0, 9);
        System.out.println(fixed);
        fixed.add(4);
        System.out.println(fixed);
    }
}
