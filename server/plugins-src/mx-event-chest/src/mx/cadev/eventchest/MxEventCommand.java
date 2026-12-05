package mx.cadev.eventchest;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;

/**
 * /mxevent set <kit> | clear | status — lo usa el cron del host por consola
 * (la consola no tiene redirección shell, así que el plugin persiste active.txt).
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
        switch (args[0].toLowerCase(java.util.Locale.ROOT)) {
            case "set":
                if (args.length != 2) {
                    return false;
                }
                return set(sender, args[1]);
            case "clear":
                return clear(sender);
            case "status":
                return status(sender);
            default:
                return false;
        }
    }

    private boolean set(CommandSender sender, String kitId) {
        if (!new File(new File(plugin.getDataFolder(), "kits"), kitId + ".yml").isFile()) {
            sender.sendMessage(plugin.msg("kit-missing", kitId));
            return true;
        }
        try {
            Files.writeString(
                    new File(plugin.getDataFolder(), "active.txt").toPath(),
                    kitId + "\n",
                    StandardCharsets.UTF_8);
        } catch (IOException e) {
            plugin.getLogger().severe("No se pudo escribir active.txt: " + e.getMessage());
            sender.sendMessage(plugin.msg("misconfigured", kitId));
            return true;
        }
        sender.sendMessage(plugin.msg("active-set", kitId));
        return true;
    }

    private boolean clear(CommandSender sender) {
        File f = new File(plugin.getDataFolder(), "active.txt");
        if (f.isFile() && !f.delete()) {
            plugin.getLogger().warning("No se pudo borrar active.txt");
        }
        sender.sendMessage(plugin.msg("active-cleared", null));
        return true;
    }

    private boolean status(CommandSender sender) {
        sender.sendMessage(plugin.msg("active-status", plugin.readActiveKit()));
        return true;
    }
}
