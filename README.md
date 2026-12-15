# Leonida Field Guide

Polski przewodnik do GTA VI na iPhone'a. Aplikacja zawiera lokalny katalog stylizacji i elementów garderoby, poradniki rozdziałów oraz interaktywną mapę z filtrowaniem, wyszukiwaniem i zmienną skalą. Po instalacji zawartość aplikacji działa offline.

## Uruchomienie

Wymagane: Node.js 24 i pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

## Odświeżanie danych

Skrypty w `scripts/` pobierają aktualne dane podczas pracy deweloperskiej. Wydana aplikacja nie pobiera ich w działaniu: obrazy i pliki JSON są częścią paczki.

```sh
node scripts/fetch-gtafits.mjs
node scripts/enrich-gtafits-items.mjs
node scripts/update-map-data.mjs
pnpm build
pnpm exec cap sync ios
```

## IPA na GitHubie

Workflow `.github/workflows/ios-ipa.yml` buduje na macOS niezapisywane certyfikatem IPA po każdym pushu do `main` oraz na żądanie z zakładki Actions. Plik `LeonidaFieldGuide.ipa` jest dostępny jako artefakt `ios-ipa`; podpisz go własnym certyfikatem przed instalacją.

## Źródła i materiały

- Grafiki GTA VI: oficjalna [galeria Rockstar Games](https://www.rockstargames.com/VI/media).
- Ikony interfejsu GTA VI pochodzą z tekstur gry, opublikowanych w [GTA VI Explorer — UI Art](https://six.mics.dev/ui-art). Tekstury są własnością Rockstar Games; aplikacja nie jest z nimi powiązana.
- Katalog ubrań: [GTAfits](https://www.gtafits.com/). Dane oraz obrazy są pobierane do lokalnych plików i przedstawiane w osobnym interfejsie aplikacji.
- Punkty mapy: [Open GTA 6 Map](https://github.com/fbritoferreira/gta6), licencja [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). W aplikacji pokazana jest informacja o źródle.
- Oficjalna grafika mapy jest materiałem Rockstar Games; aplikacja jest nieoficjalnym projektem fanowskim.
