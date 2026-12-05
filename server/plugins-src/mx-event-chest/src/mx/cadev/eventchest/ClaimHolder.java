package mx.cadev.eventchest;

import org.bukkit.inventory.Inventory;
import org.bukkit.inventory.InventoryHolder;

/** Holder del inventario virtual del cofre: identifica el kit en eventos de inventario. */
public final class ClaimHolder implements InventoryHolder {

    private final String kitId;
    private Inventory inventory;

    public ClaimHolder(String kitId) {
        this.kitId = kitId;
    }

    public String kitId() {
        return kitId;
    }

    void bind(Inventory inventory) {
        this.inventory = inventory;
    }

    @Override
    public Inventory getInventory() {
        return inventory;
    }
}
