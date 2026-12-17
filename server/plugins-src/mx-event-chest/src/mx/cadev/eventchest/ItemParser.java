package mx.cadev.eventchest;

import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.serializer.legacy.LegacyComponentSerializer;
import org.bukkit.Color;
import org.bukkit.DyeColor;
import org.bukkit.FireworkEffect;
import org.bukkit.Material;
import org.bukkit.block.banner.Pattern;
import org.bukkit.block.banner.PatternType;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.configuration.file.YamlConfiguration;
import org.bukkit.enchantments.Enchantment;
import org.bukkit.inventory.ItemFlag;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.meta.BannerMeta;
import org.bukkit.inventory.meta.FireworkEffectMeta;
import org.bukkit.inventory.meta.FireworkMeta;
import org.bukkit.inventory.meta.ItemMeta;
import org.bukkit.inventory.meta.LeatherArmorMeta;

/**
 * Parsea la sección `items:` de los kit YAML + entradas de bonus.yml.
 * Falla cerrado: cualquier clave desconocida o valor inválido lanza
 * ItemParseException (el claim se rehúsa con mensaje, nunca parcial).
 */
public final class ItemParser {

    private static final Set<String> ITEM_KEYS = Set.of(
            "id", "amount", "name", "lore", "enchants", "color",
            "item_flags", "firework_data", "banner_data");

    private ItemParser() {
    }

    public static final class ItemParseException extends Exception {
        private static final long serialVersionUID = 1L;

        ItemParseException(String m) {
            super(m);
        }
    }

    /** Lee items de un kit PlayerKits (<kit>.yml con raíz `items:`). */
    public static List<ItemStack> parseKitItems(File kitFile) throws ItemParseException {
        YamlConfiguration y = YamlConfiguration.loadConfiguration(kitFile);
        ConfigurationSection items = y.getConfigurationSection("items");
        if (items == null) {
            throw new ItemParseException("sin sección items en " + kitFile.getName());
        }
        return parseItemsSection(items, kitFile.getName());
    }

    /** Lee el bonus de un kit desde bonus.yml raíz (`<kit>:` = lista de maps). */
    @SuppressWarnings("unchecked")
    public static List<ItemStack> parseBonusItems(File bonusFile, String kitId)
            throws ItemParseException {
        YamlConfiguration y = YamlConfiguration.loadConfiguration(bonusFile);
        if (!y.isList(kitId)) {
            return List.of();
        }
        List<ItemStack> out = new ArrayList<>();
        List<?> raw = y.getList(kitId, List.of());
        int i = 0;
        for (Object o : raw) {
            if (!(o instanceof java.util.Map)) {
                throw new ItemParseException("bonus " + kitId + "[" + i + "] no es un mapa");
            }
            out.add(buildItem((java.util.Map<String, Object>) o, kitId + ":bonus[" + i + "]"));
            i++;
        }
        return out;
    }

    private static List<ItemStack> parseItemsSection(ConfigurationSection items, String where)
            throws ItemParseException {
        List<Integer> ordered = new ArrayList<>();
        for (String slot : items.getKeys(false)) {
            ordered.add(parseSlot(slot, where));
        }
        java.util.Collections.sort(ordered);
        List<ItemStack> out = new ArrayList<>();
        for (int slot : ordered) {
            ConfigurationSection s = items.getConfigurationSection(String.valueOf(slot));
            if (s == null) {
                throw new ItemParseException(where + " slot " + slot + " no es sección");
            }
            out.add(buildItem(s.getValues(false), where + " slot " + slot));
        }
        return out;
    }

    private static int parseSlot(String slot, String where) throws ItemParseException {
        try {
            return Integer.parseInt(slot);
        } catch (NumberFormatException e) {
            throw new ItemParseException(where + " slot no numérico: " + slot);
        }
    }

