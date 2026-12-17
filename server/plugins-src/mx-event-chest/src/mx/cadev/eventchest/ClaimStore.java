package mx.cadev.eventchest;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.bukkit.configuration.InvalidConfigurationException;
import org.bukkit.configuration.file.YamlConfiguration;

/**
 * Estado de claims: un flag por jugador por evento en claims/<uuid>.yml.
 * Ambos caminos (cofre y /reclamo) usan el mismo check-and-set.
 * Falla cerrado: un archivo ilegible NUNCA se trata como "sin claims".
 */
public final class ClaimStore {

    /** El estado en disco no se pudo leer o escribir. */
    public static final class ClaimStateException extends RuntimeException {

        private static final long serialVersionUID = 1L;

        ClaimStateException(String message, Throwable cause) {
            super(message, cause);
        }
    }

    private final File dir;

    public ClaimStore(File dir) {
        this.dir = dir;
    }

    /** Claims del jugador; lista vacía solo si el archivo no existe. */
    public synchronized List<String> claimed(UUID player) {
        File f = file(player);
        if (!f.isFile()) {
            return List.of();
        }
        try {
            YamlConfiguration y = new YamlConfiguration();
            y.load(f);
            return List.copyOf(y.getStringList("claimed"));
        } catch (IOException | InvalidConfigurationException | RuntimeException e) {
            throw new ClaimStateException("claim ilegible: " + f.getName(), e);
        }
    }

    public synchronized boolean has(UUID player, String kitId) {
        return claimed(player).contains(kitId);
    }

    /** Agrega el flag y persiste. false = no persistió o el estado era ilegible. */
    public synchronized boolean add(UUID player, String kitId) {
        List<String> claimed;
        try {
            claimed = new ArrayList<>(claimed(player));
        } catch (ClaimStateException e) {
            return false;
        }
        if (claimed.contains(kitId)) {
            return true;
        }
        claimed.add(kitId);
        return save(player, claimed);
    }

    /** Borra un flag (recuperación admin). false si no estaba o no persistió. */
    public synchronized boolean remove(UUID player, String kitId) {
        List<String> claimed;
        try {
            claimed = new ArrayList<>(claimed(player));
        } catch (ClaimStateException e) {
            return false;
        }
        if (!claimed.remove(kitId)) {
            return false;
        }
        return save(player, claimed);
    }

    private boolean save(UUID player, List<String> claimed) {
        File f = file(player);
        YamlConfiguration y = new YamlConfiguration();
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

    private File file(UUID player) {
        return new File(dir, player + ".yml");
    }
}
