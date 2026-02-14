import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error("Missing MONGO_URI in environment");
  process.exit(1);
}

const adminSchema = new mongoose.Schema({ email: { type: String, unique: true }, password: String });
const Admin = mongoose.models.Admin || mongoose.model("Admin", adminSchema);

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  const argv = process.argv.slice(2);
  const argMap = {};
  argv.forEach((a) => {
    const [k, v] = a.split("=");
    if (k && v) argMap[k.replace(/^--/, "")] = v;
  });

  const email = argMap.email || process.env.SEED_ADMIN_EMAIL;
  const password = argMap.password || process.env.SEED_ADMIN_PASS;

  if (!email || !password) {
    console.error("Usage: node scripts/seedAdmin.js --email=you@example.com --password=YourPassHere\nOr set SEED_ADMIN_EMAIL and SEED_ADMIN_PASS in .env");
    process.exit(1);
  }

  const existing = await Admin.findOne({ email });
  if (existing) {
    console.log("Admin already exists:", email);
    process.exit(0);
  }

  const hashed = await bcrypt.hash(password, 10);
  await Admin.create({ email, password: hashed });
  console.log("Seeded admin:", email);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
