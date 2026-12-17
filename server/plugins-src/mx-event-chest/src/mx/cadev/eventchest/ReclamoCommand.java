package mx.cadev.eventchest;

import java.util.List;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.block.Block;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemStack;

/** /reclamo: lote base del evento activo donde esté el jugador (sin bonus presencial). */
public final class ReclamoCommand implements CommandExecutor {

    private final MxEventChest plugin;

    public ReclamoCommand(MxEventChest plugin) {
        this.plugin = plugin;
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (!(sender instanceof Player)) {
            sender.sendMessage("Solo jugadores.");
            return true;
        }
        if (args.length > 0) {
            sender.sendMessage("Uso: /reclamo");
            return true;
        }
        Player p = (Player) sender;
        String kitId;
        try {
            kitId = resolveKit(p);
        } catch (ClaimException e) {
            p.sendMessage(plugin.msg(e.key(), e.kitId()));
            return true;
        }
        try {
            List<ItemStack> base = plugin.loadBaseItems(kitId);
            if (base.isEmpty()) {
                p.sendMessage(plugin.msg("misconfigured", kitId));
                return true;
            }
            if (!plugin.markClaimed(p, kitId)) {
                p.sendMessage(plugin.msg("misconfigured", kitId));
                return true;
            }
            plugin.giveItems(p, base);
            p.sendMessage(plugin.msg("claimed-remote", kitId));
            return true;
        } catch (RuntimeException e) {
            plugin.getLogger().warning("/reclamo falló para " + p.getName() + ": " + e);
            p.sendMessage(plugin.msg("misconfigured", kitId));
            return true;
        }
    }

    private String resolveKit(Player p) throws ClaimException {
        ActiveEvent active = plugin.activeForClaim();
        if (active.status() == ActiveEvent.Status.MISCONFIGURED) {
            throw new ClaimException("misconfigured", null);
        }
        if (active.status() != ActiveEvent.Status.ACTIVE) {
            throw new ClaimException("no-active", null);
        }
        String kitId = active.kit();
        try {
            if (plugin.hasClaimed(p, kitId)) {
                throw new ClaimException("already-claimed", kitId);
            }
        } catch (ClaimStore.ClaimStateException e) {
            plugin.getLogger().warning("Claim ilegible de " + p.getName() + ": " + e.getMessage());
            throw new ClaimException("misconfigured", kitId);
        }
        return kitId;
    }

    static final class ClaimException extends Exception {
        private static final long serialVersionUID = 1L;

        private final String key;
        private final String kitId;

        ClaimException(String key, String kitId) {
            super("claim rechazado: " + key);
            this.key = key;
            this.kitId = kitId;
        }

        String key() {
            return key;
        }

        String kitId() {
            return kitId;
        }
    }
}
