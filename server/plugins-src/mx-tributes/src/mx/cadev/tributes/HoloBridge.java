package mx.cadev.tributes;

import java.util.List;

/** Puente a DecentHolograms via reflexion: sin dependencia dura de compilacion. */
public final class HoloBridge {

    private HoloBridge() {}

    public static boolean available() {
        try {
            Class.forName("eu.decentsoftware.holograms.api.DHAPI");
            return true;
        } catch (ClassNotFoundException e) {
            return false;
        }
    }

    /** Crea holo no persistente y devuelve el objeto, o null si DH no esta. */
    public static Object create(String name, org.bukkit.Location loc, List<String> lines) {
        try {
            Class<?> dhapi = Class.forName("eu.decentsoftware.holograms.api.DHAPI");
            java.lang.reflect.Method m = dhapi.getMethod("createHologram", String.class, org.bukkit.Location.class, List.class);
            Object holo = m.invoke(null, name, loc, lines);
            // Solo visible a miembros: default false + show por jugador.
            holo.getClass().getMethod("setDefaultVisibleState", boolean.class).invoke(holo, false);
            return holo;
        } catch (Exception e) {
            return null;
        }
    }

    /** Agrega una linea de texto al holo (busca la firma disponible por reflexion). */
    public static void addLine(Object holo, String line) {
        invokeLine(holo, "addHologramLine", line);
    }

    /** Agrega una linea de item (ej. cabeza de jugador) al holo. */
    public static void addItem(Object holo, org.bukkit.inventory.ItemStack item) {
        invokeLine(holo, "addHologramLine", item);
    }

    private static void invokeLine(Object holo, String method, Object arg) {
        if (holo == null || arg == null) {
            return;
        }
        try {
            Class<?> dhapi = Class.forName("eu.decentsoftware.holograms.api.DHAPI");
            for (java.lang.reflect.Method m : dhapi.getMethods()) {
                if (!m.getName().equals(method)) {
                    continue;
                }
                Class<?>[] ps = m.getParameterTypes();
                if (ps.length == 2 && ps[1].isInstance(arg)) {
                    m.invoke(null, holo, arg);
                    return;
                }
                if (ps.length == 3 && ps[1] == int.class && ps[2].isInstance(arg)) {
                    m.invoke(null, holo, 0, arg);
                    return;
                }
            }
        } catch (Exception ignored) {
        }
    }

    public static void showTo(Object holo, org.bukkit.entity.Player p) {
        try {
            holo.getClass().getMethod("setShowPlayer", org.bukkit.entity.Player.class).invoke(holo, p);
        } catch (Exception ignored) {
        }
    }

    public static void delete(String name) {
        try {
            Class<?> dhapi = Class.forName("eu.decentsoftware.holograms.api.DHAPI");
            java.lang.reflect.Method m = dhapi.getMethod("removeHologram", String.class);
            m.invoke(null, name);
        } catch (Exception ignored) {
        }
    }
}
