import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

/**
 * Handles a data request that arrived by email (T266): exports or deletes one account by address, reusing the
 * functions behind Settings' "Download my data" and "Delete account". It does nothing unless `--confirm` is given, and
 * it needs `--database-url`, so the target is always named: there is no default connection.
 */
const { values } = parseArgs({
  options: {
    email: { type: "string" },
    action: { type: "string" },
    "database-url": { type: "string" },
    out: { type: "string" },
    confirm: { type: "boolean", default: false },
  },
});

const email = values.email?.trim().toLowerCase();
const action = values.action;
const url = values["database-url"];
if (!email || (action !== "export" && action !== "delete") || !url) {
  console.error(
    "usage: pnpm account:request --email <address> --action export|delete --database-url <url> [--out file.json] [--confirm]",
  );
  process.exit(2);
}

process.env.DATABASE_URL = url;
process.env.DATABASE_URL_UNPOOLED = url;
const host = new URL(url).host;

async function main() {
  const { db } = await import("../../src/db");
  const account = await db.query.user.findFirst({
    where: { email },
    columns: { id: true, email: true },
  });
  console.log(`target database host: ${host}`);
  if (!account) {
    console.log("no account with that address. Nothing to do.");
    process.exit(0);
  }
  if (action === "export") {
    const { buildAccountExport } = await import("../../src/lib/data/account-export");
    if (!values.confirm) {
      console.log(`would export account ${account.id} to ${values.out ?? "stdout"}. Add --confirm to do it.`);
      process.exit(0);
    }
    const json = JSON.stringify(await buildAccountExport(account), null, 2);
    if (values.out) {
      writeFileSync(values.out, json, { mode: 0o600 });
      console.log(`exported to ${values.out}`);
    } else {
      console.log(json);
    }
    process.exit(0);
  }
  const { deleteAccountData } = await import("../../src/lib/data/account-delete");
  if (!values.confirm) {
    console.log(`would delete account ${account.id} and everything tied to it. Add --confirm to do it.`);
    process.exit(0);
  }
  await deleteAccountData(account);
  console.log(`deleted account ${account.id}. Reply to the requester to say it is done.`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
