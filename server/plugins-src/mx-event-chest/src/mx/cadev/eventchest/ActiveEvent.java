package mx.cadev.eventchest;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.List;
import java.util.function.Consumer;
import java.util.regex.Pattern;

/**
 * Estado del evento activo: active.txt validado contra windows.yml y kits/.
 * El 1x nunca se sirve fuera de ventana, aunque el puntero haya quedado pegado.
 */
public final class ActiveEvent {

    public enum Status {
        /** No hay puntero activo. */
        NONE,
        /** Puntero válido y dentro de su ventana. */
        ACTIVE,
        /** Puntero válido pero fuera de ventana (o sin ventana en el calendario). */
        OUTSIDE,
        /** Puntero con kit id inválido o kit inexistente. */
        INVALID,
        /** windows.yml ausente o mal formado: no se puede decidir. */
        MISCONFIGURED
    }

    private static final Pattern KIT_ID = Pattern.compile("[a-z0-9-]+");

    private final String kit;
    private final Status status;

    private ActiveEvent(String kit, Status status) {
        this.kit = kit;
        this.status = status;
    }

    public String kit() {
        return kit;
    }

    public Status status() {
        return status;
    }

    public static boolean validKitId(String id) {
        return id != null && KIT_ID.matcher(id).matches();
    }

    /**
     * Archivo del kit solo si el id es válido, existe y resuelve dentro de
     * kits/ (defensa contra path traversal en active.txt o /mxevent set).
     */
    public static File kitFile(File dataFolder, String id) {
        if (!validKitId(id)) {
            return null;
        }
        File dir = new File(dataFolder, "kits");
        File f = new File(dir, id + ".yml");
        try {
            if (!f.getCanonicalFile().toPath().startsWith(dir.getCanonicalFile().toPath())) {
                return null;
            }
        } catch (IOException e) {
            return null;
        }
        return f.isFile() ? f : null;
    }

    /** Contenido crudo de active.txt, o null si no existe/está vacío. */
    public static String readRaw(File dataFolder) {
        File f = new File(dataFolder, "active.txt");
        if (!f.isFile()) {
            return null;
        }
        try {
            String s = Files.readString(f.toPath(), StandardCharsets.UTF_8).trim();
            return s.isEmpty() ? null : s;
        } catch (IOException e) {
            return null;
        }
    }

    /** Inspección sin efectos: nunca borra active.txt. */
    public static ActiveEvent inspect(File dataFolder) {
        String kit = readRaw(dataFolder);
        if (kit == null) {
            return new ActiveEvent(null, Status.NONE);
        }
        if (kitFile(dataFolder, kit) == null) {
            return new ActiveEvent(kit, Status.INVALID);
        }
        List<EventWindows.Window> windows;
        try {
            windows = EventWindows.load(dataFolder);
        } catch (IllegalStateException e) {
            return new ActiveEvent(kit, Status.MISCONFIGURED);
        }
        EventWindows.Window w = EventWindows.byKit(windows, kit);
        if (w == null || !w.covers(EventWindows.today())) {
            return new ActiveEvent(kit, Status.OUTSIDE);
        }
        return new ActiveEvent(kit, Status.ACTIVE);
    }

    /**
     * Resuelve para un claim: limpia el puntero vencido o inválido, pero
     * conserva el puntero si el calendario no se puede leer (un admin lo
     * arregla y el evento revive sin reabrirlo).
     */
    public static ActiveEvent resolve(File dataFolder, Consumer<String> warn) {
        ActiveEvent a = inspect(dataFolder);
        switch (a.status) {
            case OUTSIDE:
                warn.accept("active.txt apunta a " + a.kit + " fuera de ventana; se limpia.");
                clear(dataFolder);
                return new ActiveEvent(null, Status.NONE);
            case INVALID:
                warn.accept("active.txt apunta a un kit inválido (" + a.kit + "); se limpia.");
                clear(dataFolder);
                return new ActiveEvent(null, Status.NONE);
            case MISCONFIGURED:
                warn.accept("windows.yml inválido; se conserva active.txt=" + a.kit + ".");
                return a;
            default:
                return a;
        }
    }

    public static void clear(File dataFolder) {
        File f = new File(dataFolder, "active.txt");
        if (f.isFile() && !f.delete()) {
            // El llamador loguea; aqui solo se intenta.
            f.deleteOnExit();
        }
    }

    /** Escribe el puntero; false si el id no es un kit válido o no se pudo guardar. */
    public static boolean write(File dataFolder, String kit) {
        if (kitFile(dataFolder, kit) == null) {
            return false;
        }
        try {
            Files.writeString(
                    new File(dataFolder, "active.txt").toPath(),
                    kit + "\n",
                    StandardCharsets.UTF_8);
            return true;
        } catch (IOException e) {
            return false;
        }
    }
}
