package com.resonance.common;

import java.util.Locale;
import java.util.Set;

public final class Countries {
    private static final Set<String> CODES = Set.of(Locale.getISOCountries());

    private Countries() {}

    public static void check(String code) {
        if (!CODES.contains(code)) throw ApiException.invalid("BAD_COUNTRY", "Choose a country from the list.");
    }
}
