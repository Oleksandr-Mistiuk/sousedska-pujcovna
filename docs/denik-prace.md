# Pracovní deník – Sousedská půjčovna

## Základní údaje

- **Autor:** Oleksandr Mistiuk
- **Projekt/Repozitář:** https://github.com/Oleksandr-Mistiuk/sousedska-pujcovna
- **Období:** Prosinec 2026

## Přehled činností

### 2026-12-17 22:16 – Pravidlo pro automatické vedení pracovního deníku

- **Odpracovaný čas:** `[doplnit čas]`
- **Větev:** `backend-implementation`
- **Commit:** necommitnuto (poslední commit na větvi: `d64b02d`)

**Provedené akce**

- Přečten stávající `CLAUDE.md`; jeho obsah zůstal beze změny.
- Na konec `CLAUDE.md` přidána sekce „Pracovní deník (trvalé pravidlo)“: povinné části každého záznamu, hlavička
  nového deníku a bezpečnostní pravidlo (žádná hesla, tokeny, API klíče, cookies ani hodnoty z `.env`).
- Vytvořen tento deník s hlavičkou „Základní údaje“, sekcí „Přehled činností“ a prvním záznamem (test pravidla).

**Změněné/vytvořené soubory**

- `CLAUDE.md` – upraven (pouze připojena nová sekce na konec, 18 řádků)
- `docs/denik-prace.md` – vytvořen (složka `docs/` už existovala, byla prázdná)

**Výsledky ověření**

- Ruční kontrola: `git diff --stat` potvrdil, že v `CLAUDE.md` přibyly jen nové řádky na konci (18 insertions, 0 deletions).
- Build, lint ani testy se nespouštěly – změna se týká pouze dokumentace, ne kódu.

**Problémy, omezení a další krok**

- Pravidlo je zapsané jen v `CLAUDE.md`, takže jeho dodržování závisí na asistentovi; nejde o technicky vynucený hook.
- `CLAUDE.md` jinak zakazuje měnit `docs/`; nová sekce proto výslovně povoluje zápis do `docs/denik-prace.md`.
- Další krok: zkontrolovat a commitnout `CLAUDE.md` a `docs/denik-prace.md`.

**Použitý prompt**

```
Nejprve si přečti stávající CLAUDE.md a nic z něj nemaž ani neměň.

Přidej na konec CLAUDE.md novou stručnou sekci s trvalým pravidlem pro automatické vedení pracovního deníku (v češtině):
- Po dokončení každého úkolu automaticky připiš nový záznam na konec souboru docs/denik-prace.md (pokud soubor nebo složka docs/ neexistuje, vytvoř je s hlavičkou „Základní údaje“: Autor: Oleksandr Mistiuk, Projekt/Repozitář: https://github.com/Oleksandr-Mistiuk/sousedska-pujcovna, Období: Prosinec 2026, a sekcí „Přehled činností“).
- Každý záznam musí obsahovat:
  - Datum a čas zápisu (případně odpracovaný čas jako placeholder `[doplnit čas]`)
  - Krátký název úkolu
  - Větev a commit (pokud nebylo commitnuto, uvést `necommitnuto`)
  - Provedené akce a seznam změněných/vytvořených souborů
  - Výsledky ověření (build, lint, testy, ruční kontrola — jen to, co se reálně spustilo)
  - Problémy, omezení a navrhovaný další krok
  - Přesnou citaci zadaného promptu v samostatném code blocku pod označením „Použitý prompt“ (pro snadné vložení do Toggle bloku v Notionu)
- Bezpečnostní pravidlo: do deníku nikdy nezapisuj hesla, tokeny, API klíče, cookies ani jakékoliv hodnoty ze souborů .env.

Hned toto pravidlo otestuj: vytvoř docs/denik-prace.md (pokud ještě neexistuje) a přidej do něj první záznam o právě provedeném přidání pravidla do CLAUDE.md.
Žádné jiné soubory neupravuj. Neprováděj git commit ani git push — na konci jen stručně shrň změny.
```
