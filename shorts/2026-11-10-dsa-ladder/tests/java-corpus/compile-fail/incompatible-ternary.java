public class Main {
    public static void main(String[] args) {
        boolean flag = args.length == 0;
        int x = flag ? 1 : "a";
        System.out.println(x);
    }
}
