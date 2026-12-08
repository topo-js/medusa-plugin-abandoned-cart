import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261203000000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table if exists "topojs_abandoned_cart" drop constraint if exists "topojs_abandoned_cart_cart_id_unique";`,
    );
    this.addSql(
      `create table if not exists "topojs_abandoned_cart" ("id" text not null, "cart_id" text not null, "email" text not null, "customer_id" text null, "last_activity_at" timestamptz not null, "consent" boolean null, "recovered_at" timestamptz null, "order_id" text null, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "topojs_abandoned_cart_pkey" primary key ("id"));`,
    );
    this.addSql(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_topojs_abandoned_cart_cart_id_unique" ON "topojs_abandoned_cart" ("cart_id") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_abandoned_cart_deleted_at" ON "topojs_abandoned_cart" ("deleted_at") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_abandoned_cart_last_activity_at" ON "topojs_abandoned_cart" ("last_activity_at") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_abandoned_cart_recovered_at" ON "topojs_abandoned_cart" ("recovered_at") WHERE deleted_at IS NULL;`,
    );

    this.addSql(
      `create table if not exists "topojs_abandoned_cart_reminder" ("id" text not null, "step" integer not null, "status" text check ("status" in ('sent', 'failed', 'skipped')) not null, "template" text null, "notification_id" text null, "error" text null, "metadata" jsonb null, "abandoned_cart_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "topojs_abandoned_cart_reminder_pkey" primary key ("id"));`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_abandoned_cart_reminder_abandoned_cart_id" ON "topojs_abandoned_cart_reminder" ("abandoned_cart_id") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_abandoned_cart_reminder_deleted_at" ON "topojs_abandoned_cart_reminder" ("deleted_at") WHERE deleted_at IS NULL;`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_topojs_abandoned_cart_reminder_abandoned_cart_id_step" ON "topojs_abandoned_cart_reminder" ("abandoned_cart_id", "step") WHERE deleted_at IS NULL;`,
    );

    this.addSql(
      `alter table if exists "topojs_abandoned_cart_reminder" add constraint "topojs_abandoned_cart_reminder_abandoned_cart_id_foreign" foreign key ("abandoned_cart_id") references "topojs_abandoned_cart" ("id") on update cascade on delete cascade;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      `alter table if exists "topojs_abandoned_cart_reminder" drop constraint if exists "topojs_abandoned_cart_reminder_abandoned_cart_id_foreign";`,
    );

    this.addSql(`drop table if exists "topojs_abandoned_cart" cascade;`);

    this.addSql(
      `drop table if exists "topojs_abandoned_cart_reminder" cascade;`,
    );
  }
}
