package mx.cadev.tributes;

import java.util.List;

/** Test plano de logica pura (sin Bukkit): corre con java tras javac. */
public final class LogicTest {

    static void check(boolean b, String msg) {
        if (!b) {
            throw new AssertionError(msg);
        }
    }

    public static void main(String[] args) {
        // shouldShowHolo
        check(TributeLogic.shouldShowHolo(TributeLogic.Env.OVERWORLD, 70, 70, 15), "superficie de dia");
        check(TributeLogic.shouldShowHolo(TributeLogic.Env.OVERWORLD, 70, 70, 5), "superficie de noche>0");
        check(!TributeLogic.shouldShowHolo(TributeLogic.Env.OVERWORLD, 50, 70, 15), "cueva");
        check(!TributeLogic.shouldShowHolo(TributeLogic.Env.OVERWORLD, 70, 70, 0), "techado");
        check(TributeLogic.shouldShowHolo(TributeLogic.Env.THE_END, 10, 100, 0), "end siempre");
        check(!TributeLogic.shouldShowHolo(TributeLogic.Env.NETHER, 60, 60, 15), "nether nunca");
        // cluster
        var pts = List.of(new TributeLogic.Point(0, 0), new TributeLogic.Point(3, 0), new TributeLogic.Point(200, 0));
        var g = TributeLogic.cluster(pts, 8);
        check(g.size() == 2, "2 clusters, got " + g.size());
        check(g.get(0).size() == 2 || g.get(1).size() == 2, "juntos en mismo cluster");
        var pts3 = List.of(new TributeLogic.Point(0, 0), new TributeLogic.Point(100, 0), new TributeLogic.Point(200, 0));
        check(TributeLogic.cluster(pts3, 8).size() == 3, "3 separados");
        // DeathCauses: cada causa comun tiene variante propia, raras al generico
        for (String c : DeathCauses.COVERED) {
            String t = DeathCauses.template(c, false, false);
            check(!t.startsWith("Se nos fue"), "causa " + c + " deberia tener variante propia");
        }
        check(DeathCauses.template("CUSTOM_RARE_X", false, false).startsWith("Se nos fue"), "fallback generico");
        String pvp = DeathCauses.render(DeathCauses.template("ENTITY_ATTACK", true, false), "Pedro", "Luis", 11);
        check(pvp.contains("Pedro") && pvp.contains("Luis") && pvp.contains("11"), "pvp incluye asesino: " + pvp);
        String fall = DeathCauses.render(DeathCauses.template("FALL", false, false), "Pedro", null, 11);
        check(fall.contains("Pedro") && !fall.contains("<caido>"), "sin placeholders crudos: " + fall);
        System.out.println("LogicTest OK: filtro + clusters + causas pasan");
    }
}
