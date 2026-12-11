package mx.cadev.tributes;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.serializer.legacy.LegacyComponentSerializer;
import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.Sound;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.entity.PlayerDeathEvent;

/**
 * Muertes -> cola FIFO -> holo personal estatico por viewer (4 bloques enfrente, 12s)
 * + canon local en punto de muerte + chat propio. Sin Title.
 */
public final class TributeListener implements Listener {

    private final MxTributes plugin;
    private final Deque<Show> queue = new ArrayDeque<>();
    private boolean playing = false;
    private long deathSeq = 0;

    record Show(String dead, java.util.UUID deadId, String chatRaw, List<java.util.UUID> viewers, Location deathLoc) {}

    /** Holos activos (para borrarlos en disable sin dejar fantasmas). */
    private final java.util.Set<String> activeHolos =
            java.util.Collections.synchronizedSet(new java.util.HashSet<>());

    public TributeListener(MxTributes plugin) {
        this.plugin = plugin;
    }

    @EventHandler(priority = EventPriority.HIGHEST)
    public void onDeath(PlayerDeathEvent e) {
        // Reemplazo total del mensaje vanilla.
        e.deathMessage(null);
        String dead = e.getEntity().getName();
        String cause = "UNKNOWN";
        String killerName = null;
        boolean byPlayer = false;
        boolean byMob = false;
        try {
            if (e.getEntity().getKiller() != null) {
                byPlayer = true;
                killerName = e.getEntity().getKiller().getName();
            }
            var last = e.getEntity().getLastDamageCause();
            if (last != null) {
                cause = last.getCause().name();
                if (!byPlayer && last instanceof org.bukkit.event.entity.EntityDamageByEntityEvent byEntity) {
                    var damager = byEntity.getDamager();
                    if (damager instanceof Player pk) {
                        byPlayer = true;
                        killerName = pk.getName();
                    } else if (damager instanceof org.bukkit.entity.LivingEntity) {
                        byMob = true;
                    }
                }
                if (cause.equals("ENTITY_ATTACK") && !byPlayer && !byMob) {
                    byMob = true;
                }
            }
        } catch (Exception ignored) {
        }
        String chatTpl = DeathCauses.template(cause, byPlayer, byMob);
        int vivos = Math.max(0, Bukkit.getOnlinePlayers().size() - 1);
        String chatRaw = DeathCauses.render(chatTpl, dead, killerName, vivos);
        java.util.UUID deadId = e.getEntity().getUniqueId();
        Location deathLoc = e.getEntity().getLocation().clone();
        // Viewers: superficie/End + permiso mxtributes.see (toggle para ocultar el holo).
        // Cueva/Nether reciben solo chat.
        List<java.util.UUID> viewers = new java.util.ArrayList<>();
        for (Player p : Bukkit.getOnlinePlayers()) {
            try {
                if (MxTributes.canSee(p) && p.hasPermission("mxtributes.see")) {
                    viewers.add(p.getUniqueId());
                }
            } catch (Exception ignored) {
            }
        }
        broadcastText(chatRaw);
        if (viewers.isEmpty()) {
            return;
        }
        int cap = plugin.getConfig().getInt("queue-cap", 5);
        if (queue.size() >= cap) {
            plugin.getLogger().warning("Cola de tributos llena, se descarta show para " + dead);
            return;
        }
        queue.add(new Show(dead, deadId, chatRaw, viewers, deathLoc));
        pump();
    }

    private void broadcastText(String chatRaw) {
        // Solo chat: sin Title (decision en prueba en vivo: el fullscreen tapa mucho).
        // NOTA: los textos usan `&` -> legacyAmpersand (§ dejaria `&6` crudo).
        String chat = "&6" + chatRaw;
        Component cChat = LegacyComponentSerializer.legacyAmpersand().deserialize(chat);
        for (Player p : Bukkit.getOnlinePlayers()) {
            p.sendMessage(cChat);
        }
    }

    private synchronized void pump() {
        if (playing || queue.isEmpty()) {
            return;
        }
        playing = true;
        Show s = queue.poll();
        playShow(s);
        long ticks = plugin.getConfig().getLong("holo-duration-seconds", 12) * 20L;
        Bukkit.getScheduler().runTaskLater(plugin, () -> {
            playing = false;
            pump();
        }, Math.max(20L, ticks));
    }

