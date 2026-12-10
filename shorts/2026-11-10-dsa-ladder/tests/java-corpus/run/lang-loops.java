public class Main {
    public static void main(String[] args) {
        for (int i = 0, j = 10; i < j; i += 3, j -= 2) System.out.println("two-vars " + i + " " + j);
        int k;
        for (k = 0; k < 3; k++) { }
        System.out.println("after-for " + k);
        int w = 0;
        while (w < 3) w++;
        System.out.println("while " + w);
        int z = 100;
        while (z < 3) { System.out.println("never"); z++; }
        System.out.println("zero-iter " + z);
        int d = 100;
        do { d++; } while (d < 3);
        System.out.println("do-once " + d);
        for (int i = 5; i < 5; i++) System.out.println("never");
        for (int i = 0; i < 0; i++) System.out.println("never");
        outer:
        for (int i = 0; i < 4; i++) {
            for (int j = 0; j < 4; j++) {
                if (j == 2) continue outer;
                if (i == 3) break outer;
                System.out.println("lab " + i + "," + j);
            }
        }
        int found = -1;
        search:
        for (int i = 1; i < 10; i++) {
            for (int j = 1; j < 10; j++) {
                if (i * j == 42) { found = i * 10 + j; break search; }
            }
        }
        System.out.println("found " + found);
        block:
        {
            System.out.println("in-block");
            if (found > 0) break block;
            System.out.println("skipped");
        }
        int n = 0;
        loop:
        while (true) {
            n++;
            switch (n) {
                case 1: continue loop;
                case 4: break loop;
                default: System.out.println("sw-in-loop " + n);
            }
        }
        System.out.println("n " + n);
        int[][] grid = {{1, 2, 3}, {4, 5}, {}, {6}};
        int sum = 0;
        for (int[] row : grid) for (int v : row) sum += v;
        System.out.println("grid-sum " + sum);
        for (int[] row : grid) {
            StringBuilder sb = new StringBuilder();
            for (int v : row) sb.append(v).append(';');
            System.out.println("row [" + sb + "] " + row.length);
        }
        int[] arr = {1, 2, 3};
        for (int v : arr) { v *= 10; }
        System.out.println("copy-semantics " + arr[0] + arr[1] + arr[2]);
        for (int idx = 0; idx < arr.length; idx++) arr[idx] *= 10;
        System.out.println("indexed " + arr[0] + arr[1] + arr[2]);
        String[] words = {"a", "bb", "ccc"};
        for (String s : words) System.out.println("word " + s + s.length());
        int total = 0;
        for (int i = 0; i < 5; i++) { if (i % 2 == 0) continue; total += i; }
        System.out.println("odd-total " + total);
        int c = 0;
        for (;;) { if (++c >= 4) break; }
        System.out.println("infinite " + c);
        for (int i = 10; i > 0; i /= 2) System.out.print(i + " ");
        System.out.println();
        for (long L = 1; L < 1000000000000L; L *= 1000) System.out.print(L + " ");
        System.out.println();
        for (char ch = 'a'; ch < 'e'; ch++) System.out.print(ch);
        System.out.println();
        for (double x = 0; x < 1; x += 0.25) System.out.print(x + " ");
        System.out.println();
        int i2 = 0;
        while (i2++ < 3) System.out.print("w" + i2 + " ");
        System.out.println("end " + i2);
        int dd = 3;
        do System.out.print("d" + dd + " "); while (--dd > 0);
        System.out.println();
        int tri = 0;
        for (int i = 0; i < 5; i++) for (int j = 0; j <= i; j++) tri++;
        System.out.println("tri " + tri);
        int shadow = 7;
        for (int i = 0; i < 2; i++) { int shadowInner = shadow + i; shadow = shadowInner; }
        System.out.println("shadow " + shadow);
    }
}
