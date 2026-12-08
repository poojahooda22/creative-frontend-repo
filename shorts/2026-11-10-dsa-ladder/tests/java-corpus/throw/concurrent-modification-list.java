import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Integer> nums = new ArrayList<>();
        for (int i = 1; i <= 5; i++) nums.add(i);
        for (Integer n : nums) {
            System.out.println("visit " + n);
            if (n == 2) nums.remove(n);
        }
        System.out.println(nums);
    }
}
