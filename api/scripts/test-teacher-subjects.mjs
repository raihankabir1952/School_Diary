// Integration tests for the Admin Teacher Subject multi-select feature.
//
// The backend already supports structured subject assignments
// (teachers.assignedAssignments = [{classId, sectionId, subjectIds}]) on both
// POST /api/teachers and PATCH /api/teachers/:teacherId. These tests verify
// that the data contract used by the new Subject multi-select dropdown is
// correct: subjects are saved as IDs, previously assigned subjects come back
// on read, class/section rows are preserved on edit, validation and role
// authorization stay intact, and legacy fields are not lost.
//
// Runs against the live API server (default http://localhost:5000) and the
// configured database. Creates temporary ADMIN/TEACHER accounts plus academic
// fixtures (class, sections, subjects), then removes ALL test data.
//
// Usage (from the api/ folder, with the server running):
//   node scripts/test-teacher-subjects.mjs

import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { ObjectId } from "mongodb";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const API = process.env.TEST_API_URL || "http://localhost:5000";
const ORIGIN = "http://localhost:3000";
const STAMP = Date.now();

// ---------------------------------------------------------------------------
// Tiny test harness
// ---------------------------------------------------------------------------
const results = [];

const check = (name, condition, detail = "") => {
    results.push({ name, pass: Boolean(condition), detail });
    console.log(`${condition ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

// ---------------------------------------------------------------------------
// HTTP helpers (manual cookie handling — no external dependencies)
// ---------------------------------------------------------------------------
const mergeCookies = (setCookies) =>
    setCookies
        .map((cookie) => cookie.split(";")[0])
        .filter(Boolean)
        .join("; ");

const request = async (path, { method = "GET", body, cookie } = {}) => {
    const headers = { Origin: ORIGIN };

    if (body) headers["Content-Type"] = "application/json";
    if (cookie) headers.Cookie = cookie;

    const response = await fetch(`${API}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
    });

    const setCookies = response.headers.getSetCookie();
    const data = await response.json().catch(() => null);

    return { status: response.status, data, cookie: mergeCookies(setCookies) };
};

const signIn = async (email, password) => {
    const response = await request("/api/auth/sign-in/email", {
        method: "POST",
        body: { email, password },
    });

    if (response.status !== 200 || !response.cookie) {
        throw new Error(
            `Sign-in failed for ${email}: ${response.status} ${JSON.stringify(response.data)}`
        );
    }

    return response.cookie;
};

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------
const { auth } = await import("../src/config/auth.js");
const { MongoClient } = await import("mongodb");

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const db = client.db(process.env.DB_NAME);

const createdUserIds = [];
const fixtures = {
    classId: null,
    sectionIds: [],
    subjectIds: [],
    teacherUserId: null,
    teacherId: null,
};

const createUser = async (name, email, userRole) => {
    const password = "TestPass123!";
    const result = await auth.api.createUser({
        body: {
            name,
            email,
            password,
            role: "user",
            data: { userRole },
        },
    });

    const id = result?.user?.id;

    if (!id) throw new Error(`Could not create ${userRole} user ${email}`);

    createdUserIds.push(id);
    return id;
};

const removeCreatedUsers = async () => {
    for (const id of createdUserIds) {
        const oid = ObjectId.isValid(id) ? new ObjectId(id) : null;
        const idFilter = oid ? { $in: [id, oid] } : id;

        await db.collection("user").deleteMany({ _id: idFilter });
        await db.collection("session").deleteMany({ userId: idFilter });
        await db.collection("account").deleteMany({ userId: idFilter });
        await db
            .collection("verification")
            .deleteMany({ identifier: { $regex: `^${id}` } });
    }
};

