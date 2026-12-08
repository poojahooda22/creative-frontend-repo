class Vault {
    private int secret = 42;
}

public class Main {
    public static void main(String[] args) {
        Vault v = new Vault();
        System.out.println(v.secret);
    }
}
