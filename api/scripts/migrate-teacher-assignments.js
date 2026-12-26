
import { connectDB, db, client } from "../src/config/db.js";

const migrate = async () => {
    try {
        await connectDB();

        const teacher = await db.collection("teachers").findOne({
            teacherId: "TCH-2026-004",
            name: "Mustafizur Rahman",
        });

        if (!teacher) {
            throw new Error("Teacher not found.");
        }

        if (
            Array.isArray(teacher.assignedAssignments) &&
            teacher.assignedAssignments.length > 0
        ) {
            throw new Error(
                "Teacher already has assignedAssignments. Migration stopped."
            );
        }

        const classData = await db.collection("classes").findOne({
            classId: "CLS-006",
            name: "Class 8",
            status: "ACTIVE",
        });

        if (!classData) {
            throw new Error("Class 8 not found.");
        }

        const sectionData = await db.collection("sections").findOne({
            sectionId: "SEC-006",
            classId: classData.classId,
            name: "A",
            status: "ACTIVE",
        });

        if (!sectionData) {
            throw new Error("Section A not found.");
        }

        const subjects = await db.collection("subjects")
            .find({
                name: { $in: teacher.assignedSubjects || [] },
                status: "ACTIVE",
            })
            .toArray();

        const classSubjects = await db.collection("classSubjects")
            .find({
                classId: classData.classId,
                status: "ACTIVE",
            })
            .toArray();

        const availableSubjectIds = new Set(
            classSubjects.map((item) => item.subjectId)
        );

        const subjectIds = subjects
            .filter((subject) => availableSubjectIds.has(subject.subjectId))
            .map((subject) => subject.subjectId);

        if (subjectIds.length !== 6) {
            throw new Error(
                `Expected 6 subjects, found ${subjectIds.length}. No changes made.`
            );
        }

        const assignment = {
            classId: classData.classId,
            sectionId: sectionData.sectionId,
            subjectIds,
        };

        const result = await db.collection("teachers").updateOne(
            {
                _id: teacher._id,
                $or: [
                    { assignedAssignments: { $exists: false } },
                    { assignedAssignments: { $size: 0 } },
                ],
            },
            {
                $set: {
                    assignedAssignments: [assignment],
                    updatedAt: new Date(),
                },
            }
        );

        if (result.modifiedCount !== 1) {
            throw new Error("Assignment update failed. Please verify the teacher record.");
        }

        const updatedTeacher = await db.collection("teachers").findOne({
            _id: teacher._id,
        });

        console.log("\nMigration successful!");
        console.log("Teacher:", updatedTeacher.name);
        console.log(
            "Assigned:",
            JSON.stringify(updatedTeacher.assignedAssignments, null, 2)
        );

    } catch (error) {
        console.error("\nMigration failed:", error.message);
    } finally {
        await client.close();
    }
};

migrate();
