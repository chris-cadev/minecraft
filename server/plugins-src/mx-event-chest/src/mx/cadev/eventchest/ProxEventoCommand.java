package mx.cadev.eventchest;

import java.io.File;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.configuration.file.YamlConfiguration;

/**
 * /proxevento [lista] — cuándo es lo próximo (o lo activo), con fecha y
 * cuenta regresiva humana. Todo se calcula en America/Tijuana.
 */
public final class ProxEventoCommand implements CommandExecutor {

    private static final ZoneId TJ = ZoneId.of("America/Tijuana");
    private static final String[] MESES = {
        "ene", "feb", "mar", "abr", "may", "jun",
        "jul", "ago", "sep", "oct", "nov", "dic"
    };

    private final MxEventChest plugin;

    public ProxEventoCommand(MxEventChest plugin) {
        this.plugin = plugin;
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        List<Window> windows;
        try {
            windows = loadWindows();
        } catch (RuntimeException e) {
            plugin.getLogger().warning("No se pudo leer windows.yml: " + e.getMessage());
            sender.sendMessage(plugin.msg("misconfigured", null));
            return true;
        }
        if (windows.isEmpty()) {
            sender.sendMessage(plugin.msg("prox-empty", null));
            return true;
        }
        if (args.length > 0 && args[0].equalsIgnoreCase("lista")) {
            return lista(sender, windows);
        }
        return proximo(sender, windows);
    }

    private boolean proximo(CommandSender sender, List<Window> windows) {
        LocalDate today = LocalDate.now(TJ);
        String active = plugin.readActiveKit();
        if (active != null) {
            Window w = byKit(windows, active);
            String activeLabel = labelOf(active);
            if (w == null) {
                sender.sendMessage(plugin.rich(plugin.raw("prox-active-unknown", activeLabel)));
                return true;
            }
            if (!w.end.isBefore(today)) {
                String cuando = w.end.isEqual(today)
                        ? "termina hoy"
                        : "termina <fecha> (<falta>)"
                                .replace("<fecha>", fecha(w.end))
                                .replace("<falta>", queda(w.end, today));
                sender.sendMessage(plugin.rich(
                        plugin.raw("prox-active", activeLabel).replace("<cuando>", cuando)));
            } else {
                sender.sendMessage(plugin.rich(plugin.raw("prox-active-past", activeLabel)));
            }
            return true;
        }
        for (Window w : windows) {
            if (!w.end.isBefore(today)) {
                String label = labelOf(w.kit);
                sender.sendMessage(plugin.rich(plugin.raw("prox-next", label)
                        .replace("<fecha>", fecha(w.start))
                        .replace("<falta>", falta(w.start, today))));
                sender.sendMessage(plugin.rich(plugin.raw("prox-hint", label)));
                return true;
            }
        }
        sender.sendMessage(plugin.msg("prox-empty", null));
        return true;
    }

    private boolean lista(CommandSender sender, List<Window> windows) {
        LocalDate today = LocalDate.now(TJ);
        sender.sendMessage(plugin.msg("prox-list-header", null));
        int n = 0;
        for (Window w : windows) {
            if (w.end.isBefore(today)) {
                continue;
            }
            if (n >= 5) {
                break;
            }
            String label = labelOf(w.kit);
            sender.sendMessage(plugin.rich(plugin.raw("prox-list-item", label)
                    .replace("<fecha>", fecha(w.start))
                    .replace("<falta>", falta(w.start, today))));
            n++;
        }
        if (n == 0) {
            sender.sendMessage(plugin.msg("prox-empty", null));
        }
        return true;
    }

    private String falta(LocalDate start, LocalDate today) {
        if (start.isEqual(today)) {
            return "¡empieza hoy!";
        }
        if (start.isEqual(today.plusDays(1))) {
            long hours = ChronoUnit.HOURS.between(
                    ZonedDateTime.now(TJ), start.atStartOfDay(TJ));
            return hours >= 1 ? "mañana (en ~" + hours + " h)" : "mañana";
        }
        long days = ChronoUnit.DAYS.between(today, start);
        if (days < 7) {
            return "en " + days + (days == 1 ? " día" : " días");
        }
        if (days < 30) {
            long sem = days / 7;
            long rest = days % 7;
            String s = "en " + sem + (sem == 1 ? " semana" : " semanas");
            if (rest > 0) {
                s += " y " + rest + (rest == 1 ? " día" : " días");
            }
            return s;
        }
        Period p = Period.between(today, start);
        long months = p.getYears() * 12L + p.getMonths();
        long rest = p.getDays();
        String s = "en " + months + (months == 1 ? " mes" : " meses");
        if (rest > 0) {
            s += " y " + rest + (rest == 1 ? " día" : " días");
        }
        return s;
    }

