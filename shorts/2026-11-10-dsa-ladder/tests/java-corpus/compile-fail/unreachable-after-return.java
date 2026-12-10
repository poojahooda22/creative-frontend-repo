public class Main {
    static int f(int x) {
        return x + 1;
        System.out.println("never");
    }

    public static void main(String[] args) {
        System.out.println(f(1));
    }
}
