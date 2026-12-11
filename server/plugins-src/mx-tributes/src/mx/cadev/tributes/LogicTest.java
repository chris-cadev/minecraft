package mx.cadev.tributes;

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
        // DeathCauses: cada causa comun tiene variante propia, raras al generico.
        // Sin conteo de en pie (survival con respawn): ninguna plantilla trae "quedan".
        for (String c : DeathCauses.COVERED) {
            String t = DeathCauses.template(c, false, false);
            check(!t.startsWith("Se nos fue"), "causa " + c + " deberia tener variante propia");
            check(!t.contains("quedan"), "causa " + c + " no debe traer conteo");
        }
        check(DeathCauses.template("CUSTOM_RARE_X", false, false).startsWith("Se nos fue"), "fallback generico");
        String pvp = DeathCauses.render(DeathCauses.template("ENTITY_ATTACK", true, false), "Pedro", "Luis", 11);
        check(pvp.contains("Pedro") && pvp.contains("Luis") && !pvp.contains("quedan"), "pvp incluye asesino: " + pvp);
        String fall = DeathCauses.render(DeathCauses.template("FALL", false, false), "Pedro", null, 11);
        check(fall.contains("Pedro") && !fall.contains("<caido>"), "sin placeholders crudos: " + fall);
        System.out.println("LogicTest OK: filtro + causas pasan");
    }
}