    @SuppressWarnings("unchecked")
    private static ItemStack buildItem(java.util.Map<String, Object> m, String where)
            throws ItemParseException {
        for (String k : m.keySet()) {
            if (!ITEM_KEYS.contains(k)) {
                throw new ItemParseException(where + " clave desconocida: " + k);
            }
        }
        Object idRaw = m.get("id");
        if (!(idRaw instanceof String)) {
            throw new ItemParseException(where + " sin id válido");
        }
        Material mat = Material.matchMaterial((String) idRaw);
        if (mat == null) {
            throw new ItemParseException(where + " material desconocido: " + idRaw);
        }
        int amount = toInt(m.get("amount"), 1, where);
        if (amount < 1 || amount > mat.getMaxStackSize()) {
            throw new ItemParseException(where + " amount fuera de rango: " + amount);
        }
        ItemStack stack = new ItemStack(mat, amount);
        ItemMeta meta = stack.getItemMeta();
        if (meta == null) {
            throw new ItemParseException(where + " sin ItemMeta para " + mat);
        }
        Object nameRaw = m.get("name");
        if (nameRaw instanceof String) {
            meta.displayName(component((String) nameRaw));
        }
        Object loreRaw = m.get("lore");
        if (loreRaw instanceof List) {
            List<Component> lore = new ArrayList<>();
            for (Object line : (List<?>) loreRaw) {
                lore.add(component(String.valueOf(line)));
            }
            meta.lore(lore);
        } else if (loreRaw != null) {
            throw new ItemParseException(where + " lore no es lista");
        }
        Object enchRaw = m.get("enchants");
        if (enchRaw instanceof List) {
            for (Object e : (List<?>) enchRaw) {
                applyEnchant(meta, String.valueOf(e), where);
            }
        } else if (enchRaw != null) {
            throw new ItemParseException(where + " enchants no es lista");
        }
        Object colorRaw = m.get("color");
        if (colorRaw != null) {
            if (!(meta instanceof LeatherArmorMeta)) {
                throw new ItemParseException(where + " color en item no-cuero");
            }
            ((LeatherArmorMeta) meta).setColor(Color.fromRGB(toInt(colorRaw, -1, where)));
        }
        Object flagsRaw = m.get("item_flags");
        if (flagsRaw instanceof List) {
            for (Object f : (List<?>) flagsRaw) {
                try {
                    meta.addItemFlags(ItemFlag.valueOf(String.valueOf(f)));
                } catch (IllegalArgumentException e) {
                    throw new ItemParseException(where + " item_flag desconocido: " + f);
                }
            }
        } else if (flagsRaw != null) {
            throw new ItemParseException(where + " item_flags no es lista");
        }
        Object fwRaw = m.get("firework_data");
        if (fwRaw instanceof java.util.Map) {
            applyFirework(meta, (java.util.Map<String, Object>) fwRaw, where);
        } else if (fwRaw != null) {
            throw new ItemParseException(where + " firework_data no es mapa");
        }
        Object bannerRaw = m.get("banner_data");
        if (bannerRaw instanceof java.util.Map) {
            applyBanner(meta, (java.util.Map<String, Object>) bannerRaw, where);
        } else if (bannerRaw != null) {
            throw new ItemParseException(where + " banner_data no es mapa");
        }
        stack.setItemMeta(meta);
        return stack;
    }

    private static void applyEnchant(ItemMeta meta, String spec, String where)
            throws ItemParseException {
        // Formato wiki PlayerKits: "NOMBRE;nivel". Solo se acepta DURABILITY
        // (es el único usado en los 20 kits); el resto falla cerrado.
        String[] parts = spec.split(";", 2);
        if (parts.length != 2 || !"DURABILITY".equals(parts[0])) {
            throw new ItemParseException(where + " enchant no soportado: " + spec);
        }
        int level = toInt(parts[1], -1, where);
        if (level < 1 || level > 10) {
            throw new ItemParseException(where + " nivel de enchant inválido: " + spec);
        }
        meta.addEnchant(Enchantment.UNBREAKING, level, true);
    }

