import java.util.*;

public class Main {
    static int twice(int x) {
        return x * 2;
    }

    public static void main(String[] args) {
        int[] a = {3, 1, 2};
        Arrays.sort(a);
        System.out.println(Arrays.toString(a));
        System.out.println("twice " + twice(21));
        System.out.println(7 / 2 + " " + (-7 / 2) + " " + (-7 % 3));
        System.out.println(Integer.MAX_VALUE + 1);
        List<Integer> list = new ArrayList<>();
        for (int i = 0; i < 4; i++) list.add(i * i);
        System.out.println(list);
        char c = 'a';
        c += 2;
        System.out.println(c + " " + (c + 1) + " " + (char) (c + 1));
        System.out.println(1.0 / 3 + " " + 10.0 + " " + 1e10);
    }
}
