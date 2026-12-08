package mx.cadev.tributes;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.serializer.legacy.LegacyComponentSerializer;
import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.Sound;
import org.bukkit.World;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.entity.PlayerDeathEvent;

/** Muertes -> cola FIFO por cluster -> holo + boom + mensaje propio. */
public final class TributeListener implements Listener {

    private final MxTributes plugin;
    private final Deque<Show> queue = new ArrayDeque<>();
    private boolean playing = false;
    private long deathSeq = 0;

    record Show(String dead, java.util.UUID deadId, String chatRaw, List<Player> viewers, Location center) {}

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
        List<Player> surface = new java.util.ArrayList<>(Bukkit.getOnlinePlayers()).stream().map(p -> (Player) p)
                .filter(p -> MxTributes.canSee(p) && p.hasPermission("mxtributes.see"))
                .toList();
        var pts = surface.stream()
                .map(p -> new TributeLogic.Point(p.getLocation().getX(), p.getLocation().getZ()))
                .toList();
        double r = plugin.getConfig().getDouble("cluster-radius", 8);
        List<List<Integer>> groups = TributeLogic.cluster(pts, r);
        if (surface.isEmpty() || groups.isEmpty()) {
            broadcastText(dead, chatRaw);
            return;
        }
        int cap = plugin.getConfig().getInt("queue-cap", 5);
        for (List<Integer> g : groups) {
            List<Player> members = g.stream().map(surface::get).toList();
            Location c = centroid(members);
            if (queue.size() >= cap * Math.max(1, groups.size())) {
                plugin.getLogger().warning("Cola de tributos llena, se descarta show para " + dead);
                continue;
            }
            queue.add(new Show(dead, deadId, chatRaw, members, c));
        }
        broadcastText(dead, chatRaw);
        pump();
    }

    private void broadcastText(String dead, String chatRaw) {
        String chat = "&6" + chatRaw;
        String tMain = plugin.getConfig().getString("messages.title-main", dead).replace("<caido>", dead);
        String tSub = plugin.getConfig().getString("messages.title-sub", "").replace("<caido>", dead);
        Component cChat = LegacyComponentSerializer.legacySection().deserialize(chat);
        Component cMain = LegacyComponentSerializer.legacySection().deserialize(tMain);
        Component cSub = LegacyComponentSerializer.legacySection().deserialize(tSub);
        for (Player p : Bukkit.getOnlinePlayers()) {
            p.sendMessage(cChat);
            p.showTitle(net.kyori.adventure.title.Title.title(cMain, cSub));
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
        double h = plugin.getConfig().getDouble("holo-height", 10);
        Location holoLoc = s.center().clone().add(0, h, 0);
        int vivos = Math.max(0, Bukkit.getOnlinePlayers().size() - 1);
        long day = s.center().getWorld().getFullTime() / 24000L;
        List<String> lines = List.of(
                plugin.getConfig().getString("messages.holo-line1", s.dead()).replace("<caido>", s.dead()),
                plugin.getConfig().getString("messages.holo-line2", "").replace("<caido>", s.dead()).replace("<dia>", String.valueOf(day)),
                plugin.getConfig().getString("messages.holo-line3", "").replace("<vivos>", String.valueOf(vivos)));
        String name = "trib-" + (++deathSeq) + "-" + Math.abs(s.center().hashCode() % 1000);
        Object holo = null;
        if (HoloBridge.available()) {
            holo = HoloBridge.create(name, holoLoc, List.of());
            if (holo != null && plugin.getConfig().getBoolean("holo-show-head", true)) {
                HoloBridge.addItem(holo, headOf(s.deadId()));
            }
            if (holo != null) {
                for (String ln : lines) {
                    if (!ln.isEmpty()) {
                        HoloBridge.addLine(holo, ln);
                    }
                }
            }
        }
        if (holo != null) {
            for (Player p : s.viewers()) {
                HoloBridge.showTo(holo, p);
            }
            long ticks = plugin.getConfig().getLong("holo-duration-seconds", 12) * 20L;
            Bukkit.getScheduler().runTaskLater(plugin, () -> HoloBridge.delete(name), Math.max(20L, ticks));
        }
        // Boom per-viewer en su posicion: radio 16 cubre el cluster R=8.
        Sound sound = Sound.ENTITY_GENERIC_EXPLODE;
        float vol = (float) plugin.getConfig().getDouble("sound-volume", 1.0);
        float pitch = (float) plugin.getConfig().getDouble("sound-pitch", 0.7);
        for (Player p : s.viewers()) {
            p.playSound(p.getLocation(), sound, org.bukkit.SoundCategory.MASTER, vol, pitch);
        }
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

    private static Location centroid(List<Player> members) {
        double x = 0, y = 0, z = 0;
        World w = members.get(0).getLocation().getWorld();
        for (Player p : members) {
            Location l = p.getLocation();
            x += l.getX();
            y += l.getY();
            z += l.getZ();
        }
        int n = members.size();
        return new Location(w, x / n, y / n, z / n);
    }

    public void clearQueue() {
        queue.clear();
        playing = false;
    }
}
