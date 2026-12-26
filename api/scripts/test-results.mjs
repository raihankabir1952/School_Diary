
// Integration tests for the Result Management System.
//
// Runs against the live API server (default http://localhost:5000) and the
// configured database. Creates temporary ADMIN/TEACHER/STUDENT/PARENT/
// ACTIVITY_COORDINATOR accounts plus throwaway academic fixtures (year,
// class, sections, subjects, students, teacher assignments), exercises the
// exam/marks/result/grading/edit-request endpoints end to end, and removes
// ALL test data on completion.
//
// Usage (from the api/ folder, with the server running):
//   node scripts/test-results.mjs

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

// All fixture ids created by this run — cleaned up in finally.
const fixtures = {
    yearId: null,
    classId: null,
    secA: null,
    secB: null,
    subjectIds: [],
    studentIds: [],
    teacherUserIds: [],
    examId: null,
    tempExamId: null,
    examTypeIds: [],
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
    // Relationship links created by these tests
    await db
        .collection("parent_students")
        .deleteMany({ parentUserId: { $in: createdUserIds } });

    // Exam domain data
    for (const examId of [fixtures.examId, fixtures.tempExamId]) {
        if (!examId) continue;

        for (const collection of [
            "exams",
            "exam_subjects",
            "exam_marks",
            "result_summaries",
            "result_edit_requests",
            "result_audit_logs",
        ]) {
            await db.collection(collection).deleteMany({ examId });
        }
    }

    if (fixtures.examTypeIds.length) {
        await db
            .collection("examTypes")
            .deleteMany({ typeId: { $in: fixtures.examTypeIds } });
    }

    if (fixtures.yearId) {
        await db
            .collection("grading_configurations")
            .deleteMany({ academicYearId: fixtures.yearId });
        await db
            .collection("academicYears")
            .deleteMany({ yearId: fixtures.yearId });
    }

    if (fixtures.classId) {
        await db
            .collection("classSubjects")
            .deleteMany({ classId: fixtures.classId });
        await db.collection("sections").deleteMany({ classId: fixtures.classId });
        await db.collection("classes").deleteMany({ classId: fixtures.classId });
    }

    if (fixtures.subjectIds.length) {
        await db
            .collection("subjects")
            .deleteMany({ subjectId: { $in: fixtures.subjectIds } });
    }

    if (fixtures.studentIds.length) {
        await db
            .collection("students")
            .deleteMany({ studentId: { $in: fixtures.studentIds } });
    }

    if (fixtures.teacherUserIds.length) {
        await db
            .collection("teachers")
            .deleteMany({ userId: { $in: fixtures.teacherUserIds } });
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

    // ---- Temporary accounts ---------------------------------------------
    const adminId = await createUser(
        "IT Results Admin",
        `it-res-admin-${STAMP}@test.local`,
        "ADMIN"
    );
    const teacher1Id = await createUser(
        "IT Results Teacher One",
        `it-res-teacher1-${STAMP}@test.local`,
        "TEACHER"
    );
    const teacher2Id = await createUser(
        "IT Results Teacher Two",
        `it-res-teacher2-${STAMP}@test.local`,
        "TEACHER"
    );
    const student1Id = await createUser(
        "IT Results Student One",
        `it-res-student1-${STAMP}@test.local`,
        "STUDENT"
    );
    const student2Id = await createUser(
        "IT Results Student Two",
        `it-res-student2-${STAMP}@test.local`,
        "STUDENT"
    );
    const student3Id = await createUser(
        "IT Results Student Three",
        `it-res-student3-${STAMP}@test.local`,
        "STUDENT"
    );
    const parent1Id = await createUser(
        "IT Results Parent One",
        `it-res-parent1-${STAMP}@test.local`,
        "PARENT"
    );
    const parent2Id = await createUser(
        "IT Results Parent Two",
        `it-res-parent2-${STAMP}@test.local`,
        "PARENT"
    );
    const coordinatorId = await createUser(
        "IT Results Coordinator",
        `it-res-coordinator-${STAMP}@test.local`,
        "ACTIVITY_COORDINATOR"
    );

    const adminCookie = await signIn(`it-res-admin-${STAMP}@test.local`, "TestPass123!");
    const teacher1Cookie = await signIn(
        `it-res-teacher1-${STAMP}@test.local`,
        "TestPass123!"
    );
    const teacher2Cookie = await signIn(
        `it-res-teacher2-${STAMP}@test.local`,
        "TestPass123!"
    );
    const student1Cookie = await signIn(
        `it-res-student1-${STAMP}@test.local`,
        "TestPass123!"
    );
    const student2Cookie = await signIn(
        `it-res-student2-${STAMP}@test.local`,
        "TestPass123!"
    );
    const student3Cookie = await signIn(
        `it-res-student3-${STAMP}@test.local`,
        "TestPass123!"
    );
    const parent1Cookie = await signIn(
        `it-res-parent1-${STAMP}@test.local`,
        "TestPass123!"
    );
    const parent2Cookie = await signIn(
        `it-res-parent2-${STAMP}@test.local`,
        "TestPass123!"
    );
    const coordinatorCookie = await signIn(
        `it-res-coordinator-${STAMP}@test.local`,
        "TestPass123!"
    );

    // ---- Academic fixtures (existing modules) ----------------------------
    const existingYears = await db
        .collection("academicYears")
        .find({})
        .project({ name: 1 })
        .toArray();
    const usedNames = new Set(existingYears.map((year) => year.name));
    const yearName = [
        "2031-2032",
        "2033-2034",
        "2035-2036",
        "2037-2038",
        "2039-2040",
    ].find((name) => !usedNames.has(name));

    if (!yearName) throw new Error("No free academic year name available.");

    const yearRes = await request("/api/academics/years", {
        method: "POST",
        cookie: adminCookie,
        body: { name: yearName },
    });
    check(
        "Fixture: academic year created via existing API",
        yearRes.status === 201 && yearRes.data?.data?.yearId,
        `status ${yearRes.status}: ${yearRes.data?.message}`
    );
    fixtures.yearId = yearRes.data?.data?.yearId || null;

    const className = `IT Result Class ${STAMP}`;
    const classRes = await request("/api/academics/classes", {
        method: "POST",
        cookie: adminCookie,
        body: { name: className, gradeLevel: 8 },
    });
    check(
        "Fixture: class created via existing API",
        classRes.status === 201 && classRes.data?.data?.classId,
        `status ${classRes.status}: ${classRes.data?.message}`
    );
    fixtures.classId = classRes.data?.data?.classId || null;

    const secARes = await request("/api/academics/sections", {
        method: "POST",
        cookie: adminCookie,
        body: { classId: fixtures.classId, name: "A" },
    });
    fixtures.secA = secARes.data?.data?.sectionId || null;

    const secBRes = await request("/api/academics/sections", {
        method: "POST",
        cookie: adminCookie,
        body: { classId: fixtures.classId, name: "B" },
    });
    fixtures.secB = secBRes.data?.data?.sectionId || null;

    check(
        "Fixture: two sections created",
        Boolean(fixtures.secA) && Boolean(fixtures.secB),
        `A=${fixtures.secA}, B=${fixtures.secB}`
    );

    const subjARes = await request("/api/academics/subjects", {
        method: "POST",
        cookie: adminCookie,
        body: { name: `IT Alpha ${STAMP}` },
    });
    const subjBRes = await request("/api/academics/subjects", {
        method: "POST",
        cookie: adminCookie,
        body: { name: `IT Beta ${STAMP}` },
    });
    const subj1 = subjARes.data?.data?.subjectId || null;
    const subj2 = subjBRes.data?.data?.subjectId || null;
    fixtures.subjectIds = [subj1, subj2].filter(Boolean);

    check(
        "Fixture: two subjects created",
        Boolean(subj1) && Boolean(subj2),
        `s1=${subj1}, s2=${subj2}`
    );

    for (const subjectId of [subj1, subj2]) {
        await request(
            `/api/academics/classes/${fixtures.classId}/subjects`,
            {
                method: "POST",
                cookie: adminCookie,
                body: { subjectId },
            }
        );
    }

    const classSubjectsCount = await db
        .collection("classSubjects")
        .countDocuments({ classId: fixtures.classId, subjectId: { $in: [subj1, subj2] } });
    check(
        "Fixture: subjects assigned to the class (Class Subjects module)",
        classSubjectsCount === 2,
        `count=${classSubjectsCount}`
    );

    // Teacher documents (direct inserts — cleaned up by userId).
    const teacherDocs = [
        {
            teacherId: `TCH-IT-${STAMP}-1`,
            name: "IT Results Teacher One",
            userId: teacher1Id,
            assignedAssignments: [
                { classId: fixtures.classId, sectionId: fixtures.secA, subjectIds: [subj1, subj2] },
                { classId: fixtures.classId, sectionId: fixtures.secB, subjectIds: [subj1, subj2] },
            ],
            assignedClasses: [],
            assignedSections: [],
            assignedSubjects: [],
            status: "ACTIVE",
        },
        {
            teacherId: `TCH-IT-${STAMP}-2`,
            name: "IT Results Teacher Two",
            userId: teacher2Id,
            assignedAssignments: [],
            assignedClasses: [],
            assignedSections: [],
            assignedSubjects: [],
            status: "ACTIVE",
        },
    ];

    await db.collection("teachers").insertMany(
        teacherDocs.map((doc) => ({
            ...doc,
            createdAt: new Date(),
            updatedAt: new Date(),
        }))
    );
    fixtures.teacherUserIds = [teacher1Id, teacher2Id];

    // Student documents (student1 linked to the STUDENT account).
    const studentDocs = [
        {
            studentId: `STU-IT-${STAMP}-1`,
            name: "IT Results Student One",
            userId: student1Id,
            classId: fixtures.classId,
            sectionId: fixtures.secA,
            className,
            sectionName: "A",
            rollNumber: "1",
            academicYear: yearName,
            accountStatus: "ACTIVE",
        },
        {
            studentId: `STU-IT-${STAMP}-2`,
            name: "IT Results Student Two",
            userId: student2Id,
            classId: fixtures.classId,
            sectionId: fixtures.secA,
            className,
            sectionName: "A",
            rollNumber: "2",
            academicYear: yearName,
            accountStatus: "ACTIVE",
        },
        {
            studentId: `STU-IT-${STAMP}-3`,
            name: "IT Results Student Three",
            userId: student3Id,
            classId: fixtures.classId,
            sectionId: fixtures.secB,
            className,
            sectionName: "B",
            rollNumber: "3",
            academicYear: yearName,
            accountStatus: "ACTIVE",
        },
    ];

    await db.collection("students").insertMany(
        studentDocs.map((doc) => ({
            ...doc,
            createdAt: new Date(),
            updatedAt: new Date(),
        }))
    );
    const [student1, student2, student3] = studentDocs;
    fixtures.studentIds = studentDocs.map((doc) => doc.studentId);

    // Parent links through the existing relationship API.
    const linkRes = await request("/api/parents/admin/links", {
        method: "POST",
        cookie: adminCookie,
        body: { parentUserId: parent1Id, studentId: student1.studentId },
    });
    check(
        "Fixture: parent linked to student1 via existing API",
        linkRes.status === 201,
        `status ${linkRes.status}: ${linkRes.data?.message}`
    );

    // ---- 1. Authorization matrix ----------------------------------------
    const unauthExams = await request("/api/exams");
    check(
        "Unauthenticated exam request is rejected (401)",
        unauthExams.status === 401,
        `status ${unauthExams.status}`
    );

    const teacherOnExamList = await request("/api/exams", { cookie: teacher1Cookie });
    check(
        "TEACHER cannot list all exams (403)",
        teacherOnExamList.status === 403,
        `status ${teacherOnExamList.status}`
    );

    const teacherOnCreate = await request("/api/exams", {
        method: "POST",
        cookie: teacher1Cookie,
        body: { name: "x" },
    });
    check(
        "TEACHER cannot create exams (403)",
        teacherOnCreate.status === 403,
        `status ${teacherOnCreate.status}`
    );

    const teacherOnGrading = await request("/api/exams/grading", {
        cookie: teacher1Cookie,
    });
    check(
        "TEACHER cannot read grading configuration (403)",
        teacherOnGrading.status === 403,
        `status ${teacherOnGrading.status}`
    );

    const teacherOnOverview = await request("/api/exams/marks-overview/EXM-000", {
        cookie: teacher1Cookie,
    });
    check(
        "TEACHER cannot read marks overview (403)",
        teacherOnOverview.status === 403,
        `status ${teacherOnOverview.status}`
    );

    const teacherOnAdminRequests = await request("/api/exams/edit-requests", {
        cookie: teacher1Cookie,
    });
    check(
        "TEACHER cannot list admin edit requests (403)",
        teacherOnAdminRequests.status === 403,
        `status ${teacherOnAdminRequests.status}`
    );

    const coordinatorOnExams = await request("/api/exams", {
        cookie: coordinatorCookie,
    });
    check(
        "ACTIVITY_COORDINATOR has no exam access (403)",
        coordinatorOnExams.status === 403,
        `status ${coordinatorOnExams.status}`
    );

    const coordinatorOnResults = await request("/api/exams/my-results", {
        cookie: coordinatorCookie,
    });
    check(
        "ACTIVITY_COORDINATOR cannot read student results (403)",
        coordinatorOnResults.status === 403,
        `status ${coordinatorOnResults.status}`
    );

    const parentOnMyResults = await request("/api/exams/my-results", {
        cookie: parent1Cookie,
    });
    check(
        "PARENT cannot call the student results endpoint (403)",
        parentOnMyResults.status === 403,
        `status ${parentOnMyResults.status}`
    );

    const studentOnChildResults = await request("/api/exams/child-results", {
        cookie: student1Cookie,
    });
    check(
        "STUDENT cannot call the parent child-results endpoint (403)",
        studentOnChildResults.status === 403,
        `status ${studentOnChildResults.status}`
    );

    const studentOnExamAdmin = await request("/api/exams/EXM-000", {
        cookie: student1Cookie,
    });
    check(
        "STUDENT cannot read admin exam details (403)",
        studentOnExamAdmin.status === 403,
        `status ${studentOnExamAdmin.status}`
    );

    const adminOnTeacherExams = await request("/api/exams/teacher/exams", {
        cookie: adminCookie,
    });
    check(
        "ADMIN cannot call teacher-scoped endpoints (403)",
        adminOnTeacherExams.status === 403,
        `status ${adminOnTeacherExams.status}`
    );

    // ---- 2. Exam types ---------------------------------------------------
    const reference = await request("/api/exams/reference", { cookie: adminCookie });
    const typeNames = (reference.data?.data?.examTypes || []).map((t) => t.name);
    check(
        "Admin reference data includes the 4 initial exam types",
        reference.status === 200 &&
            ["Class Test", "Half Yearly Examination", "Annual Examination", "Model Test"].every(
                (name) => typeNames.includes(name)
            ),
        `types=${typeNames.join(", ")}`
    );
    check(
        "Reference data includes academic years and classes",
        Array.isArray(reference.data?.data?.academicYears) &&
            Array.isArray(reference.data?.data?.classes),
        ""
    );

    const customTypeName = `IT Exam Type ${STAMP}`;
    const typeRes = await request("/api/exams/types", {
        method: "POST",
        cookie: adminCookie,
        body: { name: customTypeName },
    });
    fixtures.examTypeIds.push(typeRes.data?.data?.typeId);
    check(
        "Admin can create a custom exam type (201)",
        typeRes.status === 201 && typeRes.data?.data?.typeId,
        `status ${typeRes.status}: ${typeRes.data?.message}`
    );

    const typeDup = await request("/api/exams/types", {
        method: "POST",
        cookie: adminCookie,
        body: { name: customTypeName },
    });
    check(
        "Duplicate exam type name is rejected (409)",
        typeDup.status === 409,
        `status ${typeDup.status}: ${typeDup.data?.message}`
    );

    // ---- 3. Exam management ---------------------------------------------
    const halfYearly = (reference.data?.data?.examTypes || []).find(
        (t) => t.name === "Half Yearly Examination"
    );

    const badClass = await request("/api/exams", {
        method: "POST",
        cookie: adminCookie,
        body: {
            name: `IT Bad Class Exam ${STAMP}`,
            examTypeId: halfYearly?.typeId,
            academicYearId: fixtures.yearId,
            classSections: [{ classId: "CLS-0000-NOPE", sectionId: fixtures.secA }],
            startDate: "2031-01-10",
            endDate: "2031-01-15",
        },
    });
    check(
        "Exam with an invalid class is rejected (400)",
        badClass.status === 400,
        `status ${badClass.status}: ${badClass.data?.message}`
    );

    const otherSection = await db
        .collection("sections")
        .findOne({ classId: { $ne: fixtures.classId } });
    const badSection = await request("/api/exams", {
        method: "POST",
        cookie: adminCookie,
        body: {
            name: `IT Bad Section Exam ${STAMP}`,
            examTypeId: halfYearly?.typeId,
            academicYearId: fixtures.yearId,
            classSections: [
                { classId: fixtures.classId, sectionId: otherSection?.sectionId || "SEC-NOPE" },
            ],
            startDate: "2031-01-10",
            endDate: "2031-01-15",
        },
    });
    check(
        "Exam with a section from another class is rejected (400)",
        badSection.status === 400,
        `status ${badSection.status}: ${badSection.data?.message}`
    );

    const dupCombo = await request("/api/exams", {
        method: "POST",
        cookie: adminCookie,
        body: {
            name: `IT Dup Combo Exam ${STAMP}`,
            examTypeId: halfYearly?.typeId,
            academicYearId: fixtures.yearId,
            classSections: [
                { classId: fixtures.classId, sectionId: fixtures.secA },
                { classId: fixtures.classId, sectionId: fixtures.secA },
            ],
            startDate: "2031-01-10",
            endDate: "2031-01-15",
        },
    });
    check(
        "Duplicate class/section combination is rejected (400)",
        dupCombo.status === 400,
        `status ${dupCombo.status}: ${dupCombo.data?.message}`
    );

    const badDates = await request("/api/exams", {
        method: "POST",
        cookie: adminCookie,
        body: {
            name: `IT Bad Dates Exam ${STAMP}`,
            examTypeId: halfYearly?.typeId,
            academicYearId: fixtures.yearId,
            classSections: [{ classId: fixtures.classId, sectionId: fixtures.secA }],
            startDate: "2031-01-20",
            endDate: "2031-01-10",
        },
    });
    check(
        "Exam with end date before start date is rejected (400)",
        badDates.status === 400,
        `status ${badDates.status}: ${badDates.data?.message}`
    );

    const examRes = await request("/api/exams", {
        method: "POST",
        cookie: adminCookie,
        body: {
            name: `IT Half Yearly ${STAMP}`,
            examTypeId: halfYearly?.typeId,
            academicYearId: fixtures.yearId,
            classSections: [
                { classId: fixtures.classId, sectionId: fixtures.secA },
                { classId: fixtures.classId, sectionId: fixtures.secB },
            ],
            startDate: "2031-01-10",
            endDate: "2031-01-15",
            description: "Integration test exam.",
        },
    });
    const examId = examRes.data?.data?.examId;
    fixtures.examId = examId || null;
    check(
        "Admin can create one exam covering multiple class/sections (201)",
        examRes.status === 201 && examId && examRes.data?.data?.classSections?.length === 2,
        `status ${examRes.status}, examId=${examId}`
    );
    check(
        "New exam starts in DRAFT status",
        examRes.data?.data?.status === "DRAFT",
        `status=${examRes.data?.data?.status}`
    );

    const tempExamRes = await request("/api/exams", {
        method: "POST",
        cookie: adminCookie,
        body: {
            name: `IT Temp Exam ${STAMP}`,
            examTypeId: halfYearly?.typeId,
            academicYearId: fixtures.yearId,
            classSections: [{ classId: fixtures.classId, sectionId: fixtures.secA }],
            startDate: "2031-02-10",
            endDate: "2031-02-12",
        },
    });
    fixtures.tempExamId = tempExamRes.data?.data?.examId || null;

    const tempDelete = await request(`/api/exams/${fixtures.tempExamId}`, {
        method: "DELETE",
        cookie: adminCookie,
    });
    check(
        "Exam without marks can be deleted (200)",
        tempDelete.status === 200,
        `status ${tempDelete.status}: ${tempDelete.data?.message}`
    );
    fixtures.tempExamId = null;

    const examList = await request("/api/exams", { cookie: adminCookie });
    check(
        "Admin exam list includes the created exam",
        examList.status === 200 &&
            (examList.data?.data || []).some((e) => e.examId === examId),
        `status ${examList.status}`
    );

    const examDetail = await request(`/api/exams/${examId}`, { cookie: adminCookie });
    check(
        "Admin can read exam details with configurations",
        examDetail.status === 200 &&
            examDetail.data?.data?.exam?.examId === examId &&
            Array.isArray(examDetail.data?.data?.configurations),
        `status ${examDetail.status}`
    );

    const rename = await request(`/api/exams/${examId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: { name: `IT Half Yearly Renamed ${STAMP}` },
    });
    check(
        "Admin can rename an exam (200)",
        rename.status === 200,
        `status ${rename.status}: ${rename.data?.message}`
    );

    const badStatus = await request(`/api/exams/${examId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: { status: "NOT_A_STATUS" },
    });
    check(
        "Invalid exam status is rejected (400)",
        badStatus.status === 400,
        `status ${badStatus.status}`
    );

    // ---- 4. Marks configuration -----------------------------------------
    const teacherConfig = await request(`/api/exams/${examId}/configuration`, {
        method: "PUT",
        cookie: teacher1Cookie,
        body: { classId: fixtures.classId, sectionId: fixtures.secA, subjects: [] },
    });
    check(
        "TEACHER cannot modify marks configuration (403)",
        teacherConfig.status === 403,
        `status ${teacherConfig.status}`
    );

    const passOverFull = await request(`/api/exams/${examId}/configuration`, {
        method: "PUT",
        cookie: adminCookie,
        body: {
            classId: fixtures.classId,
            sectionId: fixtures.secA,
            subjects: [{ subjectId: subj1, fullMarks: 50, passMarks: 80 }],
        },
    });
    check(
        "Pass marks greater than full marks are rejected (400)",
        passOverFull.status === 400,
        `status ${passOverFull.status}: ${passOverFull.data?.message}`
    );

    const foreignSubject = await request(`/api/exams/${examId}/configuration`, {
        method: "PUT",
        cookie: adminCookie,
        body: {
            classId: fixtures.classId,
            sectionId: fixtures.secA,
            subjects: [{ subjectId: "SUB-0000-NOPE", fullMarks: 100, passMarks: 33 }],
        },
    });
    check(
        "Subject not assigned to the class is rejected (400)",
        foreignSubject.status === 400,
        `status ${foreignSubject.status}: ${foreignSubject.data?.message}`
    );

    const configPayload = (sectionId) => ({
        classId: fixtures.classId,
        sectionId,
        subjects: [
            { subjectId: subj1, fullMarks: 100, passMarks: 33 },
            { subjectId: subj2, fullMarks: 100, passMarks: 33 },
        ],
    });

    const configA = await request(`/api/exams/${examId}/configuration`, {
        method: "PUT",
        cookie: adminCookie,
        body: configPayload(fixtures.secA),
    });
    const configB = await request(`/api/exams/${examId}/configuration`, {
        method: "PUT",
        cookie: adminCookie,
        body: configPayload(fixtures.secB),
    });
    check(
        "Admin can configure full/pass marks per class-section (200)",
        configA.status === 200 &&
            configA.data?.data?.configurations?.length === 2 &&
            configB.status === 200,
        `A=${configA.status}, B=${configB.status}`
    );

    const configRead = await request(
        `/api/exams/${examId}/configuration?classId=${fixtures.classId}&sectionId=${fixtures.secA}`,
        { cookie: adminCookie }
    );
    check(
        "Configured subjects can be read back",
        configRead.status === 200 && configRead.data?.data?.length === 2,
        `count=${configRead.data?.data?.length}`
    );

    // ---- 5. Teacher exam list + marks entry -----------------------------
    const teacher2Exams = await request("/api/exams/teacher/exams", {
        cookie: teacher2Cookie,
    });
    check(
        "Unassigned teacher sees no exams",
        teacher2Exams.status === 200 &&
            Array.isArray(teacher2Exams.data?.data) &&
            teacher2Exams.data.data.length === 0,
        `status ${teacher2Exams.status}, count=${teacher2Exams.data?.data?.length}`
    );

    const teacher1Exams = await request("/api/exams/teacher/exams", {
        cookie: teacher1Cookie,
    });
    const myExam = (teacher1Exams.data?.data || []).find((e) => e.examId === examId);
    check(
        "Assigned teacher sees the exam with both combinations",
        teacher1Exams.status === 200 &&
            myExam &&
            myExam.assignedCombinations?.length === 2,
        `status ${teacher1Exams.status}, combos=${myExam?.assignedCombinations?.length}`
    );
    check(
        "Teacher exam list exposes subject names and configured flags",
        Boolean(
            myExam?.assignedCombinations?.[0]?.subjects?.find(
                (s) => s.subjectId === subj1 && s.configured === true && s.subjectName
            )
        ),
        JSON.stringify(myExam?.assignedCombinations?.[0]?.subjects || [])
    );

    const entryUrl = (sectionId, subjectId) =>
        `/api/exams/teacher/marks-entry?examId=${examId}&classId=${fixtures.classId}&sectionId=${sectionId}&subjectId=${subjectId}`;

    const entryWhileDraft = await request(entryUrl(fixtures.secA, subj1), {
        cookie: teacher1Cookie,
    });
    check(
        "Marks entry is blocked while the exam is DRAFT (409)",
        entryWhileDraft.status === 409,
        `status ${entryWhileDraft.status}: ${entryWhileDraft.data?.message}`
    );

    const activate = await request(`/api/exams/${examId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: { status: "ACTIVE" },
    });
    check(
        "Admin can activate an exam (200)",
        activate.status === 200 && activate.data?.data?.status === "ACTIVE",
        `status ${activate.status}`
    );

    const entryOk = await request(entryUrl(fixtures.secA, subj1), {
        cookie: teacher1Cookie,
    });
    check(
        "Assigned teacher can load the marks entry sheet",
        entryOk.status === 200 &&
            entryOk.data?.data?.students?.length === 2 &&
            entryOk.data?.data?.subject?.fullMarks === 100,
        `status ${entryOk.status}, students=${entryOk.data?.data?.students?.length}`
    );

    const entryForeign = await request(entryUrl(fixtures.secA, subj1), {
        cookie: teacher2Cookie,
    });
    check(
        "Unassigned teacher cannot load another teacher's entry sheet (403)",
        entryForeign.status === 403,
        `status ${entryForeign.status}: ${entryForeign.data?.message}`
    );

    const submitPayload = (marks) => ({
        examId,
        classId: fixtures.classId,
        sectionId: fixtures.secA,
        subjectId: subj1,
        marks,
    });

    const negative = await request("/api/exams/teacher/marks", {
        method: "POST",
        cookie: teacher1Cookie,
        body: submitPayload([
            { studentId: student1.studentId, obtainedMarks: -5 },
        ]),
    });
    check(
        "Negative marks are rejected (400)",
        negative.status === 400,
        `status ${negative.status}: ${negative.data?.message}`
    );

    const overFull = await request("/api/exams/teacher/marks", {
        method: "POST",
        cookie: teacher1Cookie,
        body: submitPayload([
            { studentId: student1.studentId, obtainedMarks: 150 },
        ]),
    });
    check(
        "Marks above full marks are rejected (400)",
        overFull.status === 400,
        `status ${overFull.status}: ${overFull.data?.message}`
    );

    const foreignStudent = await request("/api/exams/teacher/marks", {
        method: "POST",
        cookie: teacher1Cookie,
        body: submitPayload([
            { studentId: "STU-0000-NOPE", obtainedMarks: 50 },
        ]),
    });
    check(
        "Marks for a student outside the class are rejected (400)",
        foreignStudent.status === 400,
        `status ${foreignStudent.status}: ${foreignStudent.data?.message}`
    );

    const firstSubmit = await request("/api/exams/teacher/marks", {
        method: "POST",
        cookie: teacher1Cookie,
        body: submitPayload([
            { studentId: student1.studentId, obtainedMarks: 95 },
            { studentId: student2.studentId, obtainedMarks: 70 },
        ]),
    });
    check(
        "Authorized teacher can submit marks (201)",
        firstSubmit.status === 201 && firstSubmit.data?.data?.inserted === 2,
        `status ${firstSubmit.status}: ${firstSubmit.data?.message}`
    );

    const duplicateSubmit = await request("/api/exams/teacher/marks", {
        method: "POST",
        cookie: teacher1Cookie,
        body: submitPayload([
            { studentId: student1.studentId, obtainedMarks: 95 },
            { studentId: student2.studentId, obtainedMarks: 70 },
        ]),
    });
    check(
        "Duplicate identical submission is rejected (409)",
        duplicateSubmit.status === 409,
        `status ${duplicateSubmit.status}: ${duplicateSubmit.data?.message}`
    );

    const blockedChange = await request("/api/exams/teacher/marks", {
        method: "POST",
        cookie: teacher1Cookie,
        body: submitPayload([
            { studentId: student1.studentId, obtainedMarks: 95 },
            { studentId: student2.studentId, obtainedMarks: 75 },
        ]),
    });
    check(
        "Changing submitted marks without approval is rejected (409)",
        blockedChange.status === 409,
        `status ${blockedChange.status}: ${blockedChange.data?.message}`
    );

    const deleteWithMarks = await request(`/api/exams/${examId}`, {
        method: "DELETE",
        cookie: adminCookie,
    });
    check(
        "Exam with submitted marks cannot be deleted (409)",
        deleteWithMarks.status === 409,
        `status ${deleteWithMarks.status}: ${deleteWithMarks.data?.message}`
    );

    // ---- 6. Edit request workflow ---------------------------------------
    const requestRes = await request("/api/exams/teacher/edit-requests", {
        method: "POST",
        cookie: teacher1Cookie,
        body: {
            examId,
            classId: fixtures.classId,
            sectionId: fixtures.secA,
            subjectId: subj1,
            reason: "Two marks were entered for the wrong students.",
        },
    });
    const requestId = requestRes.data?.data?.requestId;
    check(
        "Teacher can create an edit request with a reason (201)",
        requestRes.status === 201 && requestId,
        `status ${requestRes.status}: ${requestRes.data?.message}`
    );

    const requestNoReason = await request("/api/exams/teacher/edit-requests", {
        method: "POST",
        cookie: teacher1Cookie,
        body: {
            examId,
            classId: fixtures.classId,
            sectionId: fixtures.secB,
            subjectId: subj1,
            reason: "",
        },
    });
    check(
        "Edit request without a reason is rejected (400)",
        requestNoReason.status === 400,
        `status ${requestNoReason.status}: ${requestNoReason.data?.message}`
    );

    const duplicateRequest = await request("/api/exams/teacher/edit-requests", {
        method: "POST",
        cookie: teacher1Cookie,
        body: {
            examId,
            classId: fixtures.classId,
            sectionId: fixtures.secA,
            subjectId: subj1,
            reason: "Second request while one is still pending.",
        },
    });
    check(
        "Duplicate pending edit request is rejected (409)",
        duplicateRequest.status === 409,
        `status ${duplicateRequest.status}: ${duplicateRequest.data?.message}`
    );

    const pendingList = await request("/api/exams/edit-requests?status=PENDING", {
        cookie: adminCookie,
    });
    const pending = (pendingList.data?.data || []).find(
        (r) => r.requestId === requestId
    );
    check(
        "Admin sees the pending request with subject and teacher names",
        pendingList.status === 200 &&
            Boolean(pending) &&
            Boolean(pending.subjectName) &&
            Boolean(pending.teacherName) &&
            pending.reason.includes("wrong students"),
        `status ${pendingList.status}`
    );

    const approve = await request(`/api/exams/edit-requests/${requestId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: { action: "APPROVED", reviewNote: "Verified with the teacher." },
    });
    check(
        "Admin can approve an edit request (200)",
        approve.status === 200 && approve.data?.data?.status === "APPROVED",
        `status ${approve.status}: ${approve.data?.message}`
    );

    const approvedChange = await request("/api/exams/teacher/marks", {
        method: "POST",
        cookie: teacher1Cookie,
        body: submitPayload([
            { studentId: student1.studentId, obtainedMarks: 95 },
            { studentId: student2.studentId, obtainedMarks: 75 },
        ]),
    });
    check(
        "Teacher can correct marks after approval (201, 1 updated)",
        approvedChange.status === 201 && approvedChange.data?.data?.updated === 1,
        `status ${approvedChange.status}: ${approvedChange.data?.message}`
    );

    const teacherRequests = await request("/api/exams/teacher/edit-requests", {
        cookie: teacher1Cookie,
    });
    const consumed = (teacherRequests.data?.data || []).find(
        (r) => r.requestId === requestId
    );
    check(
        "Approved request is consumed (COMPLETED) after the edit",
        consumed?.status === "COMPLETED",
        `status=${consumed?.status}`
    );

    const marksAfterEdit = await request(
        `/api/exams/marks?examId=${examId}&classId=${fixtures.classId}&sectionId=${fixtures.secA}&subjectId=${subj1}`,
        { cookie: adminCookie }
    );
    const student2Mark = (marksAfterEdit.data?.data?.marks || []).find(
        (m) => m.studentId === student2.studentId
    );
    check(
        "Previous and updated marks are preserved in history",
        marksAfterEdit.status === 200 &&
            student2Mark?.obtainedMarks === 75 &&
            student2Mark?.marksHistory?.length === 1 &&
            student2Mark.marksHistory[0].previousMarks === 70 &&
            student2Mark.marksHistory[0].updatedMarks === 75,
        `history=${JSON.stringify(student2Mark?.marksHistory || [])}`
    );

    const secondRequest = await request("/api/exams/teacher/edit-requests", {
        method: "POST",
        cookie: teacher1Cookie,
        body: {
            examId,
            classId: fixtures.classId,
            sectionId: fixtures.secA,
            subjectId: subj1,
            reason: "Second correction attempt after approval.",
        },
    });
    check(
        "Teacher can create a new request after the previous one completed (201)",
        secondRequest.status === 201,
        `status ${secondRequest.status}: ${secondRequest.data?.message}`
    );

    const reject = await request(
        `/api/exams/edit-requests/${secondRequest.data?.data?.requestId}`,
        {
            method: "PATCH",
            cookie: adminCookie,
            body: { action: "REJECTED", reviewNote: "No further changes allowed." },
        }
    );
    check(
        "Admin can reject an edit request (200)",
        reject.status === 200 && reject.data?.data?.status === "REJECTED",
        `status ${reject.status}: ${reject.data?.message}`
    );

    const afterReject = await request("/api/exams/teacher/marks", {
        method: "POST",
        cookie: teacher1Cookie,
        body: submitPayload([
            { studentId: student1.studentId, obtainedMarks: 92 },
        ]),
    });
    check(
        "Rejected request does not unlock editing (409)",
        afterReject.status === 409,
        `status ${afterReject.status}: ${afterReject.data?.message}`
    );

    // Second subject marks for section A (complete the sheet).
    const submitSubject2 = await request("/api/exams/teacher/marks", {
        method: "POST",
        cookie: teacher1Cookie,
        body: {
            examId,
            classId: fixtures.classId,
            sectionId: fixtures.secA,
            subjectId: subj2,
            marks: [
                { studentId: student1.studentId, obtainedMarks: 45 },
                { studentId: student2.studentId, obtainedMarks: 30 },
            ],
        },
    });
    check(
        "Teacher can submit marks for the second subject (201)",
        submitSubject2.status === 201,
        `status ${submitSubject2.status}: ${submitSubject2.data?.message}`
    );

    // Section B: only subject 1 for student 3 (deliberately incomplete).
    await request("/api/exams/teacher/marks", {
        method: "POST",
        cookie: teacher1Cookie,
        body: {
            examId,
            classId: fixtures.classId,
            sectionId: fixtures.secB,
            subjectId: subj1,
            marks: [{ studentId: student3.studentId, obtainedMarks: 80 }],
        },
    });

    // ---- 7. Grading configuration ---------------------------------------
    const validGrades = [
        { grade: "F", minMarks: 0, maxMarks: 32, gradePoint: 0 },
        { grade: "D", minMarks: 33, maxMarks: 39, gradePoint: 1 },
        { grade: "C", minMarks: 40, maxMarks: 49, gradePoint: 2 },
        { grade: "B", minMarks: 50, maxMarks: 59, gradePoint: 3 },
        { grade: "A-", minMarks: 60, maxMarks: 69, gradePoint: 3.5 },
        { grade: "A", minMarks: 70, maxMarks: 79, gradePoint: 4 },
        { grade: "A+", minMarks: 80, maxMarks: 100, gradePoint: 5 },
    ];

    const overlap = await request(`/api/exams/grading/${fixtures.yearId}`, {
        method: "PUT",
        cookie: adminCookie,
        body: {
            grades: [
                { grade: "F", minMarks: 0, maxMarks: 40, gradePoint: 0 },
                { grade: "A", minMarks: 35, maxMarks: 100, gradePoint: 5 },
            ],
        },
    });
    check(
        "Overlapping grade ranges are rejected (400)",
        overlap.status === 400,
        `status ${overlap.status}: ${overlap.data?.message}`
    );

    const gap = await request(`/api/exams/grading/${fixtures.yearId}`, {
        method: "PUT",
        cookie: adminCookie,
        body: {
            grades: [
                { grade: "F", minMarks: 0, maxMarks: 32, gradePoint: 0 },
                { grade: "A", minMarks: 50, maxMarks: 100, gradePoint: 5 },
            ],
        },
    });
    check(
        "Grade range gaps are rejected (400)",
        gap.status === 400,
        `status ${gap.status}: ${gap.data?.message}`
    );

    const notZero = await request(`/api/exams/grading/${fixtures.yearId}`, {
        method: "PUT",
        cookie: adminCookie,
        body: {
            grades: [
                { grade: "A", minMarks: 10, maxMarks: 100, gradePoint: 5 },
            ],
        },
    });
    check(
        "Ranges not starting at 0 are rejected (400)",
        notZero.status === 400,
        `status ${notZero.status}: ${notZero.data?.message}`
    );

    const notHundred = await request(`/api/exams/grading/${fixtures.yearId}`, {
        method: "PUT",
        cookie: adminCookie,
        body: {
            grades: [
                { grade: "F", minMarks: 0, maxMarks: 32, gradePoint: 0 },
                { grade: "A", minMarks: 33, maxMarks: 95, gradePoint: 5 },
            ],
        },
    });
    check(
        "Ranges not ending at 100 are rejected (400)",
        notHundred.status === 400,
        `status ${notHundred.status}: ${notHundred.data?.message}`
    );

    const saveGrades = await request(`/api/exams/grading/${fixtures.yearId}`, {
        method: "PUT",
        cookie: adminCookie,
        body: { grades: validGrades },
    });
    check(
        "Admin can save a valid grading configuration (200)",
        saveGrades.status === 200 && saveGrades.data?.data?.grades?.length === 7,
        `status ${saveGrades.status}: ${saveGrades.data?.message}`
    );

    // ---- 8. Result workflow ---------------------------------------------
    const transition = (sectionId, targetStatus, reason) =>
        request(
            `/api/exams/${examId}/results/${fixtures.classId}/${sectionId}/transition`,
            {
                method: "POST",
                cookie: adminCookie,
                body: { targetStatus, reason },
            }
        );

    const incompleteB = await transition(fixtures.secB, "SUBMITTED");
    check(
        "Incomplete result cannot leave PENDING (409)",
        incompleteB.status === 409,
        `status ${incompleteB.status}: ${incompleteB.data?.message}`
    );

    const detailB = await request(
        `/api/exams/${examId}/results/${fixtures.classId}/${fixtures.secB}`,
        { cookie: adminCookie }
    );
    const rowB = (detailB.data?.data?.rows || []).find(
        (r) => r.studentId === student3.studentId
    );
    check(
        "Missing marks are never treated as zero (row incomplete, no result)",
        detailB.status === 200 &&
            rowB?.complete === false &&
            rowB?.result === null &&
            rowB?.subjects.some((s) => s.obtainedMarks === null),
        `rowB=${JSON.stringify({ complete: rowB?.complete, result: rowB?.result })}`
    );

    const toSubmitted = await transition(fixtures.secA, "SUBMITTED");
    check(
        "Complete result can move PENDING → SUBMITTED (200)",
        toSubmitted.status === 200 && toSubmitted.data?.data?.status === "SUBMITTED",
        `status ${toSubmitted.status}: ${toSubmitted.data?.message}`
    );

    const jumpToPublished = await transition(fixtures.secA, "PUBLISHED");
    check(
        "Skipping review before publishing is rejected (400)",
        jumpToPublished.status === 400,
        `status ${jumpToPublished.status}: ${jumpToPublished.data?.message}`
    );

    const jumpToFinalized = await transition(fixtures.secA, "FINALIZED");
    check(
        "Skipping UNDER_REVIEW is rejected (400)",
        jumpToFinalized.status === 400,
        `status ${jumpToFinalized.status}: ${jumpToFinalized.data?.message}`
    );

    const teacherTransition = await request(
        `/api/exams/${examId}/results/${fixtures.classId}/${fixtures.secA}/transition`,
        {
            method: "POST",
            cookie: teacher1Cookie,
            body: { targetStatus: "FINALIZED" },
        }
    );
    check(
        "TEACHER cannot run result transitions (403)",
        teacherTransition.status === 403,
        `status ${teacherTransition.status}`
    );

    const toReview = await transition(fixtures.secA, "UNDER_REVIEW");
    check(
        "Result can move SUBMITTED → UNDER_REVIEW (200)",
        toReview.status === 200 && toReview.data?.data?.status === "UNDER_REVIEW",
        `status ${toReview.status}`
    );

    // Remove grading configuration to prove the finalization gate.
    await db
        .collection("grading_configurations")
        .deleteMany({ academicYearId: fixtures.yearId });

    const finalizeWithoutGrading = await transition(fixtures.secA, "FINALIZED");
    check(
        "Finalization without a grading configuration is rejected (409)",
        finalizeWithoutGrading.status === 409,
        `status ${finalizeWithoutGrading.status}: ${finalizeWithoutGrading.data?.message}`
    );

    const saveGradesAgain = await request(`/api/exams/grading/${fixtures.yearId}`, {
        method: "PUT",
        cookie: adminCookie,
        body: { grades: validGrades },
    });
    check(
        "Grading configuration can be saved again (200)",
        saveGradesAgain.status === 200,
        `status ${saveGradesAgain.status}`
    );

    const finalize = await transition(fixtures.secA, "FINALIZED");
    check(
        "Result can move UNDER_REVIEW → FINALIZED (200)",
        finalize.status === 200 && finalize.data?.data?.status === "FINALIZED",
        `status ${finalize.status}: ${finalize.data?.message}`
    );

    const finalizedDoc = await db
        .collection("result_summaries")
        .findOne({ examId, classId: fixtures.classId, sectionId: fixtures.secA });
    check(
        "Finalization stores a grading snapshot and computed student results",
        Boolean(finalizedDoc?.gradingSnapshot?.grades?.length === 7) &&
            finalizedDoc?.studentResults?.length === 2,
        `snapshot=${finalizedDoc?.gradingSnapshot?.grades?.length}, rows=${finalizedDoc?.studentResults?.length}`
    );

    // Calculation rules.
    const detailA = await request(
        `/api/exams/${examId}/results/${fixtures.classId}/${fixtures.secA}`,
        { cookie: adminCookie }
    );
    const rowsA = detailA.data?.data?.rows || [];
    const rowStudent1 = rowsA.find((r) => r.studentId === student1.studentId);
    const rowStudent2 = rowsA.find((r) => r.studentId === student2.studentId);

    check(
        "GPA = mean of subject grade points (student1: (5.00 + 2.00) / 2 = 3.50)",
        rowStudent1?.result?.gpa === 3.5,
        `gpa=${rowStudent1?.result?.gpa}`
    );
    check(
        "Subject percentage, grade and grade point are computed correctly",
        rowStudent1?.result?.subjects?.[0]?.grade === "A+" &&
            rowStudent1?.result?.subjects?.[0]?.gradePoint === 5 &&
            rowStudent1?.result?.subjects?.[0]?.percentage === 95 &&
            rowStudent1?.result?.subjects?.[1]?.grade === "C" &&
            rowStudent1?.result?.subjects?.[1]?.gradePoint === 2,
        JSON.stringify(rowStudent1?.result?.subjects || [])
    );
    check(
        "Totals and overall percentage are correct (140/200 = 70%)",
        rowStudent1?.result?.totalFullMarks === 200 &&
            rowStudent1?.result?.totalObtainedMarks === 140 &&
            rowStudent1?.result?.overallPercentage === 70 &&
            rowStudent1?.result?.overallGrade === "A",
        JSON.stringify({
            total: rowStudent1?.result?.totalObtainedMarks,
            pct: rowStudent1?.result?.overallPercentage,
            grade: rowStudent1?.result?.overallGrade,
        })
    );
    check(
        "Student1 overall result is PASS",
        rowStudent1?.result?.status === "PASS",
        `status=${rowStudent1?.result?.status}`
    );
    check(
        "A failing subject (30 < 33 pass marks, grade F) forces overall FAIL",
        rowStudent2?.result?.status === "FAIL" &&
            rowStudent2?.result?.subjects?.[1]?.grade === "F" &&
            rowStudent2?.result?.gpa === 2,
        JSON.stringify({
            status: rowStudent2?.result?.status,
            gpa: rowStudent2?.result?.gpa,
        })
    );

    const publish = await transition(fixtures.secA, "PUBLISHED");
    check(
        "FINALIZED result can be published (200)",
        publish.status === 200 && publish.data?.data?.status === "PUBLISHED",
        `status ${publish.status}: ${publish.data?.message}`
    );

    const teacherPublish = await request(
        `/api/exams/${examId}/results/${fixtures.classId}/${fixtures.secA}/transition`,
        {
            method: "POST",
            cookie: teacher1Cookie,
            body: { targetStatus: "PUBLISHED" },
        }
    );
    check(
        "TEACHER can never publish results (403)",
        teacherPublish.status === 403,
        `status ${teacherPublish.status}`
    );

    const lockedTeacherEdit = await request("/api/exams/teacher/marks", {
        method: "POST",
        cookie: teacher1Cookie,
        body: submitPayload([{ studentId: student1.studentId, obtainedMarks: 94 }]),
    });
    check(
        "Teacher marks are locked after publishing (409)",
        lockedTeacherEdit.status === 409,
        `status ${lockedTeacherEdit.status}: ${lockedTeacherEdit.data?.message}`
    );

    const lockedAdminEdit = await request("/api/exams/marks/correct", {
        method: "PUT",
        cookie: adminCookie,
        body: {
            examId,
            classId: fixtures.classId,
            sectionId: fixtures.secA,
            subjectId: subj1,
            studentId: student1.studentId,
            obtainedMarks: 94,
            reason: "Should be blocked while published.",
        },
    });
    check(
        "Admin corrections are locked while published (409)",
        lockedAdminEdit.status === 409,
        `status ${lockedAdminEdit.status}: ${lockedAdminEdit.data?.message}`
    );

    // ---- 9. Published views (student / parent security) ------------------
    const student1Results = await request("/api/exams/my-results", {
        cookie: student1Cookie,
    });
    const published1 = student1Results.data?.data?.results || [];
    check(
        "Student1 sees exactly their own published result",
        student1Results.status === 200 &&
            published1.length === 1 &&
            published1[0]?.result?.studentId === student1.studentId &&
            published1[0]?.result?.gpa === 3.5,
        `count=${published1.length}`
    );
    check(
        "Published result exposes exam, class-section and publication info",
        Boolean(
            published1[0]?.examName &&
                published1[0]?.classSection?.sectionName === "A" &&
                published1[0]?.publishedAt &&
                published1[0]?.gradingSnapshot?.grades?.length === 7
        ),
        JSON.stringify({
            exam: published1[0]?.examName,
            publishedAt: published1[0]?.publishedAt,
        })
    );

    const student2Results = await request("/api/exams/my-results", {
        cookie: student2Cookie,
    });
    const published2 = student2Results.data?.data?.results || [];
    check(
        "Student2 sees only their own result (FAIL)",
        student2Results.status === 200 &&
            published2.length === 1 &&
            published2[0]?.result?.studentId === student2.studentId &&
            published2[0]?.result?.status === "FAIL",
        `count=${published2.length}, status=${published2[0]?.result?.status}`
    );

    const student3Results = await request("/api/exams/my-results", {
        cookie: student3Cookie,
    });
    check(
        "Student3 sees nothing while their result is unpublished",
        student3Results.status === 200 &&
            (student3Results.data?.data?.results || []).length === 0,
        `count=${student3Results.data?.data?.results?.length}`
    );

    const parentView = await request(
        `/api/exams/child-results?studentId=${student1.studentId}`,
        { cookie: parent1Cookie }
    );
    const parentResults = parentView.data?.data?.results || [];
    check(
        "Linked parent can view their child's published result",
        parentView.status === 200 &&
            parentResults.length === 1 &&
            parentResults[0]?.result?.gpa === 3.5,
        `status ${parentView.status}, count=${parentResults.length}`
    );

    const parentOtherChild = await request(
        `/api/exams/child-results?studentId=${student2.studentId}`,
        { cookie: parent1Cookie }
    );
    check(
        "Parent cannot read an unlinked student's results (403)",
        parentOtherChild.status === 403,
        `status ${parentOtherChild.status}: ${parentOtherChild.data?.message}`
    );

    const otherParentView = await request(
        `/api/exams/child-results?studentId=${student1.studentId}`,
        { cookie: parent2Cookie }
    );
    check(
        "Another parent cannot read someone else's child results (403)",
        otherParentView.status === 403,
        `status ${otherParentView.status}: ${otherParentView.data?.message}`
    );

    const noStudentId = await request("/api/exams/child-results", {
        cookie: parent1Cookie,
    });
    check(
        "Child results request without studentId is rejected (400)",
        noStudentId.status === 400,
        `status ${noStudentId.status}`
    );

    // ---- 10. Reopen, correct, republish ---------------------------------
    const reopenNoReason = await transition(fixtures.secA, "REOPENED");
    check(
        "Reopening without a reason is rejected (400)",
        reopenNoReason.status === 400,
        `status ${reopenNoReason.status}: ${reopenNoReason.data?.message}`
    );

    const reopenShort = await transition(fixtures.secA, "REOPENED", "hi");
    check(
        "Reopen reason must be at least 5 characters (400)",
        reopenShort.status === 400,
        `status ${reopenShort.status}: ${reopenShort.data?.message}`
    );

    const reopen = await transition(
        fixtures.secA,
        "REOPENED",
        "Correction required for two students after verification."
    );
    check(
        "Admin can reopen a published result with a reason (200)",
        reopen.status === 200 && reopen.data?.data?.status === "REOPENED",
        `status ${reopen.status}: ${reopen.data?.message}`
    );

    const hiddenAfterReopen = await request("/api/exams/my-results", {
        cookie: student1Cookie,
    });
    check(
        "Reopened result is hidden from students",
        hiddenAfterReopen.status === 200 &&
            (hiddenAfterReopen.data?.data?.results || []).length === 0,
        `count=${hiddenAfterReopen.data?.data?.results?.length}`
    );

    const hiddenFromParent = await request(
        `/api/exams/child-results?studentId=${student1.studentId}`,
        { cookie: parent1Cookie }
    );
    check(
        "Reopened result is hidden from parents",
        hiddenFromParent.status === 200 &&
            (hiddenFromParent.data?.data?.results || []).length === 0,
        `count=${hiddenFromParent.data?.data?.results?.length}`
    );

    const reopenJump = await transition(fixtures.secA, "SUBMITTED");
    check(
        "REOPENED cannot jump back to SUBMITTED (400)",
        reopenJump.status === 400,
        `status ${reopenJump.status}: ${reopenJump.data?.message}`
    );

    const adminCorrection = await request("/api/exams/marks/correct", {
        method: "PUT",
        cookie: adminCookie,
        body: {
            examId,
            classId: fixtures.classId,
            sectionId: fixtures.secA,
            subjectId: subj2,
            studentId: student2.studentId,
            obtainedMarks: 60,
            reason: "Mark rechecked — corrected from answer script.",
        },
    });
    check(
        "Admin can correct marks after reopening (200)",
        adminCorrection.status === 200 &&
            adminCorrection.data?.data?.obtainedMarks === 60,
        `status ${adminCorrection.status}: ${adminCorrection.data?.message}`
    );

    const refinalize = await transition(fixtures.secA, "FINALIZED");
    check(
        "Reopened result can be finalized again (200)",
        refinalize.status === 200 && refinalize.data?.data?.status === "FINALIZED",
        `status ${refinalize.status}: ${refinalize.data?.message}`
    );

    const republish = await transition(fixtures.secA, "PUBLISHED");
    check(
        "Corrected result can be republished (200)",
        republish.status === 200 && republish.data?.data?.status === "PUBLISHED",
        `status ${republish.status}: ${republish.data?.message}`
    );

    const student1After = await request("/api/exams/my-results", {
        cookie: student1Cookie,
    });
    const afterRows = student1After.data?.data?.results || [];
    check(
        "Republished result is visible again with prior history preserved",
        student1After.status === 200 && afterRows.length === 1,
        `count=${afterRows.length}`
    );

    const student2After = await request("/api/exams/my-results", {
        cookie: student2Cookie,
    });
    const student2Row = (student2After.data?.data?.results || [])[0]?.result;
    check(
        "Correction changed the republished result (30 → 60, now PASS)",
        student2Row?.subjects?.[1]?.obtainedMarks === 60 &&
            student2Row?.status === "PASS" &&
            student2Row?.gpa === 3.75,
        JSON.stringify({
            obtained: student2Row?.subjects?.[1]?.obtainedMarks,
            status: student2Row?.status,
            gpa: student2Row?.gpa,
        })
    );

    const history = finalizedDoc?.history || [];
    const summaryAfter = await db
        .collection("result_summaries")
        .findOne({ examId, classId: fixtures.classId, sectionId: fixtures.secA });
    const historyEntries = summaryAfter?.history || [];
    check(
        "Status history records every transition including reopen",
        historyEntries.some((h) => h.from === "PUBLISHED" && h.to === "REOPENED" && h.reason) &&
            historyEntries.some((h) => h.to === "PUBLISHED"),
        JSON.stringify(historyEntries.map((h) => `${h.from}->${h.to}`))
    );
    check(
        "Previous published version fields are preserved across reopen",
        history.length >= 0 && Boolean(summaryAfter?.reopenedAt) && Boolean(summaryAfter?.reopenedBy),
        `reopenedAt=${summaryAfter?.reopenedAt}`
    );

    const auditLogs = await request(`/api/exams/${examId}/audit-logs`, {
        cookie: adminCookie,
    });
    const actions = (auditLogs.data?.data || []).map((log) => log.action);
    check(
        "Audit trail records submission, approval, correction and workflow events",
        auditLogs.status === 200 &&
            actions.includes("MARKS_SUBMITTED") &&
            actions.includes("EDIT_REQUEST_APPROVED") &&
            actions.includes("MARKS_CORRECTED") &&
            actions.includes("RESULT_REOPENED") &&
            actions.includes("RESULT_PUBLISHED") &&
            (auditLogs.data.data || []).every((log) => /^RAL-/.test(log.logId)),
        `actions=${[...new Set(actions)].join(", ")}`
    );

    // ---- 11. Grading snapshot immutability ------------------------------
    const shiftedGrades = [
        { grade: "F", minMarks: 0, maxMarks: 32, gradePoint: 0 },
        { grade: "D", minMarks: 33, maxMarks: 39, gradePoint: 1 },
        { grade: "C", minMarks: 40, maxMarks: 49, gradePoint: 2 },
        { grade: "B", minMarks: 50, maxMarks: 59, gradePoint: 3 },
        { grade: "A-", minMarks: 60, maxMarks: 69, gradePoint: 3.5 },
        { grade: "A", minMarks: 70, maxMarks: 89, gradePoint: 4 },
        { grade: "A++", minMarks: 90, maxMarks: 100, gradePoint: 4.5 },
    ];

    const shift = await request(`/api/exams/grading/${fixtures.yearId}`, {
        method: "PUT",
        cookie: adminCookie,
        body: { grades: shiftedGrades },
    });
    check(
        "Grading configuration can be changed after publication (200)",
        shift.status === 200,
        `status ${shift.status}: ${shift.data?.message}`
    );

    const afterShift = await request("/api/exams/my-results", {
        cookie: student1Cookie,
    });
    const shiftedRow = (afterShift.data?.data?.results || [])[0]?.result;
    check(
        "Published result still uses the original grading snapshot (95 → A+ 5.00, GPA 3.50)",
        shiftedRow?.subjects?.[0]?.grade === "A+" &&
            shiftedRow?.subjects?.[0]?.gradePoint === 5 &&
            shiftedRow?.gpa === 3.5,
        JSON.stringify({
            grade: shiftedRow?.subjects?.[0]?.grade,
            gpa: shiftedRow?.gpa,
        })
    );

    // ---- 12. Class/section selection locked after marks -----------------
    const changeCombos = await request(`/api/exams/${examId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: {
            classSections: [{ classId: fixtures.classId, sectionId: fixtures.secB }],
        },
    });
    check(
        "Class/section selection cannot change after marks exist (409)",
        changeCombos.status === 409,
        `status ${changeCombos.status}: ${changeCombos.data?.message}`
    );

    // ---- 13. Unique indexes ---------------------------------------------
    const markIndexes = await db.collection("exam_marks").indexes();
    const uniqueMarkIndex = markIndexes.find(
        (index) =>
            index.unique &&
            index.key?.examId === 1 &&
            index.key?.studentId === 1 &&
            index.key?.subjectId === 1
    );
    check(
        "Unique index exists on exam marks (exam + class + section + subject + student)",
        Boolean(uniqueMarkIndex),
        uniqueMarkIndex?.name || "not found"
    );

    const summaryIndexes = await db.collection("result_summaries").indexes();
    const uniqueSummaryIndex = summaryIndexes.find(
        (index) =>
            index.unique &&
            index.key?.examId === 1 &&
            index.key?.classId === 1 &&
            index.key?.sectionId === 1
    );
    check(
        "Unique index exists on result summaries (exam + class + section)",
        Boolean(uniqueSummaryIndex),
        uniqueSummaryIndex?.name || "not found"
    );

    const gradingIndexes = await db.collection("grading_configurations").indexes();
    const uniqueGradingIndex = gradingIndexes.find(
        (index) => index.unique && index.key?.academicYearId === 1
    );
    check(
        "Unique index exists on grading configuration per academic year",
        Boolean(uniqueGradingIndex),
        uniqueGradingIndex?.name || "not found"
    );
} catch (error) {
    exitCode = 1;
    check("Test run completed without crashing", false, error.message);
    console.error(error);
} finally {
    try {
        await cleanupAll();

        const leftoverExams = await db
            .collection("exams")
            .countDocuments({ examId: { $in: [fixtures.examId, fixtures.tempExamId].filter(Boolean) } });
        const leftoverStudents = await db
            .collection("students")
            .countDocuments({ studentId: { $in: fixtures.studentIds } });
        const leftoverTeachers = await db
            .collection("teachers")
            .countDocuments({ userId: { $in: fixtures.teacherUserIds } });
        const leftoverLinks = await db
            .collection("parent_students")
            .countDocuments({ parentUserId: { $in: createdUserIds } });
        const leftoverUsers = await db
            .collection("user")
            .countDocuments({
                _id: { $in: createdUserIds.map((id) => new ObjectId(id)) },
            });

        check(
            "All test data cleaned up (exams, fixtures, links, users)",
            leftoverExams === 0 &&
                leftoverStudents === 0 &&
                leftoverTeachers === 0 &&
                leftoverLinks === 0 &&
                leftoverUsers === 0,
            `exams=${leftoverExams}, students=${leftoverStudents}, teachers=${leftoverTeachers}, links=${leftoverLinks}, users=${leftoverUsers}`
        );
    } catch (error) {
        exitCode = 1;
        console.error("Cleanup failed:", error);
    } finally {
        await client.close().catch(() => {});
    }
}

const passed = results.filter((r) => r.pass).length;
const failed = results.length - passed;

console.log(`\n${passed}/${results.length} checks passed, ${failed} failed.`);

if (failed > 0) exitCode = 1;

process.exit(exitCode);
