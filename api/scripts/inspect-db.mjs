// Read-only inspection of the School Diary database
import dotenv from "dotenv";
dotenv.config({ path: "F:/programing-hero/school-diary/api/.env" });

const { MongoClient } = await import("mongodb");

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const db = client.db(process.env.DB_NAME);

const collections = await db.listCollections().toArray();
console.log("Collections:", collections.map((c) => c.name).join(", "));

const userCount = await db.collection("user").countDocuments({});
const byRole = await db.collection("user").aggregate([
  { $group: { _id: "$userRole", count: { $sum: 1 } } },
]).toArray();
console.log("Users total:", userCount, "by role:", JSON.stringify(byRole));

const parents = await db.collection("user").find({ userRole: "PARENT" })
  .project({ email: 1, name: 1, userRole: 1 }).limit(5).toArray();
console.log("Sample parents:", JSON.stringify(parents));

const studentCount = await db.collection("students").countDocuments({});
const students = await db.collection("students").find({})
  .project({ studentId: 1, userId: 1, name: 1, className: 1, sectionName: 1, rollNumber: 1 }).limit(5).toArray();
console.log("Students total:", studentCount, "sample:", JSON.stringify(students));

// Look for any existing relationship-like fields
const anyLinkFields = await db.collection("students").findOne({
  $or: [{ parentUserId: { $exists: true } }, { parents: { $exists: true } }, { parentId: { $exists: true } }],
});
console.log("Student with parent link fields:", JSON.stringify(anyLinkFields));

// Is there a parents or parent_students collection already?
console.log("Has parent_students:", collections.some((c) => c.name === "parent_students"));
console.log("Has parents:", collections.some((c) => c.name === "parents"));

await client.close();
