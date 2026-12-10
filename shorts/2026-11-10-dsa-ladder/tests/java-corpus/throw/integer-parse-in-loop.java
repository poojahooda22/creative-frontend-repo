public class Main {
    public static void main(String[] args) {
        String[] tokens = {"4", "15", "x9", "23"};
        int sum = 0;
        for (String t : tokens) {
            sum += Integer.parseInt(t);
            System.out.println("running " + sum);
        }
        System.out.println(sum);
    }
}