const cleanupAll = async () => {
    // Teacher created through POST /api/teachers (also creates an auth user)
    if (fixtures.teacherId) {
        await db.collection("teachers").deleteMany({
            teacherId: fixtures.teacherId,
        });
    }

    if (fixtures.teacherUserId) {
        const oid = ObjectId.isValid(fixtures.teacherUserId)
            ? new ObjectId(fixtures.teacherUserId)
            : null;
        const idFilter = oid
            ? { $in: [fixtures.teacherUserId, oid] }
            : fixtures.teacherUserId;

        await db.collection("user").deleteMany({ _id: idFilter });
        await db.collection("session").deleteMany({ userId: idFilter });
        await db.collection("account").deleteMany({ userId: idFilter });
    }

    // Academic fixtures
    if (fixtures.classId) {
        await db
            .collection("classSubjects")
            .deleteMany({ classId: fixtures.classId });
        await db.collection("sections").deleteMany({
            classId: fixtures.classId,
        });
        await db.collection("classes").deleteMany({
            classId: fixtures.classId,
        });
    }

    if (fixtures.subjectIds.length) {
        await db
            .collection("subjects")
            .deleteMany({ subjectId: { $in: fixtures.subjectIds } });
    }

    await removeCreatedUsers();
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
let exitCode = 0;

try {
    // ---- Preflight -------------------------------------------------------
    const ping = await request("/");
    check("API server is reachable", ping.status === 200, `status ${ping.status}`);

    const adminId = await createUser(
        "IT TeacherSubjects Admin",
        `it-tsub-admin-${STAMP}@test.local`,
        "ADMIN"
    );
    const teacherId = await createUser(
        "IT TeacherSubjects Teacher",
        `it-tsub-teacher-${STAMP}@test.local`,
        "TEACHER"
    );

    const adminCookie = await signIn(
        `it-tsub-admin-${STAMP}@test.local`,
        "TestPass123!"
    );
    const teacherCookie = await signIn(
        `it-tsub-teacher-${STAMP}@test.local`,
        "TestPass123!"
    );

    // ---- Academic fixtures ----------------------------------------------
    const classRes = await request("/api/academics/classes", {
        method: "POST",
        cookie: adminCookie,
        body: { name: `IT TSub Class ${STAMP}`, gradeLevel: 8 },
    });
    fixtures.classId = classRes.data?.data?.classId || null;
    check(
        "Fixture: class created via existing API",
        Boolean(fixtures.classId),
        `status ${classRes.status}: ${classRes.data?.message}`
    );

    for (const sectionName of ["A", "B"]) {
        const sectionRes = await request("/api/academics/sections", {
            method: "POST",
            cookie: adminCookie,
            body: { classId: fixtures.classId, name: sectionName },
        });

        fixtures.sectionIds.push(sectionRes.data?.data?.sectionId || null);
    }

    check(
        "Fixture: two sections created",
        fixtures.sectionIds.every(Boolean),
        JSON.stringify(fixtures.sectionIds)
    );

    for (const subjectName of [
        `IT TSub Alpha ${STAMP}`,
        `IT TSub Beta ${STAMP}`,
        `IT TSub Gamma ${STAMP}`,
    ]) {
        const subjectRes = await request("/api/academics/subjects", {
            method: "POST",
            cookie: adminCookie,
            body: { name: subjectName },
        });

        fixtures.subjectIds.push(subjectRes.data?.data?.subjectId || null);
    }

    const [subj1, subj2, subj3] = fixtures.subjectIds;
    check(
        "Fixture: three subjects created",
        Boolean(subj1) && Boolean(subj2) && Boolean(subj3),
        JSON.stringify(fixtures.subjectIds)
    );

    // Assign only subj1 + subj2 to the class (subj3 stays unassigned).
    for (const subjectId of [subj1, subj2]) {
        await request(`/api/academics/classes/${fixtures.classId}/subjects`, {
            method: "POST",
            cookie: adminCookie,
            body: { subjectId },
        });
    }

    const classSubjectsCount = await db
        .collection("classSubjects")
        .countDocuments({
            classId: fixtures.classId,
            subjectId: { $in: [subj1, subj2] },
        });
    check(
        "Fixture: two subjects assigned to the class",
        classSubjectsCount === 2,
        `count=${classSubjectsCount}`
    );

    // ---- Subjects API used by the dropdown -------------------------------
    const classSubjectsRes = await request(
        `/api/academics/classes/${fixtures.classId}/subjects`,
        { cookie: adminCookie }
    );
    const dropdownOptions = classSubjectsRes.data?.data?.assignments || [];
    check(
        "Subjects API returns subjectId/subjectName/status for the dropdown",
        classSubjectsRes.status === 200 &&
            dropdownOptions.length === 2 &&
            dropdownOptions.every(
                (item) =>
                    typeof item.subjectId === "string" &&
                    typeof item.subjectName === "string" &&
                    item.status === "ACTIVE" &&
                    item.subjectStatus === "ACTIVE"
            ),
        `options=${dropdownOptions
            .map((item) => `${item.subjectId}:${item.subjectName}`)
            .join(", ")}`
    );

    // ---- Create teacher with structured subject assignments --------------
    const createRes = await request("/api/teachers", {
        method: "POST",
        cookie: adminCookie,
        body: {
            name: `IT TSub Teacher ${STAMP}`,
            dateOfBirth: "1995-01-01",
            gender: "Male",
            phone: "01700000000",
            address: "Dhaka, Bangladesh",
            qualification: "BSc in Mathematics",
            designation: "Senior Teacher",
            joiningDate: "2020-01-01",
            employmentType: "Full-time",
            temporaryPassword: "TestPass123!",
            assignedAssignments: [
                {
                    classId: fixtures.classId,
                    sectionId: fixtures.sectionIds[0],
                    subjectIds: [subj1, subj2],
                },
                {
                    classId: fixtures.classId,
                    sectionId: fixtures.sectionIds[1],
                    subjectIds: [subj1],
                },
            ],
            assignedSubjects: [],
            assignedClasses: [],
            assignedSections: [],
        },
    });

    fixtures.teacherId = createRes.data?.data?.teacherId || null;
    fixtures.teacherUserId = createRes.data?.data?.teacher?.userId || null;

    if (fixtures.teacherUserId) {
        createdUserIds.push(fixtures.teacherUserId);
    }

    check(
        "Admin can create a teacher with multiple subjects per assignment (201)",
        createRes.status === 201 && Boolean(fixtures.teacherId),
        `status ${createRes.status}: ${createRes.data?.message}`
    );

    // ---- Read back: previously assigned subjects appear as selected ------
    const readRes = await request(`/api/teachers/${fixtures.teacherId}`, {
        cookie: adminCookie,
    });
    const readAssignments = readRes.data?.data?.assignedAssignments || [];

    check(
        "GET teacher returns assignedAssignments with subject IDs (Edit mode pre-selection)",
        readRes.status === 200 &&
            readAssignments.length === 2 &&
            readAssignments[0].subjectIds.length === 2 &&
            readAssignments[0].subjectIds.every((id) =>
                [subj1, subj2].includes(id)
            ),
        JSON.stringify(readAssignments)
    );

    check(
        "Class and section IDs are returned alongside subject IDs",
        readAssignments.every(
            (item) =>
                item.classId === fixtures.classId &&
                typeof item.sectionId === "string"
        ),
        JSON.stringify(readAssignments.map((item) => item.sectionId))
    );

    // ---- Edit: update subjects, preserve class/section rows --------------
    const updateRes = await request(`/api/teachers/${fixtures.teacherId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: {
            assignedAssignments: [
                {
                    classId: fixtures.classId,
                    sectionId: fixtures.sectionIds[0],
                    subjectIds: [subj2],
                },
                {
                    classId: fixtures.classId,
                    sectionId: fixtures.sectionIds[1],
                    subjectIds: [subj1, subj2],
                },
            ],
        },
    });

    const afterUpdate = await request(`/api/teachers/${fixtures.teacherId}`, {
        cookie: adminCookie,
    });
    const updatedAssignments = afterUpdate.data?.data?.assignedAssignments || [];

    check(
        "PATCH updates selected subject IDs (200)",
        updateRes.status === 200,
        `status ${updateRes.status}: ${updateRes.data?.message}`
    );

    check(
        "Editing subjects preserves every class/section row",
        updatedAssignments.length === 2 &&
            updatedAssignments[0].sectionId === fixtures.sectionIds[0] &&
            updatedAssignments[1].sectionId === fixtures.sectionIds[1],
        JSON.stringify(updatedAssignments)
    );

    check(
        "Edited row contains exactly the newly selected subjects",
        updatedAssignments[0].subjectIds.length === 1 &&
            updatedAssignments[0].subjectIds[0] === subj2,
        JSON.stringify(updatedAssignments[0]?.subjectIds)
    );

    check(
        "Untouched row keeps its original subjects",
        updatedAssignments[1].subjectIds.length === 2 &&
            updatedAssignments[1].subjectIds.includes(subj1) &&
            updatedAssignments[1].subjectIds.includes(subj2),
        JSON.stringify(updatedAssignments[1]?.subjectIds)
    );

    // ---- Validation stays intact ----------------------------------------
    const unassignedRes = await request(
        `/api/teachers/${fixtures.teacherId}`,
        {
            method: "PATCH",
            cookie: adminCookie,
            body: {
                assignedAssignments: [
                    {
                        classId: fixtures.classId,
                        sectionId: fixtures.sectionIds[0],
                        subjectIds: [subj3],
                    },
                ],
            },
        }
    );
    check(
        "Rejects a subject that is not assigned to the class (400)",
        unassignedRes.status === 400,
        `status ${unassignedRes.status}: ${unassignedRes.data?.message}`
    );

    const emptyRes = await request(`/api/teachers/${fixtures.teacherId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: {
            assignedAssignments: [
                {
                    classId: fixtures.classId,
                    sectionId: fixtures.sectionIds[0],
                    subjectIds: [],
                },
            ],
        },
    });
    check(
        "Rejects an assignment with no subjects (400)",
        emptyRes.status === 400,
        `status ${emptyRes.status}: ${emptyRes.data?.message}`
    );

    const wrongSectionRes = await request(
        `/api/teachers/${fixtures.teacherId}`,
        {
            method: "PATCH",
            cookie: adminCookie,
            body: {
                assignedAssignments: [
                    {
                        classId: fixtures.classId,
                        sectionId: "SEC-DOES-NOT-EXIST",
                        subjectIds: [subj1],
                    },
                ],
            },
        }
    );
    check(
        "Rejects a section that does not belong to the class (400)",
        wrongSectionRes.status === 400,
        `status ${wrongSectionRes.status}: ${wrongSectionRes.data?.message}`
    );

    // ---- Legacy fields are preserved -------------------------------------
    const legacyRes = await request(`/api/teachers/${fixtures.teacherId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: {
            assignedClasses: ["Class 8"],
            assignedSections: ["A"],
            assignedSubjects: ["Legacy Subject"],
        },
    });
    check(
        "Legacy assignment fields can still be written (200)",
        legacyRes.status === 200,
        `status ${legacyRes.status}: ${legacyRes.data?.message}`
    );

    await request(`/api/teachers/${fixtures.teacherId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: {
            assignedAssignments: [
                {
                    classId: fixtures.classId,
                    sectionId: fixtures.sectionIds[0],
                    subjectIds: [subj1],
                },
                {
                    classId: fixtures.classId,
                    sectionId: fixtures.sectionIds[1],
                    subjectIds: [subj1],
                },
            ],
        },
    });

    const preservedRes = await request(
        `/api/teachers/${fixtures.teacherId}`,
        { cookie: adminCookie }
    );
    const preserved = preservedRes.data?.data || {};

    check(
        "Updating subjects does not overwrite legacy class/section/subject data",
        JSON.stringify(preserved.assignedClasses) ===
            JSON.stringify(["Class 8"]) &&
            JSON.stringify(preserved.assignedSections) ===
                JSON.stringify(["A"]) &&
            JSON.stringify(preserved.assignedSubjects) ===
                JSON.stringify(["Legacy Subject"]),
        `classes=${JSON.stringify(preserved.assignedClasses)}, sections=${JSON.stringify(
            preserved.assignedSections
        )}, subjects=${JSON.stringify(preserved.assignedSubjects)}`
    );

    check(
        "Updating legacy fields does not lose the structured assignments",
        Array.isArray(preserved.assignedAssignments) &&
            preserved.assignedAssignments.length === 2,
        JSON.stringify(preserved.assignedAssignments)
    );

    // ---- Authorization stays intact --------------------------------------
    const teacherEditRes = await request(
        `/api/teachers/${fixtures.teacherId}`,
        {
            method: "PATCH",
            cookie: teacherCookie,
            body: {
                assignedAssignments: [
                    {
                        classId: fixtures.classId,
                        sectionId: fixtures.sectionIds[0],
                        subjectIds: [subj3],
                    },
                ],
            },
        }
    );
    check(
        "TEACHER role cannot edit subject assignments (403)",
        teacherEditRes.status === 403,
        `status ${teacherEditRes.status}`
    );

    const teacherReadRes = await request(
        `/api/teachers/${fixtures.teacherId}`,
        { cookie: teacherCookie }
    );
    check(
        "TEACHER role cannot read admin teacher details (403)",
        teacherReadRes.status === 403,
        `status ${teacherReadRes.status}`
    );
} catch (error) {
    console.error("Test run crashed:", error);
    results.push({ name: "Test run crashed", pass: false, detail: error.message });
} finally {
    try {
        await cleanupAll();
        console.log("\nCleanup complete.");
    } catch (cleanupError) {
        console.error("Cleanup failed:", cleanupError.message);
        exitCode = 1;
    }

    await client.close();
}

const passed = results.filter((result) => result.pass).length;
const failed = results.length - passed;

console.log(`\n${passed}/${results.length} checks passed, ${failed} failed.`);

if (failed > 0) exitCode = 1;

process.exit(exitCode);
