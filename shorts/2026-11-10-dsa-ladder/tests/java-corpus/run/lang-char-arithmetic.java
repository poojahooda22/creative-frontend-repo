public class Main {
    static char next(char c) { return (char) (c + 1); }
    static int toInt(char c) { return c; }
    public static void main(String[] args) {
        char a = 'a';
        System.out.println("a " + a);
        System.out.println("a+1 " + (a + 1));
        System.out.println("(char)(a+1) " + (char) (a + 1));
        System.out.println("a+a " + (a + a));
        System.out.println("a+\"\" " + (a + ""));
        System.out.println("\"\"+a+1 " + "" + a + 1);
        System.out.println("a+1+\"\" " + (a + 1) + "");
        System.out.println('a' + 'b' + "c");
        System.out.println("c" + 'a' + 'b');
        System.out.println('a' + "b" + 'c');
        System.out.println("z-a " + ('z' - 'a'));
        System.out.println("A-a " + ('A' - 'a'));
        System.out.println("digit " + ('7' - '0') + " " + (char) ('0' + 7) + " " + ('0' + 7));
        char c = 'x';
        c++;
        System.out.println("c++ " + c);
        c += 2;
        System.out.println("c+=2 " + c + " " + (int) c);
        c--;
        System.out.println("c-- " + c);
        c = 'A';
        c += 'a' - 'A';
        System.out.println("lower " + c);
        c = (char) (c - 32);
        System.out.println("upper " + c);
        c = 65535;
        c++;
        System.out.println("wrap " + (int) c);
        c = 0;
        c--;
        System.out.println("wrap-neg " + (int) c);
        System.out.println("cmp " + ('a' < 'b') + " " + ('a' == 97) + " " + ('a' > 'B') + " " + (a >= 'a' && a <= 'z'));
        System.out.println("next " + next('y') + next('z') + " " + toInt('A'));
        int[] counts = new int[26];
        String word = "banana";
        for (int i = 0; i < word.length(); i++) counts[word.charAt(i) - 'a']++;
        for (int i = 0; i < 26; i++) if (counts[i] > 0) System.out.println("count " + (char) ('a' + i) + " " + counts[i]);
        int[] byChar = new int[128];
        byChar['A'] = 1;
        byChar['z']++;
        System.out.println("byChar " + byChar[65] + " " + byChar[122] + " " + byChar['A']);
        switch (a) {
            case 'a': System.out.println("sw a"); break;
            case 98: System.out.println("sw 98"); break;
            default: System.out.println("sw other");
        }
        char grade = 'B';
        switch (grade) {
            case 'A':
            case 'B':
                System.out.println("good");
            case 'C':
                System.out.println("pass");
                break;
            default:
                System.out.println("fail");
        }
        StringBuilder sb = new StringBuilder();
        for (char ch = 'a'; ch <= 'e'; ch++) sb.append(ch);
        for (char ch = 'e'; ch >= 'a'; ch -= 2) sb.append(ch);
        sb.append((char) 66).append(67).append('D').append((int) 'D').append((char) ('a' + 2));
        System.out.println("sb " + sb);
        String s = "hello";
        char first = s.charAt(0);
        System.out.println("first " + first + " " + (first - 'a') + " " + (char) (first - 32) + " " + (first + 0));
        char[] cs = {'d', 'a', 'c', 'b'};
        char t = cs[0]; cs[0] = cs[1]; cs[1] = t;
        System.out.println("cs " + cs[0] + cs[1] + cs[2] + cs[3] + " " + String.valueOf(cs) + " " + new String(cs));
        System.out.println("max " + (char) Math.max('a', 'q') + " " + Math.max('a', 'q') + " " + Math.min('a', 1));
        char u = 'a';
        u *= 2;
        System.out.println("u " + (int) u);
        System.out.println("ternary " + (true ? 'x' : 0) + " " + (false ? 1 : 'y') + " " + (true ? 'x' : a + 1));
        System.out.println("cc " + (char) 0x41 + " " + (int) '\n' + " " + (int) '\t' + " " + (int) '\\' + " " + (int) '\'');
    }
}
