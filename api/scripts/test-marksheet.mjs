
// Integration tests for the PDF Marksheet download feature.
//
// Runs against the live API server (default http://localhost:5000) and the
// configured database. Creates temporary ADMIN/TEACHER/STUDENT/PARENT
// accounts plus throwaway academic fixtures (year, class, sections, six
// subjects including a long name, students, parent link), publishes one
// class-section result and finalizes another, then exercises the
// GET /api/exams/:examId/marksheet endpoint end to end:
//   role authorization (student/parent/admin), ownership and parent-child
//   re-verification, unpublished/reopened gating, PDF magic bytes, the
//   server-generated filename, and PDF text content compared against the
//   existing published result (my-results). Removes ALL test data on
//   completion.
//
// Usage (from the api/ folder, with the server running):
//   node scripts/test-marksheet.mjs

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

// Download helper — returns status, all response headers and the raw bytes
// (PDF or JSON error body).
const download = async (path, cookie) => {
    const headers = { Origin: ORIGIN };
    if (cookie) headers.Cookie = cookie;

    const response = await fetch(`${API}${path}`, { headers });
    const buffer = Buffer.from(await response.arrayBuffer());

    const contentType = response.headers.get("content-type") || "";
    let data = null;

    if (contentType.includes("json")) {
        try {
            data = JSON.parse(buffer.toString("utf8"));
        } catch {
            data = null;
        }
    }

    return {
        status: response.status,
        headers: Object.fromEntries(
            [...response.headers.entries()].map(([key, value]) => [
                key.toLowerCase(),
                value,
            ])
        ),
        buffer,
        data,
    };
};

// ---------------------------------------------------------------------------
// PDF helpers (streams are generated uncompressed, so text is extractable)
// ---------------------------------------------------------------------------
const isPdf = (res) =>
    res.status === 200 &&
    res.buffer.length > 5 &&
    res.buffer.subarray(0, 5).toString("latin1") === "%PDF-";

const filenameFromDisposition = (value) => {
    if (!value) return null;

    const utf8 = value.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8) {
        try {
            return decodeURIComponent(utf8[1]);
        } catch {
            return utf8[1];
        }
    }

    const plain = value.match(/filename="?([^";]+)"?/i);
    return plain ? plain[1] : null;
};

// Extract text from the uncompressed content streams. pdfkit renders with
// hex strings inside TJ arrays (kerning splits a line into several hex
// segments), so concatenate every hex segment per text-showing operation,
// then join operations with newlines. Literal (… ) Tj is handled too.
const extractPdfText = (buffer) => {
    const raw = buffer.toString("latin1");
    const lines = [];
    const pattern = /(\[[^\]]*\]|<[^>]*>|\([^)]*\))\s*(TJ|Tj)/g;
    let match;

    while ((match = pattern.exec(raw))) {
        const body = match[1];
        const hexSegments = body.match(/<[0-9A-Fa-f\s]*>/g) || [];
        const literalSegments = body.match(/\(([^)]*)\)/g) || [];

        let text = hexSegments
            .map((segment) =>
                Buffer.from(segment.slice(1, -1).replace(/\s+/g, ""), "hex").toString(
                    "latin1"
                )
            )
            .join("");

        if (!text && literalSegments.length) {
            text = literalSegments
                .map((segment) => segment.slice(1, -1).replace(/\\([()\\])/g, "$1"))
                .join("");
        }

        if (text) lines.push(text);
    }

    return lines.join("\n");
};