    @SuppressWarnings("unchecked")
    private static void applyFirework(
            ItemMeta meta, java.util.Map<String, Object> fw, String where)
            throws ItemParseException {
        if (meta instanceof FireworkMeta) {
            Object effects = fw.get("rocket_effects");
            if (!(effects instanceof List)) {
                throw new ItemParseException(where + " rocket_effects no es lista");
            }
            for (Object e : (List<?>) effects) {
                ((FireworkMeta) meta).addEffect(parseEffect(String.valueOf(e), where));
            }
            Object power = fw.get("power");
            if (power != null) {
                ((FireworkMeta) meta).setPower(toInt(power, -1, where));
            }
        } else if (meta instanceof FireworkEffectMeta) {
            Object star = fw.get("star_effect");
            if (!(star instanceof String)) {
                throw new ItemParseException(where + " star_effect inválido");
            }
            ((FireworkEffectMeta) meta).setEffect(parseEffect((String) star, where));
        } else {
            throw new ItemParseException(where + " firework_data en item no-pirotecnia");
        }
    }

    private static FireworkEffect parseEffect(String spec, String where) throws ItemParseException {
        // "TIPO;c1,c2;f1,f2;flicker;trail" (wiki PlayerKits)
        String[] p = spec.split(";", -1);
        if (p.length != 5) {
            throw new ItemParseException(where + " efecto inválido: " + spec);
        }
        FireworkEffect.Type type;
        try {
            type = FireworkEffect.Type.valueOf(p[0]);
        } catch (IllegalArgumentException e) {
            throw new ItemParseException(where + " tipo de efecto desconocido: " + p[0]);
        }
        FireworkEffect.Builder b = FireworkEffect.builder().with(type);
        if (!p[1].isEmpty()) {
            for (String c : p[1].split(",")) {
                b.withColor(Color.fromRGB(toInt(c.trim(), -1, where)));
            }
        }
        if (!p[2].isEmpty()) {
            for (String c : p[2].split(",")) {
                b.withFade(Color.fromRGB(toInt(c.trim(), -1, where)));
            }
        }
        b.flicker(Boolean.parseBoolean(p[3].trim()));
        b.trail(Boolean.parseBoolean(p[4].trim()));
        try {
            return b.build();
        } catch (IllegalArgumentException e) {
            throw new ItemParseException(where + " efecto inválido: " + spec);
        }
    }

    @SuppressWarnings("unchecked")
    private static void applyBanner(
            ItemMeta meta, java.util.Map<String, Object> bd, String where)
            throws ItemParseException {
        if (!(meta instanceof BannerMeta)) {
            throw new ItemParseException(where + " banner_data en item no-banner");
        }
        Object patterns = bd.get("patterns");
        if (!(patterns instanceof List)) {
            throw new ItemParseException(where + " patterns no es lista");
        }
        List<Pattern> out = new ArrayList<>();
        for (Object e : (List<?>) patterns) {
            out.add(matchPattern(String.valueOf(e), where));
        }
        ((BannerMeta) meta).setPatterns(out);
    }

    // Los kits solo usan estas dos combinaciones (bandera tricolor vertical).
    // Mapeo cerrado: cualquier otra cosa falla en lugar de adivinarse.
    private static Pattern matchPattern(String spec, String where) throws ItemParseException {
        if ("GREEN;STRIPE_LEFT".equals(spec)) {
            return new Pattern(DyeColor.GREEN, PatternType.STRIPE_LEFT);
        }
        if ("RED;STRIPE_RIGHT".equals(spec)) {
            return new Pattern(DyeColor.RED, PatternType.STRIPE_RIGHT);
        }
        throw new ItemParseException(where + " patrón desconocido: " + spec);
    }

    private static int toInt(Object v, int def, String where) throws ItemParseException {
        if (v == null) {
            return def;
        }
        if (v instanceof Number) {
            return ((Number) v).intValue();
        }
        try {
            return Integer.parseInt(String.valueOf(v).trim());
        } catch (NumberFormatException e) {
            throw new ItemParseException(where + " número inválido: " + v);
        }
    }

    private static Component component(String s) {
        // Los kits del stack usan códigos `&` (legacy ampersand), no `§`.
        return LegacyComponentSerializer.legacyAmpersand().deserialize(s);
    }
}
