
// One-off cleanup for fixtures leaked by a timed-out test run.
// Usage: node scripts/cleanup-stamp.mjs <stamp>

const STAMP = process.argv[2];

if (!STAMP) {
    console.error("Usage: node scripts/cleanup-stamp.mjs <stamp>");
    process.exit(1);
}

const dotenv = await import("dotenv");
const { fileURLToPath } = await import("node:url");
dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const { MongoClient } = await import("mongodb");

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const db = client.db(process.env.DB_NAME);

const years = await db
    .collection("academicYears")
    .find({ name: { $in: ["2031-2032", "2033-2034", "2035-2036", "2037-2038", "2039-2040"] } })
    .project({ yearId: 1, name: 1 })
    .toArray();

const classes = await db
    .collection("classes")
    .find({ name: { $regex: STAMP } })
    .project({ classId: 1 })
    .toArray();

const classIds = classes.map((c) => c.classId);

const subjects = await db
    .collection("subjects")
    .find({ name: { $regex: STAMP } })
    .project({ subjectId: 1 })
    .toArray();

const subjectIds = subjects.map((s) => s.subjectId);

const students = await db
    .collection("students")
    .find({ studentId: { $regex: STAMP } })
    .project({ studentId: 1 })
    .toArray();

const studentIds = students.map((s) => s.studentId);

const teachers = await db
    .collection("teachers")
    .find({ teacherId: { $regex: STAMP } })
    .project({ userId: 1 })
    .toArray();

const teacherUserIds = teachers.map((t) => t.userId).filter(Boolean);

const users = await db
    .collection("user")
    .find({ email: { $regex: STAMP } })
    .project({ email: 1 })
    .toArray();

const examTypes = await db
    .collection("examTypes")
    .find({ name: { $regex: STAMP } })
    .project({ typeId: 1 })
    .toArray();

const typeIds = examTypes.map((t) => t.typeId);

// Exams created by the leaked run (matched by stamp in the name).
const exams = await db
    .collection("exams")
    .find({ name: { $regex: STAMP } })
    .project({ examId: 1 })
    .toArray();

const examIds = exams.map((e) => e.examId);

for (const examId of examIds) {
    for (const collection of [
        "exams",
        "exam_subjects",
        "exam_marks",
        "result_summaries",
        "result_edit_requests",
        "result_audit_logs",
    ]) {
        const res = await db.collection(collection).deleteMany({ examId });
        if (res.deletedCount) console.log(`${collection}: ${res.deletedCount} deleted`);
    }
}

if (typeIds.length) {
    const res = await db.collection("examTypes").deleteMany({ typeId: { $in: typeIds } });
    console.log(`examTypes: ${res.deletedCount} deleted`);
}

for (const year of years) {
    const g = await db.collection("grading_configurations").deleteMany({ academicYearId: year.yearId });
    const y = await db.collection("academicYears").deleteMany({ yearId: year.yearId });
    console.log(`grading_configurations(${year.name}): ${g.deletedCount}, academicYears: ${y.deletedCount}`);
}

if (classIds.length) {
    const cs = await db.collection("classSubjects").deleteMany({ classId: { $in: classIds } });
    const sec = await db.collection("sections").deleteMany({ classId: { $in: classIds } });
    const cls = await db.collection("classes").deleteMany({ classId: { $in: classIds } });
    console.log(`classSubjects: ${cs.deletedCount}, sections: ${sec.deletedCount}, classes: ${cls.deletedCount}`);
}

if (subjectIds.length) {
    const res = await db.collection("subjects").deleteMany({ subjectId: { $in: subjectIds } });
    console.log(`subjects: ${res.deletedCount} deleted`);
}

if (studentIds.length) {
    const res = await db.collection("students").deleteMany({ studentId: { $in: studentIds } });
    console.log(`students: ${res.deletedCount} deleted`);
}

if (teacherUserIds.length) {
    const res = await db.collection("teachers").deleteMany({ userId: { $in: teacherUserIds } });
    console.log(`teachers: ${res.deletedCount} deleted`);
}

// Parent links to leaked students
if (studentIds.length) {
    const res = await db.collection("parent_students").deleteMany({ studentId: { $in: studentIds } });
    console.log(`parent_students: ${res.deletedCount} deleted`);
}

// Auth users by email stamp
for (const user of users) {
    const found = await db.collection("user").findOne({ email: user.email });
    if (!found) continue;
    const id = found._id;
    await db.collection("session").deleteMany({ userId: id });
    await db.collection("account").deleteMany({ userId: id });
    await db.collection("verification").deleteMany({ identifier: { $regex: `^${id}` } });
    await db.collection("user").deleteOne({ _id: id });
}
console.log(`users: ${users.length} processed`);

await client.close();
console.log("Cleanup done.");
