package mx.cadev.tributes;

import java.lang.reflect.Method;
import org.bukkit.World;
import org.bukkit.entity.Player;
import org.bukkit.plugin.java.JavaPlugin;

/** MxTributes: tributo en cielo al morir un jugador (survival-only). */
public final class MxTributes extends JavaPlugin {

    private TributeListener listener;

    @Override
    public void onEnable() {
        saveDefaultConfig();
        listener = new TributeListener(this);
        getServer().getPluginManager().registerEvents(listener, this);
        if (getCommand("mxtributes") != null) {
            getCommand("mxtributes").setExecutor((s, c, l, a) -> {
                s.sendMessage("MxTributes ON. DH=" + (HoloBridge.available() ? "si" : "no"));
                return true;
            });
        }
        // Reaper: borra holos trib-* que hayan quedado de un crash.
        try {
            Class<?> dhapi = Class.forName("eu.decentsoftware.holograms.api.DHAPI");
            Method m = dhapi.getMethod("getHolograms");
            Object col = m.invoke(null);
            if (col instanceof Iterable<?> it) {
                for (Object h : it) {
                    try {
                        String n = (String) h.getClass().getMethod("getName").invoke(h);
                        if (n != null && n.startsWith("trib-")) {
                            HoloBridge.delete(n);
                        }
                    } catch (Exception ignored) {
                    }
                }
            }
        } catch (Exception ignored) {
        }
        getLogger().info("MxTributes enabled.");
    }

    @Override
    public void onDisable() {
        if (listener != null) {
            listener.clearQueue();
        }
        getLogger().info("MxTributes disabled, cola descartada.");
    }

    /** Filtro A+B: superficie overworld, todo End, Nether nunca. */
    public static boolean canSee(Player p) {
        World w = p.getWorld();
        World.Environment env = w.getEnvironment();
        if (env == World.Environment.THE_END) {
            return true;
        }
        if (env == World.Environment.NETHER) {
            return false;
        }
        int y = p.getLocation().getBlockY();
        int highest = w.getHighestBlockYAt(p.getLocation());
        int sky;
        try {
            sky = p.getEyeLocation().getBlock().getLightFromSky();
        } catch (Exception e) {
            sky = 0;
        }
        return TributeLogic.shouldShowHolo(TributeLogic.Env.OVERWORLD, y, highest, sky);
    }
}
