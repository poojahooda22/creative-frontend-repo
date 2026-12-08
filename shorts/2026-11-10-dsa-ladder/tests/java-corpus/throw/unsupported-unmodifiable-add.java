import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> base = new ArrayList<>();
        base.add(1);
        List<Integer> view = Collections.unmodifiableList(base);
        System.out.println(view);
        view.add(2);
        System.out.println(view);
    }
}
