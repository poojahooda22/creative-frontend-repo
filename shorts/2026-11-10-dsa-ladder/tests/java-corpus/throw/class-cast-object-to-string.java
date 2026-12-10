public class Main {
    public static void main(String[] args) {
        Object o = Integer.valueOf(42);
        System.out.println("holding " + o);
        String s = (String) o;
        System.out.println(s);
    }
}
