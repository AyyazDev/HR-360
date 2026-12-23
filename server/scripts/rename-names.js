// Gives the old collections and fields clear names. Keeps all data.
// Safe to run more than once.
import "dotenv/config";
import mongoose from "mongoose";

await mongoose.connect(process.env.MONGO_URL, process.env.SEED_DB ? { dbName: process.env.SEED_DB } : {});
const db = mongoose.connection.db;
const names = async () => (await db.listCollections().toArray()).map((c) => c.name);

for (const [from, to] of [["products", "employees"], ["orders", "departments"], ["tickets", "tasks"]]) {
  const all = await names();
  if (!all.includes(from)) continue;
  if (all.includes(to) && (await db.collection(to).countDocuments()))
    throw new Error(`${to} already has data, nothing renamed for ${from}`);
  // dropTarget only removes the empty collection a running app may have created
  await db.renameCollection(from, to, { dropTarget: true });
}
await db.collection("departments").updateMany({}, { $rename: { temp: "employeeCount", tpd: "projectsDone", tsales: "totalSales", rem: "remaining", pstatus: "paymentStatus" } });
await db.collection("tasks").updateMany({}, { $rename: { description: "title", asgnto: "assigneeName", crtby: "creatorName" } });

for (const name of await names()) process.stdout.write(`${name}: ${await db.collection(name).countDocuments()}\n`);
await mongoose.disconnect();
