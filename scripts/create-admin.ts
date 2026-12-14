/**
 * Creates (or resets the password of) an admin login.
 *   npm run admin:create -- batya@example.com "Batya" "a-strong-password"
 */
import "dotenv/config";
import { randomBytes, scryptSync } from "node:crypto";
import postgres from "postgres";

async function main() {
  const [email, name, password] = process.argv.slice(2);
  if (!email || !name || !password) {
    console.error('Usage: npm run admin:create -- <email> "<name>" "<password>"');
    process.exit(1);
  }
  if (password.length < 10) {
    console.error("Please use a password of at least 10 characters.");
    process.exit(1);
  }
  const salt = randomBytes(16);
  const hash = `scrypt$${salt.toString("hex")}$${scryptSync(password, salt, 64).toString("hex")}`;
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  await sql`
    insert into admin_users (email, name, password_hash)
    values (${email.toLowerCase()}, ${name}, ${hash})
    on conflict (email) do update set name = excluded.name, password_hash = excluded.password_hash`;
  await sql.end();
  console.log(`Admin login ready for ${email.toLowerCase()}`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
