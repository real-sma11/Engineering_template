---
name: migration-authoring
description: >-
  Load when creating or changing a database schema for {{PROJECT_NAME}} ({{DATABASE}}) — the migration file name and
  number, the header (purpose, source plan, rollback note), never editing an applied migration, mirroring every
  change into the consolidated, idempotent setup script ({{DB_SETUP_SCRIPT}}) that CI builds its test database from,
  applying it, verifying it with queries, rebuilding the test database from scratch the way CI builds it, access-
  control defaults for new tables, and the rule that data-deleting or data-rewriting migrations need the owner's
  ruling. Triggers: "new migration", "add a table / column / index", "next migration number", "backfill", "drop a
  column", "setup script", "db-setup-mirror failing". Do NOT load for the plan's risk class and sign-off
  (change-control), which tests prove the change (validation-and-qa), or invariant registry entries for new
  constraints (invariants, load it alongside).
---

# Migration authoring

Every schema change is a migration. A migration is not finished until it is written, mirrored into the setup
script, applied, verified, and the test database has been rebuilt from scratch and checked.

Two files describe the schema, and they must agree:

- **The migrations** (`{{MIGRATIONS_DIR}}`) change a database that already exists, one step at a time. Production
  gets its schema this way.
- **The consolidated setup script** (`{{DB_SETUP_SCRIPT}}`) builds the whole current schema on an empty database in
  one run, and can run again on a database it already built. CI builds its test database from it, twice.

Why both: migrations applied in name order are not guaranteed to build an empty database (a file can depend on an
object a later-named file creates, a data fix can assume rows that an empty database lacks), so CI cannot use them.
A setup script that drifts from the migrations makes CI test a schema production does not have. The drift check's
`db-setup-mirror` check compares the two on every run; CI's second apply proves the script runs again.

## 1. Before writing

1. Read the architecture's data section and the plan's §4. Every table, column and index comes from there.
2. Decide whether the migration **deletes or rewrites existing data** (a drop of a column or table that holds
   data, a backfill, an update of existing rows, a type change that converts values). If so, it needs the owner's
   ruling recorded in the plan before it is written — unless the owner already decided it during the plan's design.
3. New constraints, triggers or checks that enforce a rule: load `invariants`.

## 2. Naming and numbering

- Location `{{MIGRATIONS_DIR}}`, pattern as the project defines it (for example `NNN_description.sql`).
- **Next number = highest existing number plus one.** Never the file count; branches leave gaps.
- If two branches take the same number, the later one to merge renumbers before merging.
- The drift check orders migrations by name with numbers compared as numbers (`2_…` before `10_…`), so a project
  without zero-padding still reads in the right order. Keep one numbering pattern.
- A migration tool's undo part is neither read nor counted in the setup script's header: `*.down.sql` files,
  Flyway's `U<version>__*.sql` files, and the rest of a file after a `-- +goose Down`, `-- +migrate Down` or
  `-- migrate:down` line.
- The check reads names the way PostgreSQL does: an unquoted name in lower case, a `"quoted"` one exactly as
  written, the default schema left out. `orders`, `public.orders` and `"orders"` are one table; `audit.orders` and
  `"Orders"` are two others. Write each name the same way in the migration and the setup script. Functions and
  procedures are told apart by name and number of arguments.

## 3. The migration file

```sql
-- Migration NNN: <what it does, in one line>
-- Source: Plan NNN (task ABC-00N)
-- Rollback: <the statements that undo it, or why it cannot be undone and what restores the data>
-- Data effect: none | <rows affected and how; the owner's ruling date if it deletes or rewrites data>
```

- **Never edit a migration that has been applied anywhere.** Write a new one.
- Make it safe to run on a database that already has data: defaults for new non-null columns, constraints that
  existing rows satisfy (check first), indexes built in a way that does not lock a busy table if the database
  supports it.
- Primary keys and ids follow the architecture's id rule (for example time-ordered ids rather than random ones,
  if the architecture says so). Write it the same way every time.
- New tables get the project's access-control defaults (row-level rules, no client grants unless the architecture
  says so) and an index on every column used for tenant or owner scoping. With `ENG_DB_REQUIRE_RLS` = `yes`
  (architecture §8), the migration that creates a table also runs `ALTER TABLE <t> ENABLE ROW LEVEL SECURITY`, written
  plainly (not built in a string), and the setup script carries the same line; the drift check's `db-rls-coverage`
  check fails a table without it.
- Name every index, trigger and policy (an unnamed index gets a generated name the drift check cannot match).
- Write each statement plainly. An object made by `EXECUTE` of a built string is invisible to the drift check; when a
  loop is the only sane form (one statement per table across many tables), the setup script lists the objects
  explicitly so the check still sees them.
- Every new configurable value a migration seeds is a named column or row, declared as a variable-registry source.

## 4. The setup script

**Header.** The first lines name what the script mirrors; the drift check reads this line:

```sql
-- {{PROJECT_NAME}} consolidated setup script: builds the whole schema on an empty database; safe to run again.
-- Mirrors migrations: 14 (last: 014_add_invoices.sql)
-- Apply: {{DB_SETUP_APPLY_CMD}}
```

`<N>` is the number of `.sql` files under `{{MIGRATIONS_DIR}}` (in every subfolder), `last` the last one by name.

**Order.** Sections in dependency order (extensions and schemas; types; tables; their columns added later; indexes;
functions; triggers; views; access rules; seed rows the schema needs). Not migration order: the script is the current
schema, written once, in the order that builds it.

