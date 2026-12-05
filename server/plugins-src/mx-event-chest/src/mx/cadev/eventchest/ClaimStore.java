package mx.cadev.eventchest;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.bukkit.configuration.file.YamlConfiguration;

/**
 * Estado de claims: un flag por jugador por evento en claims/<uuid>.yml.
 * Ambos caminos (cofre y /reclamo) usan el mismo check-and-set.
 */
public final class ClaimStore {

    private final File dir;

    public ClaimStore(File dir) {
        this.dir = dir;
    }

    public synchronized boolean has(UUID player, String kitId) {
        return load(player).contains(kitId);
    }

    /** Agrega el flag y persiste. false = no persistió (el claim debe rehusarse). */
    public synchronized boolean add(UUID player, String kitId) {
        File f = file(player);
        YamlConfiguration y = YamlConfiguration.loadConfiguration(f);
        List<String> claimed = new ArrayList<>(y.getStringList("claimed"));
        if (!claimed.contains(kitId)) {
            claimed.add(kitId);
        }
        y.set("claimed", claimed);
        try {
            if (!f.getParentFile().isDirectory() && !f.getParentFile().mkdirs()) {
                return false;
            }
            y.save(f);
            return true;
        } catch (IOException | IllegalArgumentException e) {
            return false;
        }
    }

    private List<String> load(UUID player) {
        File f = file(player);
        if (!f.isFile()) {
            return List.of();
        }
        return YamlConfiguration.loadConfiguration(f).getStringList("claimed");
    }

    private File file(UUID player) {
        return new File(dir, player + ".yml");
    }
}