    private void playShow(Show s) {
        int maxLines = Math.max(1, plugin.getConfig().getInt("holo-max-lines", 3));
        java.util.List<String> lines = new java.util.ArrayList<>();
        String l1 = plugin.getConfig().getString("messages.holo-line1", s.dead()).replace("<caido>", s.dead());
        String l2 = plugin.getConfig().getString("messages.holo-line2", "").replace("<caido>", s.dead());
        String l3 = plugin.getConfig().getString("messages.holo-line3", "");
        for (String ln : new String[] {l1, l2, l3}) {
            if (!ln.isEmpty() && lines.size() < maxLines) {
                lines.add(ln);
            }
        }
        boolean showHead = plugin.getConfig().getBoolean("holo-show-head", true);
        long ticks = plugin.getConfig().getLong("holo-duration-seconds", 12) * 20L;
        int made = 0;
        for (java.util.UUID uuid : s.viewers()) {
            Player v = Bukkit.getPlayer(uuid);
            if (v == null || !v.isOnline()) {
                continue;
            }
            String name = "trib-" + (++deathSeq) + "-" + v.getName().toLowerCase(java.util.Locale.ROOT);
            Object holo = null;
            if (HoloBridge.available()) {
                holo = HoloBridge.create(name, frontOf(v), new java.util.ArrayList<>());
                if (holo != null) {
                    HoloBridge.setNonPersistent(holo);
                    if (showHead) {
                        HoloBridge.addItem(holo, headOf(s.deadId()));
                    }
                    for (String ln : lines) {
                        HoloBridge.addLine(holo, ln);
                    }
                }
            }
            if (holo == null) {
                plugin.getLogger().warning(
                        "Tributo para " + s.dead() + ": SIN holo para " + v.getName() + " (ver avisos Holo).");
                continue;
            }
            HoloBridge.showTo(holo, v);
            HoloBridge.update(name);
            activeHolos.add(name);
            made++;
            // Estatico: aparece enfrente y ahi queda 12s (el render lo orienta al viewer).
            Bukkit.getScheduler().runTaskLater(plugin, () -> cleanupHolo(name), Math.max(20L, ticks));
        }
        plugin.getLogger().info(
                "Tributo para " + s.dead() + ": " + made + "/" + s.viewers().size() + " holos personales.");
        // Canon de los Juegos: UNA sola explosion profunda en el punto de muerte,
        // sonido de mundo con atenuacion real por distancia (local, no global).
        Sound sound = resolveSound(plugin.getConfig().getString("sound-name", "ENTITY_GENERIC_EXPLODE"));
        float vol = (float) plugin.getConfig().getDouble("sound-volume", 1.0);
        float pitch = (float) plugin.getConfig().getDouble("sound-pitch", 0.5);
        try {
            s.deathLoc().getWorld().playSound(s.deathLoc(), sound, org.bukkit.SoundCategory.MASTER, vol, pitch);
        } catch (Exception ex) {
            plugin.getLogger().warning("Boom fallo en punto de muerte (" + ex + ")");
        }
    }

    /** Posicion del holo: 4 bloques enfrente de los ojos (+0.5Y para no tapar la mira). */
    private Location frontOf(Player p) {
        double max = plugin.getConfig().getDouble("holo-distance", 4);
        org.bukkit.util.Vector dir = p.getEyeLocation().getDirection();
        double spot = max;
        try {
            var res = p.rayTraceBlocks(max, org.bukkit.FluidCollisionMode.NEVER);
            if (res != null && res.getHitBlock() != null) {
                double hitDist = p.getEyeLocation().toVector().distance(res.getHitPosition());
                spot = TributeLogic.clampSpot(max, hitDist);
            }
        } catch (Exception ignored) {
            // Sin rayo, a la distancia maxima como antes.
        }
        return p.getEyeLocation().clone().add(dir.multiply(spot)).add(0, 0.5, 0);
    }

    /** Termina un holo personal: lo borra (sin fantasmas). */
    private void cleanupHolo(String name) {
        HoloBridge.delete(name);
        activeHolos.remove(name);
    }

    /** Resuelve el sonido por registry (API moderna); fallback al canon default. */
    private Sound resolveSound(String name) {
        if (name != null) {
            try {
                org.bukkit.NamespacedKey key = org.bukkit.NamespacedKey.minecraft(
                        name.toLowerCase(java.util.Locale.ROOT).replace('_', '.'));
                Sound s = org.bukkit.Registry.SOUNDS.get(key);
                if (s != null) {
                    return s;
                }
            } catch (Exception ignored) {
            }
        }
        plugin.getLogger().warning("sound-name invalido, usando ENTITY_GENERIC_EXPLODE");
        return Sound.ENTITY_GENERIC_EXPLODE;
    }

    /** Cabeza del caido para el holo; si la skin no resuelve, sale el head default (no rompe). */
    private static org.bukkit.inventory.ItemStack headOf(java.util.UUID deadId) {
        org.bukkit.inventory.ItemStack head =
                new org.bukkit.inventory.ItemStack(org.bukkit.Material.PLAYER_HEAD);
        try {
            var meta = (org.bukkit.inventory.meta.SkullMeta) head.getItemMeta();
            if (meta != null) {
                meta.setOwningPlayer(Bukkit.getOfflinePlayer(deadId));
                head.setItemMeta(meta);
            }
        } catch (Exception ignored) {
        }
        return head;
    }

    public void clearQueue() {
        queue.clear();
        playing = false;
        // Borra holos activos: sin fantasmas tras disable/reload.
        for (String name : new java.util.ArrayList<>(activeHolos)) {
            cleanupHolo(name);
        }
        activeHolos.clear();
    }
}
