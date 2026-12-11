package mx.cadev.tributes;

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
}