**Written to run twice.** Each statement leaves the database the same on a second run:

| Object | Form |
|---|---|
| Table | `CREATE TABLE IF NOT EXISTS t (…)` |
| Column added after the table's first form | `ALTER TABLE t ADD COLUMN IF NOT EXISTS c …` |
| Index | `CREATE [UNIQUE] INDEX IF NOT EXISTS i ON t (…)` |
| Function, procedure, view | `CREATE OR REPLACE …` |
| Trigger, policy | `DROP TRIGGER IF EXISTS x ON t;` (or `DROP POLICY IF EXISTS`) then `CREATE …` |
| Constraint, type, anything with no `IF NOT EXISTS` | a guarded block (below) |
| Seed rows | `INSERT … ON CONFLICT DO NOTHING` (or the database's equivalent) |

A guarded block, in PostgreSQL:

```sql
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'invoices_amount_positive') THEN
    ALTER TABLE invoices ADD CONSTRAINT invoices_amount_positive CHECK (amount > 0);
  END IF;
END $$;
```

The drift check warns on a create statement that would fail on a second run; CI's second apply is the proof. (The
forms are PostgreSQL's; another database uses its own equivalents, and the CI job's double apply still proves them.)

**Mirroring a migration.** Put the migration's end state into the script, not its steps:

- a new table → its `CREATE TABLE IF NOT EXISTS` with every current column, in the tables section;
- a new column → into that table's `CREATE TABLE` body, **and** an `ADD COLUMN IF NOT EXISTS` line (so a database
  built by an older script gains it on the next run);
- a dropped table, column, index, function, trigger or policy → delete it from the script (the drift check fails an
  object a migration removed that the script still creates);
- a rename → the new name in the script;
- a data fix → nothing (an empty database has no rows to fix), unless the schema's seed rows change.

**Starting the script.** A new project starts it in setup with only the header (`Mirrors migrations: 0 (last:
none)`). An existing project with migrations but no script: build an empty database from the migrations (or take a
schema-only dump of a development database that has all of them), rewrite the dump in the forms above, order it, add
the header, then prove it: apply it twice to an empty database with no error, and the drift check's
`db-setup-mirror` passes.

## 5. The steps

1. **Write** the migration file (§3).
2. **Mirror** it into `{{DB_SETUP_SCRIPT}}` (§4) and update the header line. `node scripts/eng/drift-check.mjs`
   shows `PASS db-setup-mirror`.
3. **Apply** to the development database, then verify with queries (§6). Applying to shared or production databases
   follows the project's rule: the owner decides who applies what; agents never hold production credentials.
4. **Rebuild the test database from scratch** exactly as CI builds it: empty it (for PostgreSQL, drop and recreate
   the database, or `DROP SCHEMA … CASCADE` every schema the script creates), point `TEST_DATABASE_URL` at it, run
   `{{DB_SETUP_APPLY_CMD}}` **twice**, then verify again. This is the only local proof that the mirror is right and
   that the script still runs again; applying one migration on top of an old test database is a convenience, never
   proof. Never point it at a shared or production database: the reset destroys everything in it.
5. **Run the integration lane** (`{{INTEGRATION_TEST_CMD}}`) against that database.

If the test database cannot be reached, record the rebuild as an entry in `docs/manual_smoke_check.md` with the
exact commands and the migration's name, and the migration is not done until it runs.

## 6. Verification queries

Write them down in `docs/gate-reports/plan-NNN/` with their output:

- the table or column exists, with the expected type and nullability;
- the indexes exist;
- the access rules are as intended (and no unintended grant exists);
- constraints reject a bad row (a quick insert that must fail);
- for a data-changing migration: row counts before and after, and a sample of changed rows.

## 7. Checklist

- [ ] Number is highest plus one; header has source, rollback and data effect.
- [ ] Owner's ruling recorded if it deletes or rewrites data.
- [ ] Setup script updated to the migration's end state, written to run twice; header line count and last name
      updated; `drift-check` shows `PASS db-setup-mirror`.
- [ ] Applied and verified on the development database.
- [ ] Test database emptied and rebuilt from the setup script, applied twice, verified.
- [ ] Integration lane green, locally and in CI (`Integration Tests`).
- [ ] Row-level security on every new table when the project requires it (`PASS db-rls-coverage`).
- [ ] Invariant entries for new enforcing constraints (`invariants`).
- [ ] New configurable values declared in the variable registry.

## Common mistakes

- **Migration without the mirror.** CI built its database from the setup script and the new table did not exist;
  the integration lane silently tested the old schema. The drift check now fails it.
- **A drop that never reached the script.** Production lost the column; CI's database kept it, so a test that
  still used it stayed green. The drift check fails an object a migration removed that the script still creates.
- **Topping up the test database instead of rebuilding.** It passes while the mirror is wrong.
- **A script that only runs once.** A plain `CREATE TABLE` or `CREATE TRIGGER` works on the empty CI database and
  fails on every developer's second run; people stop running it. CI applies it twice.
- **Editing an applied migration.** Environments that applied it diverge from those that did not.
- **Random ids out of habit** where the architecture asks for ordered ones. Search the file before committing.
- **A backfill treated as routine.** Rewriting live data is the owner's decision; record the ruling first.
- **No index on the scoping column.** Every per-tenant query became a full scan.
- **A table without row-level security.** The database answered every signed-in client with every customer's rows;
  `db-rls-coverage` fails it when the project requires row-level security.
