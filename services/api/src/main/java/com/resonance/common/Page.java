package com.resonance.common;

import java.util.List;

public record Page<T>(List<T> items, int page, boolean hasMore) {
    public static final int SIZE = 24;

    /** Callers fetch SIZE + 1 rows; the extra one only says whether another page exists. */
    public static <T> Page<T> of(List<T> rows, int page) {
        boolean more = rows.size() > SIZE;
        return new Page<>(more ? List.copyOf(rows.subList(0, SIZE)) : rows, page, more);
    }

    public static int offset(int page) {
        if (page < 0 || page > 10_000) throw ApiException.invalid("BAD_PAGE", "That page does not exist.");
        return page * SIZE;
    }

    /** Escapes LIKE wildcards so a search for "100%" means what it says. */
    public static String contains(String q) {
        return "%" + q.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }
}
