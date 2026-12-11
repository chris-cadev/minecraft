package mx.cadev.tributes;

import java.util.List;
import java.util.function.Consumer;

/**
 * Puente a DecentHolograms via reflexion: sin dependencia dura de compilacion.
 * Todo fallo se reporta al warnSink (el plugin lo conecta a su logger):
 * un holo invisible siempre deja evidencia en el log, nunca silencio.
 */
public final class HoloBridge {

    private HoloBridge() {}

    private static volatile Consumer<String> warnSink = System.err::println;

    public static void setWarnSink(Consumer<String> sink) {
        if (sink != null) {
            warnSink = sink;
        }
    }

    private static void warn(String msg, Exception e) {
        try {
            Throwable t = e;
            while (t instanceof java.lang.reflect.InvocationTargetException && t.getCause() != null) {
                t = t.getCause();
            }
            warnSink.accept("[MxTributes:Holo] " + msg + (t == null ? "" : " <- " + t));
        } catch (Exception ignored) {
        }
    }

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
            warn("create fallo para '" + name + "'", e);
            return null;
        }
    }

    /** Agrega una linea de texto al holo (firma exacta: sin ambiguedad de overloads). */
    public static void addLine(Object holo, String line) {
        if (holo == null || line == null) {
            return;
        }
        try {
            Class<?> dhapi = Class.forName("eu.decentsoftware.holograms.api.DHAPI");
            dhapi.getMethod("addHologramLine", holoClass(), String.class).invoke(null, holo, line);
        } catch (Exception e) {
            warn("addHologramLine(String) fallo", e);
        }
    }

    /** Agrega una linea de item (ej. cabeza de jugador) al holo (firma exacta). */
    public static void addItem(Object holo, org.bukkit.inventory.ItemStack item) {
        if (holo == null || item == null) {
            return;
        }
        try {
            Class<?> dhapi = Class.forName("eu.decentsoftware.holograms.api.DHAPI");
            dhapi.getMethod("addHologramLine", holoClass(), org.bukkit.inventory.ItemStack.class)
                    .invoke(null, holo, item);
        } catch (Exception e) {
            warn("addHologramLine(ItemStack) fallo", e);
        }
    }

    private static Class<?> holoClass() throws ClassNotFoundException {
        return Class.forName("eu.decentsoftware.holograms.api.holograms.Hologram");
    }

    public static void showTo(Object holo, org.bukkit.entity.Player p) {
        if (holo == null || p == null) {
            return;
        }
        try {
            holo.getClass().getMethod("setShowPlayer", org.bukkit.entity.Player.class).invoke(holo, p);
        } catch (Exception e) {
            warn("showTo fallo para " + p.getName(), e);
        }
    }

    /** Refresca el holo tras agregar lineas/visibilidad (best-effort). */
    public static void update(String name) {
        if (name == null) {
            return;
        }
        try {
            Class<?> dhapi = Class.forName("eu.decentsoftware.holograms.api.DHAPI");
            dhapi.getMethod("updateHologram", String.class).invoke(null, name);
        } catch (NoSuchMethodException e) {
            // DH sin updateHologram: los cambios ya son en vivo, nada que hacer.
        } catch (Exception e) {
            warn("update fallo para '" + name + "'", e);
        }
    }

    /** Marca el holo como no persistente (setSaveToFile existe en DH 2.10). */
    public static void setNonPersistent(Object holo) {
        if (holo == null) {
            return;
        }
        for (String m : new String[] {"setSaveToFile", "setPersistent"}) {
            try {
                holo.getClass().getMethod(m, boolean.class).invoke(holo, false);
                return;
            } catch (NoSuchMethodException e) {
                // Probar siguiente nombre.
            } catch (Exception e) {
                warn(m + " fallo", e);
                return;
            }
        }
        warn("setNonPersistent: sin metodo compatible", null);
    }

    public static void delete(String name) {
        if (name == null) {
            return;
        }
        try {
            Class<?> dhapi = Class.forName("eu.decentsoftware.holograms.api.DHAPI");
            java.lang.reflect.Method m = dhapi.getMethod("removeHologram", String.class);
            m.invoke(null, name);
        } catch (Exception e) {
            warn("delete fallo para '" + name + "'", e);
        }
    }

    /** Nombres de todos los holos registrados (via HologramManager real). */
    public static List<String> allNames() {
        try {
            Class<?> api = Class.forName("eu.decentsoftware.holograms.api.DecentHologramsAPI");
            Object inst = api.getMethod("get").invoke(null);
            Object mgr = inst.getClass().getMethod("getHologramManager").invoke(inst);
            Object names = mgr.getClass().getMethod("getHologramNames").invoke(mgr);
            if (names instanceof java.util.Collection<?> c) {
                java.util.List<String> out = new java.util.ArrayList<>();
                for (Object n : c) {
                    if (n instanceof String s) {
                        out.add(s);
                    }
                }
                return out;
            }
        } catch (Exception e) {
            warn("allNames fallo", e);
        }
        return List.of();
    }
}