    private String queda(LocalDate end, LocalDate today) {
        long days = ChronoUnit.DAYS.between(today, end);
        if (days <= 0) {
            return "termina hoy";
        }
        if (days == 1) {
            return "queda 1 día";
        }
        if (days < 7) {
            return "quedan " + days + " días";
        }
        if (days < 30) {
            long sem = days / 7;
            long rest = days % 7;
            String s = sem == 1 ? "queda 1 semana" : "quedan " + sem + " semanas";
            if (rest > 0) {
                s += " y " + rest + (rest == 1 ? " día" : " días");
            }
            return s;
        }
        Period p = Period.between(today, end);
        long months = p.getYears() * 12L + p.getMonths();
        long rest = p.getDays();
        String s = months == 1 ? "queda 1 mes" : "quedan " + months + " meses";
        if (rest > 0) {
            s += " y " + rest + (rest == 1 ? " día" : " días");
        }
        return s;
    }

    private static String fecha(LocalDate d) {
        return d.getDayOfMonth() + " " + MESES[d.getMonthValue() - 1] + " " + d.getYear();
    }

    private String labelOf(String kitId) {
        return labels().getOrDefault(kitId, kitId.replace('-', ' '));
    }

    private Window byKit(List<Window> windows, String kitId) {
        for (Window w : windows) {
            if (w.kit.equals(kitId)) {
                return w;
            }
        }
        return null;
    }

    private List<Window> loadWindows() {
        File f = new File(plugin.getDataFolder(), "windows.yml");
        YamlConfiguration y = YamlConfiguration.loadConfiguration(f);
        List<Window> out = new ArrayList<>();
        for (String kit : y.getKeys(false)) {
            ConfigurationSection s = y.getConfigurationSection(kit);
            if (s == null) {
                throw new IllegalStateException("ventana mal formada: " + kit);
            }
            try {
                out.add(new Window(
                        kit,
                        parseDate(s.get("start"), kit),
                        parseDate(s.get("end"), kit)));
            } catch (DateTimeParseException | NullPointerException e) {
                throw new IllegalStateException("fecha inválida en ventana: " + kit);
            }
        }
        out.sort(Comparator.comparing(w -> w.start));
        return out;
    }

    private Map<String, String> labels() {
        Map<String, String> out = new HashMap<>();
        File cal = new File(plugin.getDataFolder().getParentFile(), "mx-events/calendar.tsv");
        if (!cal.isFile()) {
            return out;
        }
        try {
            for (String line : java.nio.file.Files.readAllLines(
                    cal.toPath(), java.nio.charset.StandardCharsets.UTF_8)) {
                if (line.startsWith("#") || line.isBlank()) {
                    continue;
                }
                String[] parts = line.split("\t", -1);
                if (parts.length >= 2) {
                    out.put(parts[0], parts[1]);
                }
            }
        } catch (RuntimeException | java.io.IOException e) {
            plugin.getLogger().warning("No se pudo leer calendar.tsv: " + e.getMessage());
        }
        return out;
    }

    // Acepta texto "YYYY-MM-DD" y fechas YAML (SnakeYAML las lee como Date).
    private static LocalDate parseDate(Object v, String kit) {
        if (v instanceof java.util.Date) {
            return ((java.util.Date) v).toInstant().atZone(TJ).toLocalDate();
        }
        return LocalDate.parse(String.valueOf(v).trim());
    }

    private static final class Window {
        final String kit;
        final LocalDate start;
        final LocalDate end;

        Window(String kit, LocalDate start, LocalDate end) {
            this.kit = kit;
            this.start = start;
            this.end = end;
        }
    }
}
