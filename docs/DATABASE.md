# Datenbank (PostgreSQL)

Öl-Kontor verwendet **PostgreSQL ≥ 14** über Prisma 7 (`@prisma/adapter-pg`). Schema: `prisma/schema.prisma`, Migrationen: `prisma/migrations/`.

## Einrichten

```bash
sudo -u postgres psql <<'SQL'
CREATE ROLE oelkontor LOGIN PASSWORD 'HIER_STARKES_ZUFALLSPASSWORT';
CREATE DATABASE oelkontor OWNER oelkontor ENCODING 'UTF8' TEMPLATE template0;
SQL
```

In Plesk alternativ über *Websites & Domains → Datenbanken* (PostgreSQL-Server muss unter *Tools & Einstellungen → Datenbankserver* eingebunden sein, siehe [DEPLOYMENT-PLESK.md](DEPLOYMENT-PLESK.md#3-postgresql-bereitstellen)).

Verbindung (`.env`):

```
DATABASE_URL="postgresql://oelkontor:PASSWORT@localhost:5432/oelkontor?schema=public"
```

Der Parameter `schema` wird von der Anwendung ausgewertet; die Backup-Skripte entfernen ihn automatisch für `pg_dump`.

Benötigte Rechte: Der Benutzer ist Eigentümer der Datenbank (Tabellen anlegen/ändern per Migration). Ein getrennter, eingeschränkter Laufzeit-Benutzer ist möglich, erfordert aber einen separaten Migrationsbenutzer (nicht im Lieferumfang).

## Zeichensatz und Kollation

- **Encoding muss `UTF8` sein** (Umlaute, ß, „–“). Prüfen: `sudo -u postgres psql -c "\l oelkontor"`.
- Kollation: Standard der Datenbank (meist `en_US.UTF-8` oder `de_DE.UTF-8`). Für korrekte deutsche Sortierung von Namen mit Umlauten (Kundenlisten) `de_DE.UTF-8` verwenden:
  ```bash
  sudo locale-gen de_DE.UTF-8 && sudo update-locale
  sudo -u postgres psql -c "CREATE DATABASE oelkontor OWNER oelkontor ENCODING 'UTF8' LC_COLLATE 'de_DE.UTF-8' LC_CTYPE 'de_DE.UTF-8' TEMPLATE template0;"
  ```
  Die Anwendung funktioniert auch mit `C.UTF-8`/`en_US.UTF-8`; nur die Sortierreihenfolge einzelner Listen unterscheidet sich.
- Suchfunktionen im Admin arbeiten mit `ILIKE`/`mode: insensitive` und sind unabhängig von der Kollation.
- **Entwicklung unter Windows:** das eingebettete PostgreSQL (`npm run db:dev`) wird mit `--encoding=UTF8 --locale=C` initialisiert. Ohne diese Flags würde Windows eine ANSI-Codierung (WIN1250) wählen und Umlaute/Typografie-Zeichen ablehnen.

## Migrationen

```bash
npx prisma migrate deploy      # Produktion: wendet ausstehende Migrationen an (verändert nie Daten ohne Migration)
npm run db:migrate:dev         # nur Entwicklung: erzeugt neue Migrationen
```

- Migrationen sind **vorwärtsgerichtet**. Ein Rollback erfolgt über die Datenbanksicherung vor dem Update ([UPDATE-ROLLBACK.md](UPDATE-ROLLBACK.md)).
- Nach jeder Änderung von `schema.prisma` im Entwicklungsumfeld `prisma migrate dev` ausführen und die erzeugte Migration mit ausliefern.
- `npm run db:seed` ist idempotent und überschreibt keine im Admin geänderten Daten.

## Backup per pg_dump

Empfohlen ist `npm run backup` (siehe [BACKUP-RESTORE.md](BACKUP-RESTORE.md)). Manuell:

```bash
pg_dump --format=custom --compress=6 --no-owner --no-privileges "postgresql://oelkontor@localhost:5432/oelkontor" -f oelkontor.dump
pg_restore --clean --if-exists --no-owner --no-privileges -d "postgresql://oelkontor@localhost:5432/oelkontor" oelkontor.dump
```

Passwort über `PGPASSWORD` oder `~/.pgpass` (Rechte 600), nicht in der Kommandozeile.

## Wartung

```bash
sudo -u postgres psql -d oelkontor -c "VACUUM (ANALYZE);"      # gelegentlich; Autovacuum ist standardmäßig aktiv
sudo -u postgres psql -d oelkontor -c "SELECT pg_size_pretty(pg_database_size('oelkontor'));"
```

Wachstum: Die Tabellen `RateLimit`, `Session`, `EmailLog`, `AuditLog`, `ErrorLog` werden durch die Datenschutz-Bereinigung (`/api/cron/cleanup`, Admin → Datenschutz) begrenzt.

## Typische Fehler

| Meldung | Ursache |
|---|---|
| `password authentication failed` | falsches Passwort/URL-Kodierung in `DATABASE_URL` |
| `database "oelkontor" does not exist` | Datenbank nicht angelegt |
| `character with byte sequence … in encoding "WIN1250"` | Datenbank nicht mit UTF8 angelegt (nur Windows-Entwicklung) |
| `permission denied for schema public` | PostgreSQL ≥ 15: Benutzer ist nicht Eigentümer der Datenbank → `ALTER DATABASE oelkontor OWNER TO oelkontor;` |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL läuft nicht: `sudo systemctl status postgresql` |
