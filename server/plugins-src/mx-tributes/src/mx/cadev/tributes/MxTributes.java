package mx.cadev.tributes;

import org.bukkit.World;
import org.bukkit.entity.Player;
import org.bukkit.plugin.java.JavaPlugin;

/** MxTributes: tributo en cielo al morir un jugador (survival-only). */
public final class MxTributes extends JavaPlugin {

    private TributeListener listener;

    @Override
    public void onEnable() {
        saveDefaultConfig();
        HoloBridge.setWarnSink(msg -> getLogger().warning(msg));
        listener = new TributeListener(this);
        getServer().getPluginManager().registerEvents(listener, this);
        if (getCommand("mxtributes") != null) {
            getCommand("mxtributes").setExecutor((s, c, l, a) -> {
                s.sendMessage("MxTributes ON. DH=" + (HoloBridge.available() ? "si" : "no"));
                return true;
            });
        }
        // Reaper diferido 5s: DH puede habilitarse despues que nosotros
        // (softdepend ayuda, pero el delay lo garantiza). Borra trib-* de un crash.
        getServer().getScheduler().runTaskLater(this, () -> {
            int swept = 0;
            for (String n : HoloBridge.allNames()) {
                if (n != null && n.startsWith("trib-")) {
                    HoloBridge.delete(n);
                    swept++;
                }
            }
            if (swept > 0) {
                getLogger().warning("Reaper: borrados " + swept + " holos trib-* huerfanos.");
            }
        }, 100L);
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
