import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> a = new ArrayList<>(List.of(10, 20, 30, 1, 2, 3));
        System.out.println("remove-index " + a.remove(1) + " " + a);
        System.out.println("remove-object " + a.remove(Integer.valueOf(30)) + " " + a);
        System.out.println("remove-object-missing " + a.remove(Integer.valueOf(999)) + " " + a);
        System.out.println("remove-small-index " + a.remove(0) + " " + a);
        Integer boxedOne = 1;
        System.out.println("remove-boxed-var " + a.remove(boxedOne) + " " + a);
        System.out.println("remove-cast " + a.remove((Object) 3) + " " + a);
        System.out.println("remove-index-last " + a.remove(a.size() - 1) + " " + a);
        List<String> s = new ArrayList<>(List.of("a", "b", "c", "b"));
        System.out.println("str-remove-object " + s.remove("b") + " " + s);
        System.out.println("str-remove-missing " + s.remove("z") + " " + s);
        System.out.println("str-remove-index " + s.remove(0) + " " + s);
        List<Character> c = new ArrayList<>(List.of('x', 'y', 'z'));
        System.out.println("char-remove-object " + c.remove(Character.valueOf('y')) + " " + c);
        char key = 'x';
        System.out.println("char-remove-primitive " + c.remove((Character) key) + " " + c);
        System.out.println("char-remove-index " + c.remove(0) + " " + c);
        List<Integer> fwd = new ArrayList<>(List.of(1, 2, 2, 3, 2, 4));
        for (int i = 0; i < fwd.size(); i++) {
            if (fwd.get(i) == 2) fwd.remove(i);
        }
        System.out.println("forward-skip " + fwd);
        List<Integer> fix = new ArrayList<>(List.of(1, 2, 2, 3, 2, 4));
        for (int i = 0; i < fix.size(); i++) {
            if (fix.get(i) == 2) fix.remove(i--);
        }
        System.out.println("forward-fixed " + fix);
        List<Integer> back = new ArrayList<>(List.of(1, 2, 2, 3, 2, 4));
        for (int i = back.size() - 1; i >= 0; i--) {
            if (back.get(i) == 2) back.remove(i);
        }
        System.out.println("backward " + back);
        List<Integer> ri = new ArrayList<>(List.of(1, 2, 3, 4, 5, 6));
        System.out.println("removeIf " + ri.removeIf(x -> x % 2 == 0) + " " + ri + " " + ri.removeIf(x -> x > 100) + " " + ri);
        List<Integer> ra = new ArrayList<>(List.of(1, 2, 3, 2, 4, 2));
        System.out.println("removeAll " + ra.removeAll(List.of(2, 9)) + " " + ra + " " + ra.removeAll(List.of(77)) + " " + ra);
        List<Integer> rt = new ArrayList<>(List.of(1, 2, 3, 2, 4, 2));
        System.out.println("retainAll " + rt.retainAll(List.of(2, 4)) + " " + rt + " " + rt.retainAll(List.of(2, 4, 5)) + " " + rt);
        System.out.println("retainAll-empty " + rt.retainAll(new ArrayList<Integer>()) + " " + rt + " " + rt.isEmpty());
        List<Integer> q = new ArrayList<>(List.of(5, 6, 7));
        System.out.println("remove-first-loop");
        while (!q.isEmpty()) {
            int head = q.remove(0);
            System.out.println("  took " + head + " left " + q);
        }
        List<Integer> last = new ArrayList<>(List.of(5, 6, 7));
        while (!last.isEmpty()) System.out.print(last.remove(last.size() - 1) + " ");
        System.out.println();
        List<Integer> vals = new ArrayList<>(List.of(300, 300));
        System.out.println("remove-300 " + vals.remove(Integer.valueOf(300)) + " " + vals + " " + vals.contains(300));
        try {
            new ArrayList<Integer>().remove(0);
        } catch (IndexOutOfBoundsException e) {
            System.out.println("remove-empty " + e.getMessage());
        }
        try {
            List<Integer> cm = new ArrayList<>(List.of(1, 2, 3));
            for (Integer v : cm) if (v == 1) cm.remove(v);
        } catch (ConcurrentModificationException e) {
            System.out.println("remove-in-foreach ConcurrentModificationException");
        }
        List<Integer> penultimate = new ArrayList<>(List.of(1, 2, 3));
        for (Integer v : penultimate) if (v == 2) penultimate.remove(v);
        System.out.println("remove-second-last-in-foreach " + penultimate);
    }
}
