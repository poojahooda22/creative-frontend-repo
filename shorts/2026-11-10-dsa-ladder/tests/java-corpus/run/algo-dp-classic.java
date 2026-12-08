import java.util.Arrays;

public class Main {
    static int climb(int n) {
        int a = 1, b = 1;
        for (int i = 2; i <= n; i++) {
            int t = a + b;
            a = b;
            b = t;
        }
        return b;
    }

    static int coinChange(int[] coins, int amount) {
        int[] dp = new int[amount + 1];
        Arrays.fill(dp, amount + 1);
        dp[0] = 0;
        for (int x = 1; x <= amount; x++) {
            for (int c : coins) {
                if (c <= x) dp[x] = Math.min(dp[x], dp[x - c] + 1);
            }
        }
        return dp[amount] > amount ? -1 : dp[amount];
    }

    static int lis(int[] a) {
        if (a.length == 0) return 0;
        int[] dp = new int[a.length];
        int best = 1;
        for (int i = 0; i < a.length; i++) {
            dp[i] = 1;
            for (int j = 0; j < i; j++) {
                if (a[j] < a[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
            }
            best = Math.max(best, dp[i]);
        }
        return best;
    }

    static int lcs(String x, String y) {
        int[][] dp = new int[x.length() + 1][y.length() + 1];
        for (int i = 1; i <= x.length(); i++) {
            for (int j = 1; j <= y.length(); j++) {
                if (x.charAt(i - 1) == y.charAt(j - 1)) dp[i][j] = dp[i - 1][j - 1] + 1;
                else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
            }
        }
        return dp[x.length()][y.length()];
    }

    static int editDistance(String a, String b) {
        int[][] dp = new int[a.length() + 1][b.length() + 1];
        for (int i = 0; i <= a.length(); i++) dp[i][0] = i;
        for (int j = 0; j <= b.length(); j++) dp[0][j] = j;
        for (int i = 1; i <= a.length(); i++) {
            for (int j = 1; j <= b.length(); j++) {
                int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                dp[i][j] = Math.min(dp[i - 1][j - 1] + cost, Math.min(dp[i - 1][j], dp[i][j - 1]) + 1);
            }
        }
        return dp[a.length()][b.length()];
    }

    static int knapsack2d(int[] w, int[] v, int cap) {
        int[][] dp = new int[w.length + 1][cap + 1];
        for (int i = 1; i <= w.length; i++) {
            for (int c = 0; c <= cap; c++) {
                dp[i][c] = dp[i - 1][c];
                if (w[i - 1] <= c) dp[i][c] = Math.max(dp[i][c], dp[i - 1][c - w[i - 1]] + v[i - 1]);
            }
        }
        return dp[w.length][cap];
    }

    static int knapsack1d(int[] w, int[] v, int cap) {
        int[] dp = new int[cap + 1];
        for (int i = 0; i < w.length; i++) {
            for (int c = cap; c >= w[i]; c--) dp[c] = Math.max(dp[c], dp[c - w[i]] + v[i]);
        }
        return dp[cap];
    }

    public static void main(String[] args) {
        for (int n : new int[] {0, 1, 2, 5, 30, 45}) System.out.println("climb " + n + " = " + climb(n));
        System.out.println(coinChange(new int[] {1, 2, 5}, 11));
        System.out.println(coinChange(new int[] {2}, 3));
        System.out.println(coinChange(new int[] {1}, 0));
        System.out.println(coinChange(new int[0], 5));
        System.out.println(lis(new int[] {10, 9, 2, 5, 3, 7, 101, 18}));
        System.out.println(lis(new int[] {7, 7, 7}));
        System.out.println(lis(new int[] {-3}) + " " + lis(new int[0]));
        System.out.println(lcs("abcde", "ace") + " " + lcs("abc", "def") + " " + lcs("", "x") + " " + lcs("AGGTAB", "GXTXAYB"));
        System.out.println(editDistance("horse", "ros") + " " + editDistance("", "abc") + " " + editDistance("same", "same") + " " + editDistance("intention", "execution"));
        int[] w = {1, 3, 4, 5}, v = {1, 4, 5, 7};
        System.out.println(knapsack2d(w, v, 7) + " " + knapsack1d(w, v, 7));
        System.out.println(knapsack2d(w, v, 0) + " " + knapsack1d(w, v, 0));
        System.out.println(knapsack2d(new int[0], new int[0], 5) + " " + knapsack1d(new int[0], new int[0], 5));
    }
}
