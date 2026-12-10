import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Queue;
import java.util.Stack;
public class Main {
    static class TreeNode {
        int val; TreeNode left, right;
        TreeNode(int val) { this.val = val; }
    }
    static TreeNode build(Integer[] level) {
        if (level.length == 0 || level[0] == null) return null;
        TreeNode root = new TreeNode(level[0]);
        Queue<TreeNode> q = new ArrayDeque<>();
        q.add(root);
        int i = 1;
        while (!q.isEmpty() && i < level.length) {
            TreeNode n = q.poll();
            if (i < level.length && level[i] != null) {
                n.left = new TreeNode(level[i]);
                q.add(n.left);
            }
            i++;
            if (i < level.length && level[i] != null) {
                n.right = new TreeNode(level[i]);
                q.add(n.right);
            }
            i++;
        }
        return root;
    }
    static void inorder(TreeNode n, List<Integer> out) {
        if (n == null) return;
        inorder(n.left, out);
        out.add(n.val);
        inorder(n.right, out);
    }
    static void preorder(TreeNode n, List<Integer> out) {
        if (n == null) return;
        out.add(n.val);
        preorder(n.left, out);
        preorder(n.right, out);
    }
    static void postorder(TreeNode n, List<Integer> out) {
        if (n == null) return;
        postorder(n.left, out);
        postorder(n.right, out);
        out.add(n.val);
    }
    static List<Integer> inorderIter(TreeNode root) {
        List<Integer> out = new ArrayList<>();
        Stack<TreeNode> st = new Stack<>();
        TreeNode cur = root;
        while (cur != null || !st.isEmpty()) {
            while (cur != null) {
                st.push(cur);
                cur = cur.left;
            }
            cur = st.pop();
            out.add(cur.val);
            cur = cur.right;
        }
        return out;
    }
    static List<Integer> preorderIter(TreeNode root) {
        List<Integer> out = new ArrayList<>();
        Stack<TreeNode> st = new Stack<>();
        if (root != null) st.push(root);
        while (!st.isEmpty()) {
            TreeNode n = st.pop();
            out.add(n.val);
            if (n.right != null) st.push(n.right);
            if (n.left != null) st.push(n.left);
        }
        return out;
    }
    static List<List<Integer>> levels(TreeNode root) {
        List<List<Integer>> out = new ArrayList<>();
        Queue<TreeNode> q = new ArrayDeque<>();
        if (root != null) q.add(root);
        while (!q.isEmpty()) {
            List<Integer> row = new ArrayList<>();
            for (int s = q.size(); s > 0; s--) {
                TreeNode n = q.remove();
                row.add(n.val);
                if (n.left != null) q.add(n.left);
                if (n.right != null) q.add(n.right);
            }
            out.add(row);
        }
        return out;
    }
    static int height(TreeNode n) {
        return n == null ? 0 : 1 + Math.max(height(n.left), height(n.right));
    }
    static boolean isBst(TreeNode n, long lo, long hi) {
        if (n == null) return true;
        if (n.val <= lo || n.val >= hi) return false;
        return isBst(n.left, lo, n.val) && isBst(n.right, n.val, hi);
    }
    static TreeNode lca(TreeNode n, int a, int b) {
        if (n == null || n.val == a || n.val == b) return n;
        TreeNode l = lca(n.left, a, b), r = lca(n.right, a, b);
        if (l != null && r != null) return n;
        return l != null ? l : r;
    }
    public static void main(String[] args) {
        TreeNode t = build(new Integer[] {3, 9, 20, null, null, 15, 7});
        List<Integer> a = new ArrayList<>(), b = new ArrayList<>(), c = new ArrayList<>();
        inorder(t, a); preorder(t, b); postorder(t, c);
        System.out.println(a + " " + b + " " + c);
        System.out.println(inorderIter(t) + " " + preorderIter(t));
        System.out.println(levels(t) + " height " + height(t));
        System.out.println(levels(null) + " " + height(null) + " " + inorderIter(null));
        TreeNode bst = build(new Integer[] {8, 3, 10, 1, 6, null, 14, null, null, 4, 7, 13});
        System.out.println(isBst(bst, Long.MIN_VALUE, Long.MAX_VALUE) + " " + isBst(t, Long.MIN_VALUE, Long.MAX_VALUE));
        System.out.println(isBst(build(new Integer[] {2147483647}), Long.MIN_VALUE, Long.MAX_VALUE) + " " + isBst(build(new Integer[] {2, 2, 2}), Long.MIN_VALUE, Long.MAX_VALUE));
        System.out.println(lca(bst, 4, 7).val + " " + lca(bst, 1, 14).val + " " + lca(bst, 6, 4).val + " " + lca(bst, 13, 14).val);
    }
}
