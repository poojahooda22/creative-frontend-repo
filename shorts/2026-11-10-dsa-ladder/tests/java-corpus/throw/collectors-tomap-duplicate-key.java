import java.util.*;
import java.util.stream.*;

public class Main {
    public static void main(String[] args) {
        List<String> words = Arrays.asList("pear", "fig", "plum");
        System.out.println("ok " + words.stream().collect(Collectors.toMap(w -> w, String::length)));
        Map<Integer, String> byLength = words.stream().collect(Collectors.toMap(String::length, w -> w));
        System.out.println(byLength);
    }
}
