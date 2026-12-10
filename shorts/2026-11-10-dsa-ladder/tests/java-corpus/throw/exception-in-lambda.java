import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> words = new ArrayList<>();
        words.add("pear");
        words.add("fig");
        words.add("apple");
        System.out.println(words);
        Collections.sort(words, (a, b) -> a.charAt(4) - b.charAt(4));
        System.out.println(words);
    }
}
