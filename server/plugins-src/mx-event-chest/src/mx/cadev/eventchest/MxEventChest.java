package mx.cadev.eventchest;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.List;
import java.util.Map;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.serializer.legacy.LegacyComponentSerializer;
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
        String active = readActiveKit();
        getLogger().info("MxEventChest enabled. active=" + (active == null ? "(none)" : active));
    }

    /** Kit activo según plugins/MxEventChest/active.txt (vacío/ausente = sin ventana). */
    public String readActiveKit() {
        File f = new File(getDataFolder(), "active.txt");
        if (!f.isFile()) {
            return null;
        }
        try {
            String s = Files.readString(f.toPath(), StandardCharsets.UTF_8).trim();
            return s.isEmpty() ? null : s;
        } catch (IOException e) {
            getLogger().warning("No se pudo leer active.txt: " + e.getMessage());
            return null;
        }
    }

    /** Items base del kit (sin bonus). Falla cerrado: lista vacía + log si algo está mal. */
    public List<ItemStack> loadBaseItems(String kitId) {
        File kitFile = new File(new File(getDataFolder(), "kits"), kitId + ".yml");
        if (!kitFile.isFile()) {
            getLogger().severe("Kit inexistente: " + kitFile.getName());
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
        return LegacyComponentSerializer.legacySection().deserialize(s);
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
