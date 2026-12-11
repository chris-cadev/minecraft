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
            warn(method + ": sin firma compatible para " + arg.getClass().getSimpleName(), null);
        } catch (Exception e) {
            warn(method + " fallo", e);
        }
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