// Mirrors the API filename sanitization for exact filename assertions.
const sanitizeSegment = (value) =>
    String(value ?? "")
        .replace(/[^A-Za-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 60);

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
    if (fixtures.examId) {
        for (const collection of [
            "exams",
            "exam_subjects",
            "exam_marks",
            "result_summaries",
            "result_edit_requests",
            "result_audit_logs",
        ]) {
            await db.collection(collection).deleteMany({ examId: fixtures.examId });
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
        "Marksheet Admin",
        `mk-admin-${STAMP}@test.local`,
        "ADMIN"
    );
    const teacher1Id = await createUser(
        "Marksheet Teacher",
        `mk-teacher-${STAMP}@test.local`,
        "TEACHER"
    );
    const student1Id = await createUser(
        "Marksheet Student One",
        `mk-student1-${STAMP}@test.local`,
        "STUDENT"
    );
    const student2Id = await createUser(
        "Marksheet Student Two",
        `mk-student2-${STAMP}@test.local`,
        "STUDENT"
    );
    const student3Id = await createUser(
        "Marksheet Student Three",
        `mk-student3-${STAMP}@test.local`,
        "STUDENT"
    );
    const parent1Id = await createUser(
        "Marksheet Parent One",
        `mk-parent1-${STAMP}@test.local`,
        "PARENT"
    );
    const parent2Id = await createUser(
        "Marksheet Parent Two",
        `mk-parent2-${STAMP}@test.local`,
        "PARENT"
    );

    const adminCookie = await signIn(`mk-admin-${STAMP}@test.local`, "TestPass123!");
    const teacher1Cookie = await signIn(
        `mk-teacher-${STAMP}@test.local`,
        "TestPass123!"
    );
    const student1Cookie = await signIn(
        `mk-student1-${STAMP}@test.local`,
        "TestPass123!"
    );
    const student2Cookie = await signIn(
        `mk-student2-${STAMP}@test.local`,
        "TestPass123!"
    );
    const student3Cookie = await signIn(
        `mk-student3-${STAMP}@test.local`,
        "TestPass123!"
    );
    const parent1Cookie = await signIn(
        `mk-parent1-${STAMP}@test.local`,
        "TestPass123!"
    );
    const parent2Cookie = await signIn(
        `mk-parent2-${STAMP}@test.local`,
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
        "2041-2042",
        "2043-2044",
        "2045-2046",
        "2047-2048",
        "2049-2050",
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

    const className = `Marksheet Class ${STAMP}`;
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

    // Six subjects — includes the long name from the requirements. Subject
    // names are globally unique, so an existing subject with the same name
    // is reused (and never deleted by cleanup).
    const SUBJECT_NAMES = [
        "Bangladesh and Global Studies",
        "English",
        "Mathematics",
        "Science",
        "Religion and Moral Education",
        "Information and Communication Technology",
    ];

    const subjectDocs = [];

    for (const name of SUBJECT_NAMES) {
        const res = await request("/api/academics/subjects", {
            method: "POST",
            cookie: adminCookie,
            body: { name },
        });

        let subjectId = res.data?.data?.subjectId || null;
        let owned = res.status === 201 && Boolean(subjectId);

        if (!subjectId) {
            const existing = await db
                .collection("subjects")
                .findOne({ $or: [{ nameLower: name.toLowerCase() }, { name }] });
            subjectId = existing?.subjectId || null;
        }

        if (subjectId) {
            subjectDocs.push({ name, subjectId, owned });
            if (owned) fixtures.subjectIds.push(subjectId);
        }
    }

    const subjectIds = subjectDocs.map((doc) => doc.subjectId);

    check(
        "Fixture: six subjects ready (incl. long names)",
        subjectDocs.length === 6,
        `count=${subjectDocs.length}`
    );

    for (const subjectId of subjectIds) {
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
            subjectId: { $in: subjectIds },
        });
    check(
        "Fixture: all six subjects assigned to the class",
        classSubjectsCount === 6,
        `count=${classSubjectsCount}`
    );

    // Teacher document (direct insert — cleaned up by userId) assigned to
    // both sections for all six subjects.
    await db.collection("teachers").insertOne({
        teacherId: `TCH-MK-${STAMP}`,
        name: "Marksheet Teacher",
        userId: teacher1Id,
        assignedAssignments: [
            { classId: fixtures.classId, sectionId: fixtures.secA, subjectIds },
            { classId: fixtures.classId, sectionId: fixtures.secB, subjectIds },
        ],
        assignedClasses: [],
        assignedSections: [],
        assignedSubjects: [],
        status: "ACTIVE",
        createdAt: new Date(),
        updatedAt: new Date(),
    });
    fixtures.teacherUserIds = [teacher1Id];

    // Student documents (student1 linked to the STUDENT account).
    const studentDocs = [
        {
            studentId: `STU-MK-${STAMP}-1`,
            name: "Marksheet Student One",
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
            studentId: `STU-MK-${STAMP}-2`,
            name: "Marksheet Student Two",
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
            studentId: `STU-MK-${STAMP}-3`,
            name: "Marksheet Student Three",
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

    // Parent1 is linked to student1; parent2 stays unlinked.
    const linkRes = await request("/api/parents/admin/links", {
        method: "POST",
        cookie: adminCookie,
        body: { parentUserId: parent1Id, studentId: student1.studentId },
    });
    check(
        "Fixture: parent1 linked to student1 via existing API",
        linkRes.status === 201,
        `status ${linkRes.status}: ${linkRes.data?.message}`
    );

    // ---- Exam + grading + configuration ---------------------------------
    const reference = await request("/api/exams/reference", { cookie: adminCookie });
    const halfYearly = (reference.data?.data?.examTypes || []).find(
        (type) => type.name === "Half Yearly Examination"
    );

    const examName = `IT Marks Exam ${STAMP}`;
    const examRes = await request("/api/exams", {
        method: "POST",
        cookie: adminCookie,
        body: {
            name: examName,
            examTypeId: halfYearly?.typeId,
            academicYearId: fixtures.yearId,
            classSections: [
                { classId: fixtures.classId, sectionId: fixtures.secA },
                { classId: fixtures.classId, sectionId: fixtures.secB },
            ],
            startDate: "2031-01-10",
            endDate: "2031-01-15",
            description: "Marksheet integration test exam.",
        },
    });
    const examId = examRes.data?.data?.examId;
    fixtures.examId = examId || null;
    check(
        "Fixture: exam created in DRAFT status (201)",
        examRes.status === 201 && examId && examRes.data?.data?.status === "DRAFT",
        `status ${examRes.status}, examId=${examId}`
    );

    // Marks configuration for both sections (all six subjects, 100/33).
    const configPayload = (sectionId) => ({
        classId: fixtures.classId,
        sectionId,
        subjects: subjectIds.map((subjectId) => ({
            subjectId,
            fullMarks: 100,
            passMarks: 33,
        })),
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
        "Fixture: six subjects configured for both sections (200)",
        configA.status === 200 &&
            configA.data?.data?.configurations?.length === 6 &&
            configB.status === 200 &&
            configB.data?.data?.configurations?.length === 6,
        `A=${configA.status}/${configA.data?.data?.configurations?.length}, B=${configB.status}`
    );

    const activate = await request(`/api/exams/${examId}`, {
        method: "PATCH",
        cookie: adminCookie,
        body: { status: "ACTIVE" },
    });
    check(
        "Fixture: exam activated (200)",
        activate.status === 200 && activate.data?.data?.status === "ACTIVE",
        `status ${activate.status}`
    );

    // Grading configuration (7 ranges covering 0–100) — required before
    // finalization captures the grading snapshot.
    const grades = [
        { grade: "F", minMarks: 0, maxMarks: 39, gradePoint: 0 },
        { grade: "D", minMarks: 40, maxMarks: 49, gradePoint: 1 },
        { grade: "C", minMarks: 50, maxMarks: 59, gradePoint: 2 },
        { grade: "B", minMarks: 60, maxMarks: 69, gradePoint: 3 },
        { grade: "A-", minMarks: 70, maxMarks: 79, gradePoint: 3.5 },
        { grade: "A", minMarks: 80, maxMarks: 89, gradePoint: 4 },
        { grade: "A+", minMarks: 90, maxMarks: 100, gradePoint: 5 },
    ];

    const saveGrades = await request(`/api/exams/grading/${fixtures.yearId}`, {
        method: "PUT",
        cookie: adminCookie,
        body: { grades },
    });
    check(
        "Fixture: grading configuration saved (200, 7 ranges)",
        saveGrades.status === 200 && saveGrades.data?.data?.grades?.length === 7,
        `status ${saveGrades.status}: ${saveGrades.data?.message}`
    );

    // ---- Teacher marks entry --------------------------------------------
    // student1: 95,88,76,64,52,41 → 416/600 = 69.33%, GPA 3.08, PASS
    // student2: 40,45,50,55,60,65 → 315/600 = 52.5%,  PASS
    // student3: 70 × 6            → 420/600 = 70%,    PASS (never published)
    const STUDENT_MARKS = {
        [student1.studentId]: [95, 88, 76, 64, 52, 41],
        [student2.studentId]: [40, 45, 50, 55, 60, 65],
        [student3.studentId]: [70, 70, 70, 70, 70, 70],
    };

    const sectionStudents = [
        { sectionId: fixtures.secA, studentIds: [student1.studentId, student2.studentId] },
        { sectionId: fixtures.secB, studentIds: [student3.studentId] },
    ];

    let marksSubmitted = 0;

    for (const { sectionId, studentIds } of sectionStudents) {
        for (let index = 0; index < subjectIds.length; index++) {
            const res = await request("/api/exams/teacher/marks", {
                method: "POST",
                cookie: teacher1Cookie,
                body: {
                    examId,
                    classId: fixtures.classId,
                    sectionId,
                    subjectId: subjectIds[index],
                    marks: studentIds.map((sid) => ({
                        studentId: sid,
                        obtainedMarks: STUDENT_MARKS[sid][index],
                    })),
                },
            });

            if (res.status === 201) {
                marksSubmitted += 1;
            } else {
                console.log(
                    `  marks failed section=${sectionId} subject=${index}: ${res.status} ${res.data?.message}`
                );
            }
        }
    }

    check(
        "Fixture: teacher entered marks for every subject and student",
        marksSubmitted === sectionStudents.length * subjectIds.length,
        `${marksSubmitted}/${sectionStudents.length * subjectIds.length}`
    );

    // ---- Result workflow -------------------------------------------------
    const transition = (sectionId, targetStatus, reason) =>
        request(
            `/api/exams/${examId}/results/${fixtures.classId}/${sectionId}/transition`,
            {
                method: "POST",
                cookie: adminCookie,
                body: { targetStatus, reason },
            }
        );

    const secAFlow = [];
    for (const status of ["SUBMITTED", "UNDER_REVIEW", "FINALIZED", "PUBLISHED"]) {
        const res = await transition(
            fixtures.secA,
            status,
            `Marksheet test: move to ${status}.`
        );
        secAFlow.push(res.status === 200 && res.data?.data?.status === status);
    }
    check(
        "Fixture: section A published (SUBMITTED → … → PUBLISHED)",
        secAFlow.every(Boolean),
        secAFlow.join(",")
    );

    const secBFlow = [];
    for (const status of ["SUBMITTED", "UNDER_REVIEW", "FINALIZED"]) {
        const res = await transition(
            fixtures.secB,
            status,
            `Marksheet test: move to ${status}.`
        );
        secBFlow.push(res.status === 200 && res.data?.data?.status === status);
    }
    check(
        "Fixture: section B finalized but NOT published",
        secBFlow.every(Boolean),
        secBFlow.join(",")
    );

    // Published result as seen by the existing Result Management system —
    // the PDF must match this exactly.
    const myResults = await request("/api/exams/my-results", {
        cookie: student1Cookie,
    });
    const publishedEntry = (myResults.data?.data?.results || []).find(
        (entry) => entry.examId === examId
    );
    const expected = publishedEntry?.result;

    check(
        "Fixture: student1 sees a PUBLISHED result via my-results",
        myResults.status === 200 &&
            Boolean(expected) &&
            Boolean(publishedEntry.publishedAt),
        `result=${Boolean(expected)}, publishedAt=${publishedEntry?.publishedAt}`
    );

    // ---- 1. Authentication ----------------------------------------------
    const unauth = await download(`/api/exams/${examId}/marksheet`);
    check(
        "Unauthenticated marksheet request is rejected (401)",
        unauth.status === 401,
        `status ${unauth.status}`
    );

    // ---- 2. Student downloads own marksheet -----------------------------
    const own = await download(`/api/exams/${examId}/marksheet`, student1Cookie);
    const ownFilename = filenameFromDisposition(own.headers["content-disposition"]);

    check(
        "Student can download their own published marksheet (200, %PDF)",
        isPdf(own) && (own.headers["content-type"] || "").includes("application/pdf"),
        `status ${own.status}, type=${own.headers["content-type"]}`
    );
    check(
        "Filename is StudentName_ExamName_AcademicYear_Marksheet.pdf",
        ownFilename ===
            `${sanitizeSegment(student1.name)}_${sanitizeSegment(
                examName
            )}_${sanitizeSegment(yearName)}_Marksheet.pdf`,
        ownFilename || "no filename"
    );
    check(
        "Content-Disposition filename is exposed through CORS",
        (own.headers["access-control-expose-headers"] || "")
            .toLowerCase()
            .includes("content-disposition"),
        own.headers["access-control-expose-headers"] || "missing"
    );

    // ---- 3. Student cannot download someone else's marksheet ------------
    const otherStudent = await download(
        `/api/exams/${examId}/marksheet?studentId=${encodeURIComponent(
            student2.studentId
        )}`,
        student1Cookie
    );
    check(
        "Student cannot download another student's marksheet (403)",
        otherStudent.status === 403,
        `status ${otherStudent.status}: ${otherStudent.data?.message}`
    );

    // ---- 4. TEACHER role is not allowed ---------------------------------
    const teacherDl = await download(
        `/api/exams/${examId}/marksheet?studentId=${encodeURIComponent(
            student1.studentId
        )}`,
        teacher1Cookie
    );
    check(
        "TEACHER cannot download marksheets (403)",
        teacherDl.status === 403,
        `status ${teacherDl.status}`
    );

    // ---- 5. Parent linked child -----------------------------------------
    const parentDl = await download(
        `/api/exams/${examId}/marksheet?studentId=${encodeURIComponent(
            student1.studentId
        )}`,
        parent1Cookie
    );
    check(
        "Parent can download linked child's marksheet (200, %PDF)",
        isPdf(parentDl),
        `status ${parentDl.status}`
    );

    // ---- 6. Parent unlinked student -------------------------------------
    const unlinked = await download(
        `/api/exams/${examId}/marksheet?studentId=${encodeURIComponent(
            student1.studentId
        )}`,
        parent2Cookie
    );
    check(
        "Parent cannot download an unlinked student's marksheet (403)",
        unlinked.status === 403,
        `status ${unlinked.status}: ${unlinked.data?.message}`
    );

    const parentNoId = await download(`/api/exams/${examId}/marksheet`, parent1Cookie);
    check(
        "Parent download without studentId is rejected (400)",
        parentNoId.status === 400,
        `status ${parentNoId.status}: ${parentNoId.data?.message}`
    );

    // ---- 7. Admin individual downloads ----------------------------------
    const adminOwn = await download(
        `/api/exams/${examId}/marksheet?studentId=${encodeURIComponent(
            student1.studentId
        )}`,
        adminCookie
    );
    const adminOwnFilename = filenameFromDisposition(
        adminOwn.headers["content-disposition"]
    );
    check(
        "Admin can download an individual student's marksheet (200, %PDF)",
        isPdf(adminOwn),
        `status ${adminOwn.status}`
    );

    const adminOther = await download(
        `/api/exams/${examId}/marksheet?studentId=${encodeURIComponent(
            student2.studentId
        )}`,
        adminCookie
    );
    const adminOtherFilename = filenameFromDisposition(
        adminOther.headers["content-disposition"]
    );
    check(
        "Admin can download a second student's marksheet (separate PDF)",
        isPdf(adminOther) && adminOtherFilename !== adminOwnFilename,
        `filename=${adminOtherFilename}`
    );

    const adminNoId = await download(`/api/exams/${examId}/marksheet`, adminCookie);
    check(
        "Admin download without studentId is rejected (400)",
        adminNoId.status === 400,
        `status ${adminNoId.status}: ${adminNoId.data?.message}`
    );

    // ---- 8. Unpublished results are never exposed -----------------------
    const student3Dl = await download(
        `/api/exams/${examId}/marksheet?studentId=${encodeURIComponent(
            student3.studentId
        )}`,
        student3Cookie
    );
    check(
        "Unpublished (FINALIZED) result cannot be downloaded (404)",
        student3Dl.status === 404,
        `status ${student3Dl.status}: ${student3Dl.data?.message}`
    );

    const adminStudent3 = await download(
        `/api/exams/${examId}/marksheet?studentId=${encodeURIComponent(
            student3.studentId
        )}`,
        adminCookie
    );
    check(
        "Admin cannot download an unpublished student marksheet (404)",
        adminStudent3.status === 404,
        `status ${adminStudent3.status}`
    );

    const missingExam = await download(
        `/api/exams/EXM-0000-NOPE/marksheet?studentId=${encodeURIComponent(
            student1.studentId
        )}`,
        adminCookie
    );
    check(
        "Unknown exam id is rejected (404)",
        missingExam.status === 404,
        `status ${missingExam.status}`
    );

    // ---- 9. PDF content matches the published result --------------------
    const text = extractPdfText(own.buffer);
    const flatText = text.replace(/\s+/g, " ");

    const missingSubjects = SUBJECT_NAMES.filter((name) => !flatText.includes(name));
    check(
        "PDF lists all six subjects (long names included)",
        missingSubjects.length === 0 && Boolean(expected),
        missingSubjects.length ? `missing: ${missingSubjects.join(", ")}` : "all present"
    );

    check(
        "PDF totals match the published result (416/600)",
        Boolean(expected) &&
            expected.totalObtainedMarks === 416 &&
            expected.totalFullMarks === 600 &&
            flatText.includes(String(expected.totalObtainedMarks)) &&
            flatText.includes(String(expected.totalFullMarks)),
        `expected ${expected?.totalObtainedMarks}/${expected?.totalFullMarks}`
    );

    check(
        "PDF overall percentage matches the published result",
        Boolean(expected) && flatText.includes(`${expected.overallPercentage}%`),
        `expected ${expected?.overallPercentage}%`
    );

    check(
        "PDF GPA matches the published result",
        Boolean(expected) &&
            flatText.includes(Number(expected.gpa).toFixed(2)),
        `expected ${Number(expected?.gpa).toFixed(2)}`
    );

    check(
        "PDF overall grade matches the published result",
        Boolean(expected) && flatText.includes(String(expected.overallGrade)),
        `expected ${expected?.overallGrade}`
    );

    check(
        "PDF PASS/FAIL matches the published result",
        Boolean(expected) && flatText.includes(String(expected.status)),
        `expected ${expected?.status}`
    );

    check(
        "PDF contains the document title, school name, exam and year",
        flatText.includes("ACADEMIC MARKSHEET") &&
            flatText.includes("School Diary") &&
            flatText.includes(examName) &&
            flatText.includes(yearName),
        ""
    );

    check(
        "PDF contains the student identity block",
        flatText.includes(student1.name) &&
            flatText.includes(student1.studentId) &&
            flatText.includes(student1.rollNumber),
        student1.name
    );

    check(
        "PDF carries the system-generated footer note",
        flatText.includes("This is a system-generated marksheet."),
        ""
    );

    // ---- 10. Reopened results are blocked until republished -------------
    const reopen = await transition(
        fixtures.secA,
        "REOPENED",
        "Marksheet test: reopen published result."
    );
    check(
        "Admin can reopen a published result (200)",
        reopen.status === 200 && reopen.data?.data?.status === "REOPENED",
        `status ${reopen.status}: ${reopen.data?.message}`
    );

    const afterReopen = await download(
        `/api/exams/${examId}/marksheet?studentId=${encodeURIComponent(
            student1.studentId
        )}`,
        student1Cookie
    );
    check(
        "Reopened result cannot be downloaded by the student (404)",
        afterReopen.status === 404,
        `status ${afterReopen.status}: ${afterReopen.data?.message}`
    );

    const adminAfterReopen = await download(
        `/api/exams/${examId}/marksheet?studentId=${encodeURIComponent(
            student2.studentId
        )}`,
        adminCookie
    );
    check(
        "Reopened result cannot be downloaded by the admin (404)",
        adminAfterReopen.status === 404,
        `status ${adminAfterReopen.status}`
    );

    const refinalize = await transition(
        fixtures.secA,
        "FINALIZED",
        "Marksheet test: refinalize."
    );
    const republish = await transition(
        fixtures.secA,
        "PUBLISHED",
        "Marksheet test: republish."
    );
    check(
        "Result can be finalized and republished (200)",
        refinalize.status === 200 && republish.status === 200,
        `finalize=${refinalize.status}, publish=${republish.status}`
    );

    const afterRepublish = await download(
        `/api/exams/${examId}/marksheet?studentId=${encodeURIComponent(
            student1.studentId
        )}`,
        student1Cookie
    );
    check(
        "Republished result is downloadable again (200, %PDF)",
        isPdf(afterRepublish),
        `status ${afterRepublish.status}`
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
            .countDocuments({ examId: fixtures.examId });
        const leftoverStudents = await db
            .collection("students")
            .countDocuments({ studentId: { $in: fixtures.studentIds } });
        const leftoverTeachers = await db
            .collection("teachers")
            .countDocuments({ userId: { $in: fixtures.teacherUserIds } });
        const leftoverLinks = await db
            .collection("parent_students")
            .countDocuments({ parentUserId: { $in: createdUserIds } });
        const leftoverSubjects = await db
            .collection("subjects")
            .countDocuments({ subjectId: { $in: fixtures.subjectIds } });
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
                leftoverSubjects === 0 &&
                leftoverUsers === 0,
            `exams=${leftoverExams}, students=${leftoverStudents}, teachers=${leftoverTeachers}, links=${leftoverLinks}, subjects=${leftoverSubjects}, users=${leftoverUsers}`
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
