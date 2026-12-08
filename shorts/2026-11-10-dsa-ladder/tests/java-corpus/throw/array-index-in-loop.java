public class Main {
    public static void main(String[] args) {
        int[] nums = {3, 1, 4, 1, 5};
        int sum = 0;
        for (int i = 0; i <= nums.length; i++) {
            sum += nums[i];
            System.out.println("sum " + sum);
        }
        System.out.println("total " + sum);
    }
}
