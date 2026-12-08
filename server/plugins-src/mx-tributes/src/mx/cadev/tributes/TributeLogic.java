package mx.cadev.tributes;

import java.util.ArrayList;
import java.util.List;

/** Logica pura sin Bukkit: testeable con javac/java plano. */
public final class TributeLogic {

    private TributeLogic() {}

    public enum Env { OVERWORLD, NETHER, THE_END }

    /** A+B: superficie si cerca del bloque mas alto Y con luz de cielo. End siempre true, Nether siempre false. */
    public static boolean shouldShowHolo(Env env, int y, int highestY, int skyLight) {
        if (env == Env.THE_END) {
            return true;
        }
        if (env == Env.NETHER) {
            return false;
        }
        return y >= highestY - 2 && skyLight > 0;
    }

    public record Point(double x, double z) {}

    /** Agrupa indices de puntos a distancia euclidiana <= r. O(n2), n chico. */
    public static List<List<Integer>> cluster(List<Point> pts, double r) {
        int n = pts.size();
        int[] parent = new int[n];
        for (int i = 0; i < n; i++) {
            parent[i] = i;
        }
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                double dx = pts.get(i).x() - pts.get(j).x();
                double dz = pts.get(i).z() - pts.get(j).z();
                if (Math.hypot(dx, dz) <= r) {
                    union(parent, i, j);
                }
            }
        }
        java.util.Map<Integer, List<Integer>> groups = new java.util.LinkedHashMap<>();
        for (int i = 0; i < n; i++) {
            int root = find(parent, i);
            groups.computeIfAbsent(root, k -> new ArrayList<>()).add(i);
        }
        return new ArrayList<>(groups.values());
    }

    private static int find(int[] p, int i) {
        while (p[i] != i) {
            p[i] = p[p[i]];
            i = p[i];
        }
        return i;
    }

    private static void union(int[] p, int a, int b) {
        p[find(p, a)] = find(p, b);
    }
}
