package mx.cadev.eventchest;

import java.io.File;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.serializer.legacy.LegacyComponentSerializer;
import org.bukkit.Material;
import org.bukkit.World;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemStack;
import org.bukkit.plugin.java.JavaPlugin;

/** MxEventChest: cofre 1x-por-jugador en coords fijas + /reclamo con estado compartido. */
public final class MxEventChest extends JavaPlugin {

    private ClaimStore claims;

    @Override
    public void onEnable() {
        saveDefaultConfig();
        claims = new ClaimStore(new File(getDataFolder(), "claims"));
        getServer().getPluginManager().registerEvents(new ChestListener(this), this);
        ReclamoCommand reclamo = new ReclamoCommand(this);
        if (getCommand("reclamo") != null) {
            getCommand("reclamo").setExecutor(reclamo);
        } else {
            getLogger().severe("Comando /reclamo no registrado en plugin.yml");
        }
        ProxEventoCommand prox = new ProxEventoCommand(this);
        if (getCommand("proxevento") != null) {
            getCommand("proxevento").setExecutor(prox);
        } else {
            getLogger().severe("Comando /proxevento no registrado en plugin.yml");
        }
        MxEventCommand mxevent = new MxEventCommand(this);
        if (getCommand("mxevent") != null) {
            getCommand("mxevent").setExecutor(mxevent);
        } else {
            getLogger().severe("Comando /mxevent no registrado en plugin.yml");
        }
        String active = activeForClaim().kit();
        getLogger().info("MxEventChest enabled. active=" + (active == null ? "(none)" : active));
        warnOverlap();
        checkChestBlock();
    }

    /** Evento para reclamar: limpia puntero vencido/inválido, conserva si el calendario está roto. */
    public ActiveEvent activeForClaim() {
        return ActiveEvent.resolve(getDataFolder(), getLogger()::warning);
    }

    /** Evento para status: nunca muta active.txt. */
    public ActiveEvent activeForStatus() {
        return ActiveEvent.inspect(getDataFolder());
    }

    public void clearActive() {
        ActiveEvent.clear(getDataFolder());
    }

    public boolean clearClaim(UUID player, String kitId) {
        return claims.remove(player, kitId);
    }

    public List<String> claimedKits(UUID player) {
        return claims.claimed(player);
    }

    private void warnOverlap() {
        try {
            List<EventWindows.Window> covering =
                    EventWindows.covering(EventWindows.load(getDataFolder()), EventWindows.today());
            if (covering.size() > 1) {
                StringBuilder sb = new StringBuilder();
                for (EventWindows.Window w : covering) {
                    if (sb.length() > 0) {
                        sb.append(", ");
                    }
                    sb.append(w.kit());
                }
                getLogger().warning("Ventanas solapadas hoy: " + sb + ". No se abre ninguna automaticamente.");
            }
        } catch (IllegalStateException e) {
            getLogger().warning("No se pudo leer windows.yml: " + e.getMessage());
        }
    }

    private void checkChestBlock() {
        World w = getServer().getWorld(chestWorld());
        if (w == null) {
            getLogger().severe("Mundo del cofre inexistente: " + chestWorld());
            return;
        }
        if (w.getBlockAt(chestX(), chestY(), chestZ()).getType() != Material.CHEST) {
            getLogger().severe("No hay cofre en " + chestWorld() + " "
                    + chestX() + "," + chestY() + "," + chestZ());
        }
    }

    /** Items base del kit (sin bonus). Falla cerrado: lista vacía + log si algo está mal. */
    public List<ItemStack> loadBaseItems(String kitId) {
        File kitFile = ActiveEvent.kitFile(getDataFolder(), kitId);
        if (kitFile == null) {
            getLogger().severe("Kit inexistente o invalido: " + kitId);
            return List.of();
        }
        try {
            return ItemParser.parseKitItems(kitFile);
        } catch (ItemParser.ItemParseException e) {
            getLogger().severe("Kit " + kitId + " mal configurado: " + e.getMessage());
            return List.of();
        }
    }

    /** Items bonus del kit (vacío si el kit no tiene entrada en bonus.yml). */
    public List<ItemStack> loadBonusItems(String kitId) {
        File bonusFile = new File(getDataFolder(), "bonus.yml");
        if (!bonusFile.isFile()) {
            return List.of();
        }
        try {
            return ItemParser.parseBonusItems(bonusFile, kitId);
        } catch (ItemParser.ItemParseException e) {
            getLogger().severe("bonus.yml mal configurado para " + kitId + ": " + e.getMessage());
            return List.of();
        }
    }

    public boolean hasClaimed(Player p, String kitId) {
        return claims.has(p.getUniqueId(), kitId);
    }

    /** Marca el claim; false si el estado no se pudo persistir (no dar loot en ese caso). */
    public boolean markClaimed(Player p, String kitId) {
        return claims.add(p.getUniqueId(), kitId);
    }

    /** Da items al inventario; el sobrante cae a los pies. Nunca lanza. */
    public void giveItems(Player p, List<ItemStack> items) {
        for (ItemStack it : items) {
            if (it == null) {
                continue;
            }
            Map<Integer, ItemStack> left = p.getInventory().addItem(it.clone());
            for (ItemStack over : left.values()) {
                p.getWorld().dropItemNaturally(p.getLocation(), over);
            }
        }
    }

    public Component msg(String key, String kitId) {
        return component(raw(key, kitId));
    }

    public String raw(String key, String kitId) {
        String raw = getConfig().getString("messages." + key, "&cError interno.");
        return raw.replace("<kit>", kitId == null ? "?" : kitId);
    }

    public Component rich(String s) {
        return component(s);
    }

    public static Component component(String s) {
        // Los mensajes y kits del stack usan códigos `&` (legacy ampersand).
        return LegacyComponentSerializer.legacyAmpersand().deserialize(s);
    }

    public String chestWorld() {
        return getConfig().getString("world", "world");
    }

    public int chestX() {
        return getConfig().getInt("x", 3);
    }

    public int chestY() {
        return getConfig().getInt("y", 47);
    }

    public int chestZ() {
        return getConfig().getInt("z", 0);
    }
}
