package mx.cadev.tributes;

import java.util.Map;

/**
 * Catalogo de mensajes de muerte en espanol Tijuana casual, por causa.
 * Logica pura (keys String): testeable sin Bukkit. El listener traduce
 * DamageCause + asesino a estas keys.
 */
public final class DeathCauses {

    private DeathCauses() {}

    /** Resuelve plantilla segun causa y si hubo asesino jugador/mob. */
    public static String template(String cause, boolean killedByPlayer, boolean killedByMob) {
        if (killedByPlayer) {
            return switch (cause) {
                case "PROJECTILE" -> "El <asesino> flecho al <caido>, ni modo. Quedan <vivos> en pie.";
                case "MAGIC", "DRAGON_BREATH", "SONIC_BOOM" ->
                        "El <asesino> se echo al <caido> con magia, ni modo. Quedan <vivos> en pie.";
                default -> "El <asesino> se echo al <caido>, ni modo. Quedan <vivos> en pie.";
            };
        }
        if (killedByMob) {
            return "Un bicho se echo al <caido>, ni modo. Quedan <vivos> en pie.";
        }
        return switch (cause) {
            case "FALL" -> "El <caido> se dio un piso bien dado, ni modo. Quedan <vivos> en pie.";
            case "FIRE", "FIRE_TICK" -> "El <caido> se quemo, ni modo. Quedan <vivos> en pie.";
            case "LAVA" -> "El <caido> se dio un chapuzon en lava, ni modo. Quedan <vivos> en pie.";
            case "DROWNING" -> "El <caido> se ahogo, ni modo. Quedan <vivos> en pie.";
            case "SUFFOCATION" -> "El <caido> se quedo sin aire, ni modo. Quedan <vivos> en pie.";
            case "STARVATION" -> "El <caido> se murio de hambre, ni modo. Quedan <vivos> en pie.";
            case "LIGHTNING" -> "Le cayo un rayo al <caido>, ni modo. Quedan <vivos> en pie.";
            case "BLOCK_EXPLOSION", "ENTITY_EXPLOSION" ->
                    "El <caido> volo en pedazos, ni modo. Quedan <vivos> en pie.";
            case "PROJECTILE" -> "Flecharon al <caido>, ni modo. Quedan <vivos> en pie.";
            case "MAGIC", "POISON", "WITHER", "DRAGON_BREATH", "SONIC_BOOM" ->
                    "La magia se echo al <caido>, ni modo. Quedan <vivos> en pie.";
            case "VOID", "KILL" -> "El <caido> se fue al vacio, ni modo. Quedan <vivos> en pie.";
            case "FALLING_BLOCK", "CRAMMING" ->
                    "Aplastaron al <caido>, ni modo. Quedan <vivos> en pie.";
            case "HOT_FLOOR" -> "El <caido> piso donde no debia, ni modo. Quedan <vivos> en pie.";
            case "FREEZE" -> "El <caido> se congelo, ni modo. Quedan <vivos> en pie.";
            case "THORNS" -> "El <caido> se espino solo, ni modo. Quedan <vivos> en pie.";
            default -> "Se nos fue el <caido>, ni modo. Quedan <vivos> en pie.";
        };
    }

    public static String render(String template, String caido, String asesino, int vivos) {
        return template.replace("<caido>", caido == null ? "alguien" : caido)
                .replace("<asesino>", asesino == null ? "alguien" : asesino)
                .replace("<vivos>", String.valueOf(Math.max(0, vivos)));
    }

    /** Causas cubiertas con variante propia (el resto cae al generico). */
    public static final java.util.Set<String> COVERED = java.util.Set.of(
            "FALL", "FIRE", "FIRE_TICK", "LAVA", "DROWNING", "SUFFOCATION", "STARVATION",
            "LIGHTNING", "BLOCK_EXPLOSION", "ENTITY_EXPLOSION", "PROJECTILE", "MAGIC",
            "POISON", "WITHER", "DRAGON_BREATH", "SONIC_BOOM", "VOID", "KILL",
            "FALLING_BLOCK", "CRAMMING", "HOT_FLOOR", "FREEZE", "THORNS");

    public static Map<String, String> samples() {
        return Map.of(
                "FALL", template("FALL", false, false),
                "LAVA", template("LAVA", false, false),
                "PVP", template("ENTITY_ATTACK", true, false));
    }
}
