package mx.cadev.eventchest;

import java.io.File;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.configuration.file.YamlConfiguration;

/**
 * Ventanas del calendario MX (windows.yml), siempre en America/Tijuana.
 * Rango inclusivo: una ventana cubre desde start hasta end, ambos días.
 */
public final class EventWindows {

    public static final ZoneId TJ = ZoneId.of("America/Tijuana");

    private EventWindows() {
    }

    public static final class Window {

        private final String kit;
        private final LocalDate start;
        private final LocalDate end;

        Window(String kit, LocalDate start, LocalDate end) {
            this.kit = kit;
            this.start = start;
            this.end = end;
        }

        public String kit() {
            return kit;
        }

        public LocalDate start() {
            return start;
        }

        public LocalDate end() {
            return end;
        }

        public boolean covers(LocalDate day) {
            return !day.isBefore(start) && !day.isAfter(end);
        }
    }

    public static LocalDate today() {
        return LocalDate.now(TJ);
    }

    /**
     * Carga windows.yml. Falla cerrado: una ventana mal formada, con fecha
     * inválida o invertida lanza IllegalStateException (el llamador decide
     * si rehúsa o solo avisa).
     */
    public static List<Window> load(File dataFolder) {
        File f = new File(dataFolder, "windows.yml");
        YamlConfiguration y = YamlConfiguration.loadConfiguration(f);
        List<Window> out = new ArrayList<>();
        for (String kit : y.getKeys(false)) {
            ConfigurationSection s = y.getConfigurationSection(kit);
            if (s == null) {
                throw new IllegalStateException("ventana mal formada: " + kit);
            }
            LocalDate start;
            LocalDate end;
            try {
                start = parseDate(s.get("start"));
                end = parseDate(s.get("end"));
            } catch (DateTimeParseException e) {
                throw new IllegalStateException("fecha inválida en ventana: " + kit);
            }
            if (start.isAfter(end)) {
                throw new IllegalStateException("ventana invertida: " + kit);
            }
            out.add(new Window(kit, start, end));
        }
        out.sort(Comparator.comparing(Window::start));
        return out;
    }

    public static Window byKit(List<Window> windows, String kitId) {
        for (Window w : windows) {
            if (w.kit.equals(kitId)) {
                return w;
            }
        }
        return null;
    }

    public static List<Window> covering(List<Window> windows, LocalDate day) {
        List<Window> out = new ArrayList<>();
        for (Window w : windows) {
            if (w.covers(day)) {
                out.add(w);
            }
        }
        return out;
    }

    // Acepta texto "YYYY-MM-DD" y fechas YAML (SnakeYAML las lee como Date).
    private static LocalDate parseDate(Object v) {
        if (v instanceof java.util.Date) {
            return ((java.util.Date) v).toInstant().atZone(TJ).toLocalDate();
        }
        return LocalDate.parse(String.valueOf(v).trim());
    }
}
