package mx.cadev.eventchest;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.block.Block;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.block.BlockBreakEvent;
import org.bukkit.event.block.BlockExplodeEvent;
import org.bukkit.event.block.BlockPistonExtendEvent;
import org.bukkit.event.block.BlockPistonRetractEvent;
import org.bukkit.event.entity.EntityExplodeEvent;
import org.bukkit.event.inventory.InventoryCloseEvent;
import org.bukkit.event.inventory.InventoryMoveItemEvent;
import org.bukkit.event.player.PlayerInteractEvent;
import org.bukkit.inventory.Inventory;
import org.bukkit.inventory.InventoryHolder;
import org.bukkit.inventory.ItemStack;

/**
 * Cofre del evento: al abrirlo muestra un inventario virtual con base + bonus.
 * El claim se consume al cerrar (sobrantes van al jugador). Protección total
 * del bloque físico: nadie lo rompe, vacía, explota ni mueve.
 */
public final class ChestListener implements Listener {

    private final MxEventChest plugin;
    private final Map<UUID, String> pending = new HashMap<>();

    public ChestListener(MxEventChest plugin) {
        this.plugin = plugin;
    }

    private boolean isEventChest(Block b) {
        if (b == null || b.getType() != Material.CHEST) {
            return false;
        }
        Location l = b.getLocation();
        return l.getWorld() != null
                && l.getWorld().getName().equals(plugin.chestWorld())
                && l.getBlockX() == plugin.chestX()
                && l.getBlockY() == plugin.chestY()
                && l.getBlockZ() == plugin.chestZ();
    }

    private boolean isEventChestHolder(InventoryHolder holder) {
        if (holder instanceof org.bukkit.inventory.BlockInventoryHolder) {
            return isEventChest(((org.bukkit.inventory.BlockInventoryHolder) holder).getBlock());
        }
        return false;
    }

    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onInteract(PlayerInteractEvent e) {
        if (!e.hasBlock() || !e.getAction().isRightClick()) {
            return;
        }
        if (!isEventChest(e.getClickedBlock())) {
            return;
        }
        e.setCancelled(true);
        Player p = e.getPlayer();
        ActiveEvent active = plugin.activeForClaim();
        if (active.status() == ActiveEvent.Status.MISCONFIGURED) {
            p.sendMessage(plugin.msg("misconfigured", null));
            return;
        }
        if (active.status() != ActiveEvent.Status.ACTIVE) {
            p.sendMessage(plugin.msg("no-active", null));
            return;
        }
        String kitId = active.kit();
        try {
            if (plugin.hasClaimed(p, kitId)) {
                p.sendMessage(plugin.msg("already-claimed", kitId));
                return;
            }
        } catch (ClaimStore.ClaimStateException ex) {
            plugin.getLogger().warning("Claim ilegible de " + p.getName() + ": " + ex.getMessage());
            p.sendMessage(plugin.msg("misconfigured", kitId));
            return;
        }
        java.util.List<ItemStack> items;
        try {
            items = new java.util.ArrayList<>(plugin.loadBaseItems(kitId));
            items.addAll(plugin.loadBonusItems(kitId));
        } catch (RuntimeException ex) {
            plugin.getLogger().warning("Claim falló al armar loot para " + p.getName() + ": " + ex);
            p.sendMessage(plugin.msg("misconfigured", kitId));
            return;
        }
        if (items.isEmpty()) {
            p.sendMessage(plugin.msg("misconfigured", kitId));
            return;
        }
        int size = Math.min(54, Math.max(9, ((items.size() + 8) / 9) * 9));
        ClaimHolder holder = new ClaimHolder(kitId);
        Inventory view =
                plugin.getServer()
                        .createInventory(holder, size, plugin.msg("inventory-title", kitId));
        holder.bind(view);
        for (ItemStack it : items) {
            view.addItem(it);
        }
        pending.put(p.getUniqueId(), kitId);
        p.openInventory(view);
    }

    @EventHandler(priority = EventPriority.MONITOR, ignoreCancelled = true)
    public void onClose(InventoryCloseEvent e) {
        if (!(e.getPlayer() instanceof Player)) {
            return;
        }
        if (!(e.getInventory().getHolder() instanceof ClaimHolder)) {
            return;
        }
        Player p = (Player) e.getPlayer();
        String kitId = pending.remove(p.getUniqueId());
        if (kitId == null) {
            return;
        }
        // Sobrantes (incluido no tomar nada) van al jugador; el 1x queda consumido.
        java.util.List<ItemStack> leftovers = new java.util.ArrayList<>();
        for (ItemStack it : e.getInventory().getContents()) {
            if (it != null && it.getType() != Material.AIR) {
                leftovers.add(it);
            }
        }
        e.getInventory().clear();
        if (!plugin.markClaimed(p, kitId)) {
            plugin.getLogger().severe("No se pudo persistir el claim de " + p.getName());
            p.sendMessage(plugin.msg("misconfigured", kitId));
            return;
        }
        plugin.giveItems(p, leftovers);
        p.sendMessage(plugin.msg("claimed-chest", kitId));
    }

    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onBreak(BlockBreakEvent e) {
        if (isEventChest(e.getBlock())) {
            e.setCancelled(true);
        }
    }

    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onHopper(InventoryMoveItemEvent e) {
        if (isEventChestHolder(e.getSource().getHolder())
                || isEventChestHolder(e.getDestination().getHolder())) {
            e.setCancelled(true);
        }
    }

    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onEntityExplode(EntityExplodeEvent e) {
        e.blockList()
                .removeIf(
                        b ->
                                b.getLocation().getWorld() != null
                                        && b.getLocation().getWorld().getName()
                                                .equals(plugin.chestWorld())
                                        && b.getX() == plugin.chestX()
                                        && b.getY() == plugin.chestY()
                                        && b.getZ() == plugin.chestZ());
    }

    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onBlockExplode(BlockExplodeEvent e) {
        e.blockList()
                .removeIf(
                        b ->
                                b.getLocation().getWorld() != null
                                        && b.getLocation().getWorld().getName()
                                                .equals(plugin.chestWorld())
                                        && b.getX() == plugin.chestX()
                                        && b.getY() == plugin.chestY()
                                        && b.getZ() == plugin.chestZ());
    }

    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onPistonExtend(BlockPistonExtendEvent e) {
        for (Block b : e.getBlocks()) {
            if (isEventChest(b)) {
                e.setCancelled(true);
                return;
            }
        }
    }

    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onPistonRetract(BlockPistonRetractEvent e) {
        for (Block b : e.getBlocks()) {
            if (isEventChest(b)) {
                e.setCancelled(true);
                return;
            }
        }
    }
}
