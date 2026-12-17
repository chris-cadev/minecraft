package mx.cadev.eventchest;

import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.bukkit.OfflinePlayer;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;

/**
 * /mxevent set <kit> | clear | status | claim <jugador> <kit> | claim clear <jugador> <kit>
 * Lo usa el cron del host por consola (la consola no tiene redirección shell,
 * así que el plugin persiste active.txt).
 */
public final class MxEventCommand implements CommandExecutor {

    private final MxEventChest plugin;

    public MxEventCommand(MxEventChest plugin) {
        this.plugin = plugin;
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (args.length == 0) {
            return status(sender);
        }
        switch (args[0].toLowerCase(Locale.ROOT)) {
            case "set":
                if (args.length != 2) {
                    return usage(sender, command);
                }
                return set(sender, args[1]);
            case "clear":
                return clear(sender);
            case "status":
                return status(sender);
            case "claim":
                return claim(sender, args);
            default:
                return usage(sender, command);
        }
    }

    private boolean usage(CommandSender sender, Command command) {
        sender.sendMessage(command.getUsage());
        return true;
    }

    private boolean set(CommandSender sender, String kitId) {
        if (!ActiveEvent.validKitId(kitId)) {
            sender.sendMessage(plugin.msg("kit-invalid", kitId));
            return true;
        }
        if (ActiveEvent.kitFile(plugin.getDataFolder(), kitId) == null) {
            sender.sendMessage(plugin.msg("kit-missing", kitId));
            return true;
        }
        List<EventWindows.Window> windows;
        try {
            windows = EventWindows.load(plugin.getDataFolder());
        } catch (IllegalStateException e) {
            plugin.getLogger().warning("windows.yml inválido: " + e.getMessage());
            sender.sendMessage(plugin.msg("misconfigured", kitId));
            return true;
        }
        EventWindows.Window w = EventWindows.byKit(windows, kitId);
        if (w == null || !w.covers(EventWindows.today())) {
            sender.sendMessage(plugin.msg("set-outside", kitId));
            return true;
        }
        List<EventWindows.Window> covering =
                EventWindows.covering(windows, EventWindows.today());
        if (covering.size() > 1) {
            plugin.getLogger().warning(
                    "Se fija " + kitId + " con " + covering.size() + " ventanas solapadas vigentes.");
            sender.sendMessage(plugin.msg("set-overlap", kitId));
        }
        if (!ActiveEvent.write(plugin.getDataFolder(), kitId)) {
            sender.sendMessage(plugin.msg("misconfigured", kitId));
            return true;
        }
        sender.sendMessage(plugin.msg("active-set", kitId));
        return true;
    }

    private boolean clear(CommandSender sender) {
        plugin.clearActive();
        sender.sendMessage(plugin.msg("active-cleared", null));
        return true;
    }

    private boolean status(CommandSender sender) {
        ActiveEvent a = plugin.activeForStatus();
        switch (a.status()) {
            case NONE:
                sender.sendMessage(plugin.msg("active-none", null));
                break;
            case ACTIVE:
                sender.sendMessage(plugin.msg("active-status", a.kit()));
                break;
            case OUTSIDE:
                sender.sendMessage(plugin.msg("active-outside", a.kit()));
                break;
            case INVALID:
                sender.sendMessage(plugin.msg("active-invalid", a.kit()));
                break;
            case MISCONFIGURED:
                sender.sendMessage(plugin.msg("active-badcalendar", a.kit()));
                break;
            default:
                sender.sendMessage(plugin.msg("active-none", null));
                break;
        }
        return true;
    }

    private boolean claim(CommandSender sender, String[] args) {
        boolean clear = args.length == 4 && args[1].equalsIgnoreCase("clear");
        boolean inspect = args.length == 3 && !args[1].equalsIgnoreCase("clear");
        if (!clear && !inspect) {
            sender.sendMessage("Uso: /mxevent claim <jugador> <kit> | /mxevent claim clear <jugador> <kit>");
            return true;
        }
        String name = clear ? args[2] : args[1];
        String kit = clear ? args[3] : args[2];
        if (!ActiveEvent.validKitId(kit)) {
            sender.sendMessage(plugin.msg("kit-invalid", kit));
            return true;
        }
        OfflinePlayer p = plugin.getServer().getOfflinePlayerIfCached(name);
        if (p == null) {
            sender.sendMessage(plugin.rich(plugin.raw("player-unknown", null)
                    .replace("<jugador>", name)));
            return true;
        }
        UUID id = p.getUniqueId();
        try {
            if (clear) {
                boolean ok = plugin.clearClaim(id, kit);
                sender.sendMessage(plugin.msg(ok ? "claim-cleared" : "claim-clear-failed", kit)
                        .replaceText(b -> b.matchLiteral("<jugador>").replacement(name)));
            } else {
                boolean has = plugin.claimedKits(id).contains(kit);
                sender.sendMessage(plugin.msg(has ? "claim-found" : "claim-none", kit)
                        .replaceText(b -> b.matchLiteral("<jugador>").replacement(name)));
            }
        } catch (ClaimStore.ClaimStateException e) {
            plugin.getLogger().warning("Claim ilegible de " + name + ": " + e.getMessage());
            sender.sendMessage(plugin.msg("misconfigured", kit));
        }
        return true;
    }
}
