// Integration tests for the Attendance module.
//
// Runs against the live API server (default http://localhost:5000) and the
// configured database. Creates temporary ADMIN/TEACHER/STUDENT/PARENT/
// ACTIVITY_COORDINATOR accounts plus throwaway academic/attendance fixtures,
// exercises every attendance endpoint, checks authorization, validation,
// indexes and cleanup behavior, and removes ALL test data on completion.
//
// Usage (from the api/ folder, with the server running):
//   node scripts/test-attendance.mjs

import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { ObjectId } from "mongodb";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const API = process.env.TEST_API_URL || "http://localhost:5000";
const ORIGIN = "http://localhost:3000";
const STAMP = Date.now();
const YEAR = new Date().getFullYear();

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

    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (cookie) headers.Cookie = cookie;

    const response = await fetch(`${API}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(15000),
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

const qs = (params) => {
    const search = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
        if (Array.isArray(value)) {
            for (const item of value) search.append(key, String(item));
        } else if (value !== undefined && value !== null) {
            search.append(key, String(value));
        }
    }

    const text = search.toString();
    return text ? `?${text}` : "";
};

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------
const { auth } = await import("../src/config/auth.js");
const { MongoClient } = await import("mongodb");

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const db = client.db(process.env.DB_NAME);

const usersColl = db.collection("user");
const attendanceColl = db.collection("attendance");
const countersColl = db.collection("counters");

const createdUserIds = [];
const testStudentIds = [];
const testTeacherUserIds = [];
const testClassIds = [];
const testSectionIds = [];
const directAttendanceIds = [];

const initialAttendanceCount = await attendanceColl.countDocuments({});
const counterKeys = ["class", "section", `attendance-${YEAR}`];
const counterSnapshot = await countersColl
    .find({ _id: { $in: counterKeys } })
    .toArray();

const S = {
    cookies: {},
    users: {},
    teacherIds: {},
    att: {},
    password: "TestPass123!",
};

const makeEmail = (tag) => `it-att-${tag}-${STAMP}@test.local`;

const createUser = async (name, email, userRole) => {
    const result = await auth.api.createUser({
        body: {
            name,
            email,
            password: S.password,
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

        await usersColl.deleteMany({ _id: idFilter });
        await db.collection("session").deleteMany({ userId: idFilter });
        await db.collection("account").deleteMany({ userId: idFilter });
        await db.collection("verification").deleteMany({
            identifier: { $regex: `^${id}` },
        });
    }
};

const cleanupAll = async () => {
    if (testStudentIds.length) {
        await attendanceColl.deleteMany({
            studentId: { $in: testStudentIds },
        });
    }

    if (testClassIds.length) {
        await attendanceColl.deleteMany({
            classId: { $in: testClassIds },
        });
    }

    if (directAttendanceIds.length) {
        await attendanceColl.deleteMany({
            attendanceId: { $in: directAttendanceIds },
        });
    }

    await db.collection("parent_students").deleteMany({
        $or: [
            { parentUserId: { $in: createdUserIds } },
            { studentId: { $in: testStudentIds } },
        ],
    });

    if (testStudentIds.length) {
        await db
            .collection("students")
            .deleteMany({ studentId: { $in: testStudentIds } });
    }

    if (testTeacherUserIds.length) {
        await db
            .collection("teachers")
            .deleteMany({ userId: { $in: testTeacherUserIds } });
    }

    if (testClassIds.length) {
        await db
            .collection("sections")
            .deleteMany({ classId: { $in: testClassIds } });
        await db
            .collection("classes")
            .deleteMany({ classId: { $in: testClassIds } });
    }

    await removeCreatedUsers();

    // Restore counters that fixture creation / collision testing touched.
    for (const key of counterKeys) {
        const original = counterSnapshot.find((doc) => doc._id === key);

        if (original) {
            await countersColl.replaceOne({ _id: key }, original, {
                upsert: true,
            });
        } else {
            await countersColl.deleteOne({ _id: key });
        }
    }
};

const findAttDoc = (attendanceId) =>
    attendanceColl.findOne({ attendanceId });

const sId = (n) => `STU-ATT-${STAMP}-${n}`;
const sName = (n) => {
    const names = ["One", "Two", "Three", "Four", "Five", "Six"];
    return `ATT Student ${names[n - 1]} ${STAMP}`;
};

const dates = {
    D1: "2031-03-03",
    D2: "2031-03-04",
    D3: "2031-03-05",
    D4: "2031-03-06",
    D6: "2031-03-08",
    D7: "2031-03-09",
    D9: "2031-03-11",
};

const testAttendanceDoc = ({
    attendanceId,
    studentId,
    date,
    status = "PRESENT",
    classId = `CLS-ATT-DIRECT-${STAMP}`,
    sectionId = `SEC-ATT-DIRECT-${STAMP}`,
    createdAt = new Date(),
    updatedAt = createdAt,
}) => ({
    attendanceId,
    studentId,
    studentName: `Direct Test Student ${studentId}`,
    classId,
    className: `Direct Test Class ${STAMP}`,
    sectionId,
    sectionName: "Z",
    date,
    status,
    markedBy: `TCH-DIRECT-${STAMP}`,
    markedByName: "Direct Test Teacher",
    createdAt,
    updatedAt,
});

// ---------------------------------------------------------------------------
// Phase setup: ping, indexes, users, academic fixtures
// ---------------------------------------------------------------------------
const phaseSetup = async () => {
    const ping = await request("/");
    check("API server is reachable", ping.status === 200, `status ${ping.status}`);

    // ---- Index verification ----------------------------------------------
    const indexes = await attendanceColl.indexes();
    const byName = (name) => indexes.find((index) => index.name === name);
    const sameKey = (index, key) =>
        Boolean(index) && JSON.stringify(index.key) === JSON.stringify(key);

    const idxStudentDate = byName("unique_student_attendance_per_date");
    check(
        "Index: unique compound (studentId, date) exists",
        sameKey(idxStudentDate, { studentId: 1, date: 1 }) &&
            idxStudentDate.unique === true,
        idxStudentDate ? JSON.stringify(idxStudentDate.key) : "missing"
    );

    const idxClassSectionDate = byName("attendance_by_class_section_date");
    check(
        "Index: compound (classId, sectionId, date) exists",
        sameKey(idxClassSectionDate, { classId: 1, sectionId: 1, date: 1 }),
        idxClassSectionDate ? JSON.stringify(idxClassSectionDate.key) : "missing"
    );

    const idxAttendanceId = byName("unique_attendance_id");
    check(
        "Index: unique (attendanceId) exists",
        sameKey(idxAttendanceId, { attendanceId: 1 }) &&
            idxAttendanceId.unique === true,
        idxAttendanceId ? JSON.stringify(idxAttendanceId.key) : "missing"
    );

    const idxDate = byName("attendance_by_date");
    check(
        "Index: (date) exists",
        sameKey(idxDate, { date: 1 }),
        idxDate ? JSON.stringify(idxDate.key) : "missing"
    );

    // ---- Temporary accounts ----------------------------------------------
    S.users.admin = await createUser("ATT Test Admin", makeEmail("admin"), "ADMIN");
    S.users.teacher1 = await createUser("ATT Teacher One", makeEmail("teacher1"), "TEACHER");
    S.users.teacher2 = await createUser("ATT Teacher Two", makeEmail("teacher2"), "TEACHER");
    S.users.teacherInactive = await createUser(
        "ATT Teacher Inactive",
        makeEmail("teacher-inactive"),
        "TEACHER"
    );
    S.users.student1 = await createUser("ATT Student One", makeEmail("student1"), "STUDENT");
    S.users.student2 = await createUser("ATT Student Two", makeEmail("student2"), "STUDENT");
    S.users.student5 = await createUser("ATT Student Five", makeEmail("student5"), "STUDENT");
    S.users.studentOrphan = await createUser(
        "ATT Orphan Student",
        makeEmail("student-orphan"),
        "STUDENT"
    );
    S.users.parent1 = await createUser("ATT Parent One", makeEmail("parent1"), "PARENT");
    S.users.parent2 = await createUser("ATT Parent Two", makeEmail("parent2"), "PARENT");
    S.users.coordinator = await createUser(
        "ATT Coordinator",
        makeEmail("coordinator"),
        "ACTIVITY_COORDINATOR"
    );

    const cookieTags = [
        ["admin", "admin"],
        ["teacher1", "teacher1"],
        ["teacher2", "teacher2"],
        ["teacherInactive", "teacher-inactive"],
        ["student1", "student1"],
        ["student2", "student2"],
        ["student5", "student5"],
        ["studentOrphan", "student-orphan"],
        ["parent1", "parent1"],
        ["parent2", "parent2"],
        ["coordinator", "coordinator"],
    ];

    for (const [key, tag] of cookieTags) {
        S.cookies[key] = await signIn(makeEmail(tag), S.password);
    }

    // ---- Academic fixtures (existing APIs) -------------------------------
    S.className1 = `ATT Test Class One ${STAMP}`;
    S.className2 = `ATT Test Class Two ${STAMP}`;

    const class1Res = await request("/api/academics/classes", {
        method: "POST",
        cookie: S.cookies.admin,
        body: { name: S.className1, gradeLevel: 6 },
    });
    const class1Id = class1Res.data?.data?.classId || null;
    if (class1Id) testClassIds.push(class1Id);

    const class2Res = await request("/api/academics/classes", {
        method: "POST",
        cookie: S.cookies.admin,
        body: { name: S.className2, gradeLevel: 7 },
    });
    const class2Id = class2Res.data?.data?.classId || null;
    if (class2Id) testClassIds.push(class2Id);

    check(
        "Fixture: two classes created via existing API",
        class1Res.status === 201 && class2Res.status === 201 && class1Id && class2Id,
        `statuses ${class1Res.status}/${class2Res.status}`
    );

    S.class1 = class1Id;
    S.class2 = class2Id;

    const createSection = async (classId, name) => {
        const res = await request("/api/academics/sections", {
            method: "POST",
            cookie: S.cookies.admin,
            body: { classId, name },
        });
        const id = res.data?.data?.sectionId || null;
        if (id) testSectionIds.push(id);
        return { res, id };
    };

    const secA = await createSection(class1Id, "A");
    const secB = await createSection(class1Id, "B");
    const secC = await createSection(class2Id, "C");
    const secEmpty = await createSection(class2Id, "D");

    check(
        "Fixture: four sections created via existing API",
        [secA, secB, secC, secEmpty].every((item) => item.res.status === 201 && item.id),
        `ids ${[secA.id, secB.id, secC.id, secEmpty.id].join(", ")}`
    );

    S.secA = secA.id;
    S.secB = secB.id;
    S.secC = secC.id;
    S.secEmpty = secEmpty.id;

    // ---- Teacher documents -----------------------------------------------
    const assignment = (classId, sectionId) => ({
        classId,
        sectionId,
        subjectIds: [],
    });

    S.teacherIds.teacher1 = `TCH-ATT-${STAMP}-1`;
    S.teacherIds.teacher2 = `TCH-ATT-${STAMP}-2`;
    S.teacherIds.inactive = `TCH-ATT-${STAMP}-3`;

    const teacherDocs = [
        {
            teacherId: S.teacherIds.teacher1,
            name: "ATT Teacher One",
            userId: S.users.teacher1,
            assignedAssignments: [
                assignment(class1Id, S.secA),
                assignment(class1Id, S.secB),
                assignment(class2Id, S.secC),
                assignment(class2Id, S.secEmpty),
            ],
            assignedClasses: [],
            assignedSections: [],
            assignedSubjects: [],
            accountStatus: "ACTIVE",
        },
        {
            teacherId: S.teacherIds.teacher2,
            name: "ATT Teacher Two",
            userId: S.users.teacher2,
            assignedAssignments: [assignment(class1Id, S.secA)],
            assignedClasses: [],
            assignedSections: [],
            assignedSubjects: [],
            accountStatus: "ACTIVE",
        },
        {
            teacherId: S.teacherIds.inactive,
            name: "ATT Teacher Inactive",
            userId: S.users.teacherInactive,
            assignedAssignments: [assignment(class1Id, S.secA)],
            assignedClasses: [],
            assignedSections: [],
            assignedSubjects: [],
            accountStatus: "INACTIVE",
        },
    ];

    await db.collection("teachers").insertMany(
        teacherDocs.map((doc) => ({
            ...doc,
            createdAt: new Date(),
            updatedAt: new Date(),
        }))
    );
    testTeacherUserIds.push(
        S.users.teacher1,
        S.users.teacher2,
        S.users.teacherInactive
    );

    // ---- Student documents -----------------------------------------------
    const studentDocs = [
        {
            studentId: sId(1),
            name: sName(1),
            userId: S.users.student1,
            classId: class1Id,
            sectionId: S.secA,
            className: S.className1,
            sectionName: "A",
            rollNumber: "1",
            accountStatus: "ACTIVE",
        },
        {
            studentId: sId(2),
            name: sName(2),
            userId: S.users.student2,
            classId: class1Id,
            sectionId: S.secA,
            className: S.className1,
            sectionName: "A",
            rollNumber: "2",
            accountStatus: "ACTIVE",
        },
        {
            studentId: sId(3),
            name: sName(3),
            classId: class1Id,
            sectionId: S.secB,
            className: S.className1,
            sectionName: "B",
            rollNumber: "3",
            accountStatus: "ACTIVE",
        },
        {
            studentId: sId(4),
            name: sName(4),
            classId: class1Id,
            sectionId: S.secA,
            className: S.className1,
            sectionName: "A",
            rollNumber: "4",
            accountStatus: "INACTIVE",
        },
        {
            studentId: sId(5),
            name: sName(5),
            userId: S.users.student5,
            classId: class1Id,
            sectionId: S.secB,
            className: S.className1,
            sectionName: "B",
            rollNumber: "5",
            accountStatus: "ACTIVE",
        },
        {
            studentId: sId(6),
            name: sName(6),
            classId: class2Id,
            sectionId: S.secC,
            className: S.className2,
            sectionName: "C",
            rollNumber: "6",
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
    testStudentIds.push(...studentDocs.map((doc) => doc.studentId));

    check(
        "Fixture: teachers and students inserted",
        (await db.collection("teachers").countDocuments({
            userId: { $in: testTeacherUserIds },
        })) === 3 &&
            (await db.collection("students").countDocuments({
                studentId: { $in: testStudentIds },
            })) === 6,
        "3 teachers, 6 students"
    );

    // ---- Parent links via existing API -----------------------------------
    const links = [
        [S.users.parent1, sId(1)],
        [S.users.parent1, sId(5)],
        [S.users.parent2, sId(2)],
        [S.users.parent2, sId(6)],
    ];
    let linksOk = true;

    for (const [parentUserId, studentId] of links) {
        const res = await request("/api/parents/admin/links", {
            method: "POST",
            cookie: S.cookies.admin,
            body: { parentUserId, studentId },
        });
        if (res.status !== 201) linksOk = false;
    }

    const linkCount = await db.collection("parent_students").countDocuments({
        parentUserId: { $in: [S.users.parent1, S.users.parent2] },
        studentId: { $in: testStudentIds },
    });
    check(
        "Fixture: parent-child links created via existing API",
        linksOk && linkCount === 4,
        `linked=${linkCount}`
    );
};

// ---------------------------------------------------------------------------
// Role authorization matrix
// ---------------------------------------------------------------------------
const phaseRoleMatrix = async () => {
    const endpoints = [
        {
            key: "GET /admin",
            method: "GET",
            path: "/api/attendance/admin",
            allowed: ["ADMIN"],
        },
        {
            key: "GET /admin/summary",
            method: "GET",
            path: "/api/attendance/admin/summary",
            allowed: ["ADMIN"],
        },
        {
            key: "GET /admin/student/:studentId",
            method: "GET",
            path: `/api/attendance/admin/student/${sId(1)}`,
            allowed: ["ADMIN"],
        },
        {
            key: "PATCH /admin/:attendanceId",
            method: "PATCH",
            path: "/api/attendance/admin/ATT-FAKE-999",
            body: { status: "ABSENT" },
            allowed: ["ADMIN"],
        },
        {
            key: "GET /teacher/assignments",
            method: "GET",
            path: "/api/attendance/teacher/assignments",
            allowed: ["TEACHER"],
        },
        {
            key: "GET /teacher/students",
            method: "GET",
            path: `/api/attendance/teacher/students${qs({
                classId: S.class1,
                sectionId: S.secA,
            })}`,
            allowed: ["TEACHER"],
        },
        {
            key: "GET /teacher",
            method: "GET",
            path: `/api/attendance/teacher${qs({
                classId: S.class1,
                sectionId: S.secA,
                date: dates.D1,
            })}`,
            allowed: ["TEACHER"],
        },
        {
            key: "POST /",
            method: "POST",
            path: "/api/attendance/",
            body: {
                classId: S.class1,
                sectionId: S.secA,
                date: dates.D2,
                records: [
                    { studentId: sId(1), status: "PRESENT" },
                    { studentId: sId(2), status: "ABSENT" },
                ],
            },
            allowed: ["TEACHER"],
        },
        {
            key: "PATCH /:attendanceId",
            method: "PATCH",
            path: "/api/attendance/ATT-FAKE-999",
            body: { status: "ABSENT" },
            allowed: ["TEACHER"],
        },
        {
            key: "GET /student/my",
            method: "GET",
            path: "/api/attendance/student/my",
            allowed: ["STUDENT"],
        },
        {
            key: "GET /parent/my",
            method: "GET",
            path: `/api/attendance/parent/my${qs({ studentId: sId(1) })}`,
            allowed: ["PARENT"],
        },
    ];

    // Unauthenticated requests must be rejected with 401.
    for (const endpoint of endpoints) {
        const res = await request(endpoint.path, {
            method: endpoint.method,
            body: endpoint.body,
        });
        check(
            `Unauthenticated: ${endpoint.key} rejected (401)`,
            res.status === 401 && res.data?.success === false,
            `status ${res.status}`
        );
    }

    // Every role outside the allowed list must receive 403.
    const sessions = [
        ["ADMIN", S.cookies.admin],
        ["TEACHER", S.cookies.teacher1],
        ["STUDENT", S.cookies.student1],
        ["PARENT", S.cookies.parent1],
        ["ACTIVITY_COORDINATOR", S.cookies.coordinator],
    ];

    for (const endpoint of endpoints) {
        for (const [role, cookie] of sessions) {
            if (endpoint.allowed.includes(role)) continue;

            const res = await request(endpoint.path, {
                method: endpoint.method,
                body: endpoint.body,
                cookie,
            });
            check(
                `${role} denied: ${endpoint.key} (403)`,
                res.status === 403 && res.data?.success === false,
                `status ${res.status}`
            );
        }
    }
};

// ---------------------------------------------------------------------------
// Teacher flow: assignments, students, validation, submissions, updates
// ---------------------------------------------------------------------------
const phaseTeacherFlow = async () => {
    const t1Cookie = S.cookies.teacher1;
    const t2Cookie = S.cookies.teacher2;
    const adminCookie = S.cookies.admin;

    const getAssignments = (cookie) =>
        request("/api/attendance/teacher/assignments", { cookie });
    const getStudents = (cookie, classId, sectionId) =>
        request(
            `/api/attendance/teacher/students${qs({ classId, sectionId })}`,
            { cookie }
        );
    const getDaily = (cookie, params) =>
        request(`/api/attendance/teacher${qs(params)}`, { cookie });
    const submit = (cookie, body) =>
        request("/api/attendance/", { method: "POST", cookie, body });
    const teacherPatch = (cookie, attendanceId, body) =>
        request(`/api/attendance/${encodeURIComponent(attendanceId)}`, {
            method: "PATCH",
            cookie,
            body,
        });

    // ---- Assignments -----------------------------------------------------
    const a1 = await getAssignments(t1Cookie);
    const a1List = a1.data?.data?.assignments || [];
    const hasPair = (list, classId, sectionId, className, sectionName) =>
        list.some(
            (item) =>
                item.classId === classId &&
                item.sectionId === sectionId &&
                item.className === className &&
                item.sectionName === sectionName
        );

    check(
        "TEACHER: assigned class/section list returns readable names",
        a1.status === 200 &&
            a1.data?.data?.teacherId === S.teacherIds.teacher1 &&
            a1List.length === 4 &&
            hasPair(a1List, S.class1, S.secA, S.className1, "A") &&
            hasPair(a1List, S.class1, S.secB, S.className1, "B") &&
            hasPair(a1List, S.class2, S.secC, S.className2, "C") &&
            hasPair(a1List, S.class2, S.secEmpty, S.className2, "D"),
        `status ${a1.status}, count=${a1List.length}`
    );

    const a2 = await getAssignments(t2Cookie);
    const a2List = a2.data?.data?.assignments || [];
    check(
        "TEACHER: second teacher sees only their own assignments",
        a2.status === 200 &&
            a2List.length === 1 &&
            a2List[0]?.classId === S.class1 &&
            a2List[0]?.sectionId === S.secA &&
            !a2List.some((item) => item.sectionId === S.secB),
        `status ${a2.status}, count=${a2List.length}`
    );

    // ---- Students --------------------------------------------------------
    const st1 = await getStudents(t1Cookie, S.class1, S.secA);
    const st1Ids = (st1.data?.data?.students || []).map((s) => s.studentId);
    check(
        "TEACHER: students list returns only active students of class/section",
        st1.status === 200 &&
            st1Ids.length === 2 &&
            st1Ids.includes(sId(1)) &&
            st1Ids.includes(sId(2)) &&
            !st1Ids.includes(sId(4)) &&
            st1.data?.data?.students?.every((s) => s.accountStatus === "ACTIVE"),
        `ids=${st1Ids.join(", ")}`
    );

    const st2 = await getStudents(t1Cookie, S.class1, S.secB);
    const st2Ids = (st2.data?.data?.students || []).map((s) => s.studentId);
    check(
        "TEACHER: students list for section B returns its active students",
        st2.status === 200 &&
            st2Ids.length === 2 &&
            st2Ids.includes(sId(3)) &&
            st2Ids.includes(sId(5)),
        `ids=${st2Ids.join(", ")}`
    );

    const stEmpty = await getStudents(t1Cookie, S.class2, S.secEmpty);
    check(
        "TEACHER: students list for empty section returns empty array",
        stEmpty.status === 200 &&
            Array.isArray(stEmpty.data?.data?.students) &&
            stEmpty.data.data.students.length === 0,
        `status ${stEmpty.status}`
    );

    const stUnassigned1 = await getStudents(t2Cookie, S.class1, S.secB);
    const stUnassigned2 = await getStudents(t2Cookie, S.class2, S.secC);
    check(
        "TEACHER: unassigned class/section students access denied (403)",
        stUnassigned1.status === 403 && stUnassigned2.status === 403,
        `statuses ${stUnassigned1.status}/${stUnassigned2.status}`
    );

    const stMissing = await getStudents(t1Cookie, S.class1, undefined);
    const stMissingBoth = await request("/api/attendance/teacher/students", {
        cookie: t1Cookie,
    });
    check(
        "TEACHER: missing classId/sectionId on students rejected (400)",
        stMissing.status === 400 && stMissingBoth.status === 400,
        `statuses ${stMissing.status}/${stMissingBoth.status}`
    );

    // ---- Daily attendance before submission + date validation ------------
    const dailyBefore = await getDaily(t1Cookie, {
        classId: S.class1,
        sectionId: S.secA,
        date: dates.D2,
    });
    const beforeSummary = dailyBefore.data?.data?.summary;
    check(
        "TEACHER: daily attendance before submission returns empty + zero summary",
        dailyBefore.status === 200 &&
            dailyBefore.data?.data?.submitted === false &&
            Array.isArray(dailyBefore.data?.data?.records) &&
            dailyBefore.data.data.records.length === 0 &&
            beforeSummary?.totalRecordedDays === 0 &&
            beforeSummary?.presentDays === 0 &&
            beforeSummary?.absentDays === 0 &&
            beforeSummary?.attendancePercentage === 0,
        `status ${dailyBefore.status}, summary=${JSON.stringify(beforeSummary)}`
    );

    const dateChecks = [
        ["impossible calendar date", { date: "2031-02-30" }],
        ["wrong date format", { date: "03-03-2031" }],
        ["missing date", { date: undefined }],
        ["repeated date param", { dateArray: [dates.D1, dates.D2] }],
    ];
    for (const [label, variant] of dateChecks) {
        const params = {
            classId: S.class1,
            sectionId: S.secA,
            date: variant.date,
        };
        if (variant.dateArray) params.date = variant.dateArray;
        const res = await getDaily(t1Cookie, params);
        check(
            `TEACHER: daily attendance rejects ${label} (400)`,
            res.status === 400 && res.data?.success === false,
            `status ${res.status}: ${res.data?.message}`
        );
    }

    const dailyUnassigned = await getDaily(t2Cookie, {
        classId: S.class1,
        sectionId: S.secB,
        date: dates.D1,
    });
    check(
        "TEACHER: unassigned class/section daily attendance denied (403)",
        dailyUnassigned.status === 403,
        `status ${dailyUnassigned.status}`
    );

    // ---- Submission validation (date D2 must stay untouched) -------------
    const basePayload = () => ({
        classId: S.class1,
        sectionId: S.secA,
        date: dates.D2,
        records: [
            { studentId: sId(1), status: "PRESENT" },
            { studentId: sId(2), status: "ABSENT" },
        ],
    });

    const invalidCases = [
        ["empty records array", (p) => { p.records = []; }],
        ["missing records field", (p) => { delete p.records; }],
        ["missing classId", (p) => { delete p.classId; }],
        ["missing sectionId", (p) => { delete p.sectionId; }],
        ["missing date", (p) => { delete p.date; }],
        ["non-string date", (p) => { p.date = 20310304; }],
        ["invalid date format", (p) => { p.date = "2031-3-4"; }],
        ["impossible calendar date", (p) => { p.date = "2031-02-30"; }],
        ["invalid status LATE", (p) => { p.records[0].status = "LATE"; }],
        ["lowercase status presence", (p) => { p.records[0].status = "present"; }],
        ["missing studentId in record", (p) => { delete p.records[1].studentId; }],
        ["non-object record", (p) => { p.records[1] = "not-an-object"; }],
        [
            "duplicate studentId in one submission",
            (p) => {
                p.records = [
                    { studentId: sId(1), status: "PRESENT" },
                    { studentId: sId(1), status: "ABSENT" },
                    { studentId: sId(2), status: "ABSENT" },
                ];
            },
        ],
        [
            "missing active student from submission",
            (p) => {
                p.records = [{ studentId: sId(1), status: "PRESENT" }];
            },
        ],
        [
            "extra active student from another section",
            (p) => {
                p.records = [
                    { studentId: sId(1), status: "PRESENT" },
                    { studentId: sId(2), status: "ABSENT" },
                    { studentId: sId(3), status: "PRESENT" },
                ];
            },
        ],
        [
            "inactive student included",
            (p) => {
                p.records = [
                    { studentId: sId(1), status: "PRESENT" },
                    { studentId: sId(2), status: "ABSENT" },
                    { studentId: sId(4), status: "PRESENT" },
                ];
            },
        ],
        [
            "unknown student instead of active student",
            (p) => {
                p.records = [
                    { studentId: sId(1), status: "PRESENT" },
                    { studentId: "STU-NOPE-999", status: "ABSENT" },
                ];
            },
        ],
    ];

    let invalidOk = true;
    const invalidFailures = [];
    for (const [label, mutate] of invalidCases) {
        const payload = basePayload();
        mutate(payload);
        const res = await submit(t1Cookie, payload);
        if (!(res.status === 400 && res.data?.success === false)) {
            invalidOk = false;
            invalidFailures.push(`${label}:${res.status}`);
        }
    }
    check(
        "TEACHER: submission validation rejects all invalid payloads (400)",
        invalidOk,
        invalidFailures.length ? invalidFailures.join(", ") : `${invalidCases.length} cases`
    );

    const arrayBody = await submit(t1Cookie, []);
    check(
        "TEACHER: non-object submission body rejected (400)",
        arrayBody.status === 400,
        `status ${arrayBody.status}`
    );

    const t2SubmitUnassigned = await submit(t2Cookie, {
        classId: S.class1,
        sectionId: S.secB,
        date: dates.D2,
        records: [
            { studentId: sId(3), status: "PRESENT" },
            { studentId: sId(5), status: "PRESENT" },
        ],
    });
    const t1SubmitUnknown = await submit(t1Cookie, {
        classId: "CLS-NOPE-999",
        sectionId: "SEC-NOPE-999",
        date: dates.D2,
        records: [{ studentId: sId(1), status: "PRESENT" }],
    });
    const emptySectionSubmit = await submit(t1Cookie, {
        classId: S.class2,
        sectionId: S.secEmpty,
        date: dates.D2,
        records: [{ studentId: sId(1), status: "PRESENT" }],
    });
    check(
        "TEACHER: unassigned class/section submission denied (403)",
        t2SubmitUnassigned.status === 403 && t1SubmitUnknown.status === 403,
        `statuses ${t2SubmitUnassigned.status}/${t1SubmitUnknown.status}`
    );
    check(
        "TEACHER: submission with no active students rejected (400)",
        emptySectionSubmit.status === 400 &&
            /No active students/i.test(emptySectionSubmit.data?.message || ""),
        `status ${emptySectionSubmit.status}: ${emptySectionSubmit.data?.message}`
    );

    const d2Count = await attendanceColl.countDocuments({
        classId: S.class1,
        sectionId: S.secA,
        date: dates.D2,
    });
    const d2StudentCount = await attendanceColl.countDocuments({
        studentId: { $in: [sId(1), sId(2)] },
        date: dates.D2,
    });
    check(
        "TEACHER: rejected submissions did not create any records",
        d2Count === 0 && d2StudentCount === 0,
        `classRecords=${d2Count}, studentRecords=${d2StudentCount}`
    );

    // ---- Valid submission: D1, section A, teacher 1 ----------------------
    const d1Res = await submit(t1Cookie, {
        classId: S.class1,
        sectionId: S.secA,
        date: dates.D1,
        records: [
            { studentId: sId(1), status: "PRESENT" },
            { studentId: sId(2), status: "ABSENT" },
        ],
    });
    const d1Data = d1Res.data?.data;
    const d1Records = d1Data?.records || [];
    check(
        "TEACHER: valid attendance submission succeeds (201)",
        d1Res.status === 201 &&
            d1Res.data?.success === true &&
            d1Data?.classId === S.class1 &&
            d1Data?.sectionId === S.secA &&
            d1Data?.date === dates.D1 &&
            d1Data?.totalRecordedDays === 2 &&
            d1Records.length === 2,
        `status ${d1Res.status}: ${d1Res.data?.message}`
    );
    check(
        "TEACHER: submission response summary is 1 present / 1 absent / 50%",
        d1Data?.summary?.totalRecordedDays === 2 &&
            d1Data?.summary?.presentDays === 1 &&
            d1Data?.summary?.absentDays === 1 &&
            d1Data?.summary?.attendancePercentage === 50,
        JSON.stringify(d1Data?.summary)
    );

    const postedById = Object.fromEntries(
        d1Records.map((record) => [record.studentId, record])
    );
    check(
        "TEACHER: submitted statuses stored as PRESENT and ABSENT",
        postedById[sId(1)]?.status === "PRESENT" &&
            postedById[sId(2)]?.status === "ABSENT",
        `s1=${postedById[sId(1)]?.status}, s2=${postedById[sId(2)]?.status}`
    );

    const d1Db = await attendanceColl
        .find({ classId: S.class1, sectionId: S.secA, date: dates.D1 })
        .toArray();
    const d1DbById = Object.fromEntries(
        d1Db.map((doc) => [doc.studentId, doc])
    );
    const s1D1 = d1DbById[sId(1)];
    const s2D1 = d1DbById[sId(2)];
    S.att.s1D1 = s1D1?.attendanceId;
    S.att.s2D1 = s2D1?.attendanceId;

    check(
        "TEACHER: submitted documents store full class, section and marker fields",
        d1Db.length === 2 &&
            [s1D1, s2D1].every(
                (doc) =>
                    doc &&
                    /^ATT-\d{4}-\d{3,}$/.test(doc.attendanceId || "") &&
                    doc.classId === S.class1 &&
                    doc.className === S.className1 &&
                    doc.sectionId === S.secA &&
                    doc.sectionName === "A" &&
                    doc.date === dates.D1 &&
                    doc.markedBy === S.teacherIds.teacher1 &&
                    doc.markedByName === "ATT Teacher One" &&
                    doc.createdAt instanceof Date &&
                    doc.updatedAt instanceof Date &&
                    doc.studentName &&
                    doc.studentId
            ),
        JSON.stringify(
            d1Db.map((doc) => ({
                attendanceId: doc.attendanceId,
                studentId: doc.studentId,
                markedBy: doc.markedBy,
            }))
        )
    );
    check(
        "TEACHER: submission stores canonical date string and unique attendance IDs",
        s1D1?.date === dates.D1 &&
            s2D1?.date === dates.D1 &&
            s1D1?.attendanceId !== s2D1?.attendanceId &&
            s1D1?.studentName === sName(1) &&
            s2D1?.studentName === sName(2),
        `ids=${s1D1?.attendanceId}, ${s2D1?.attendanceId}`
    );
    check(
        "TEACHER: new attendance documents have no correction fields",
        [s1D1, s2D1].every(
            (doc) =>
                doc &&
                !("correctedBy" in doc) &&
                !("correctedAt" in doc) &&
                !("previousStatus" in doc) &&
                !("updatedBy" in doc)
        ),
        ""
    );

    // ---- Duplicate submission --------------------------------------------
    const dupD1 = await submit(t1Cookie, {
        classId: S.class1,
        sectionId: S.secA,
        date: dates.D1,
        records: [
            { studentId: sId(1), status: "ABSENT" },
            { studentId: sId(2), status: "PRESENT" },
        ],
    });
    const d1CountAfterDup = await attendanceColl.countDocuments({
        classId: S.class1,
        sectionId: S.secA,
        date: dates.D1,
    });
    check(
        "TEACHER: duplicate class/section/date submission rejected (409)",
        dupD1.status === 409 &&
            dupD1.data?.success === false &&
            d1CountAfterDup === 2,
        `status ${dupD1.status}, records=${d1CountAfterDup}`
    );

    // ---- Daily attendance after submission -------------------------------
    const dailyAfter = await getDaily(t1Cookie, {
        classId: S.class1,
        sectionId: S.secA,
        date: dates.D1,
    });
    const dailyRecords = dailyAfter.data?.data?.records || [];
    check(
        "TEACHER: daily attendance after submission returns records and summary",
        dailyAfter.status === 200 &&
            dailyAfter.data?.data?.submitted === true &&
            dailyRecords.length === 2 &&
            dailyAfter.data?.data?.summary?.presentDays === 1 &&
            dailyAfter.data?.data?.summary?.absentDays === 1 &&
            dailyAfter.data?.data?.summary?.attendancePercentage === 50 &&
            dailyRecords.some(
                (r) => r.studentId === sId(1) && r.status === "PRESENT"
            ) &&
            dailyRecords.some(
                (r) => r.studentId === sId(2) && r.status === "ABSENT"
            ),
        `status ${dailyAfter.status}, records=${dailyRecords.length}`
    );

    // ---- Teacher 2 submits D3; ownership / update tests ------------------
    const d3Res = await submit(t2Cookie, {
        classId: S.class1,
        sectionId: S.secA,
        date: dates.D3,
        records: [
            { studentId: sId(1), status: "ABSENT" },
            { studentId: sId(2), status: "PRESENT" },
        ],
    });
    const d3Docs = await attendanceColl
        .find({ classId: S.class1, sectionId: S.secA, date: dates.D3 })
        .toArray();
    const s1D3 = d3Docs.find((doc) => doc.studentId === sId(1));
    const s2D3 = d3Docs.find((doc) => doc.studentId === sId(2));
    S.att.s1D3 = s1D3?.attendanceId;
    S.att.s2D3 = s2D3?.attendanceId;
    check(
        "TEACHER: second teacher can submit for shared assigned class/section",
        d3Res.status === 201 &&
            d3Docs.length === 2 &&
            d3Docs.every((doc) => doc.markedBy === S.teacherIds.teacher2),
        `status ${d3Res.status}, docs=${d3Docs.length}`
    );

    const t1OnT2Record = await teacherPatch(t1Cookie, S.att.s2D3, {
        status: "ABSENT",
    });
    const t1DeniedStatus = await findAttDoc(S.att.s2D3);
    check(
        "TEACHER: cannot update another teacher's attendance record (403)",
        t1OnT2Record.status === 403 &&
            t1DeniedStatus?.status === "PRESENT",
        `status ${t1OnT2Record.status}, recordStatus=${t1DeniedStatus?.status}`
    );

    const t2Before = await findAttDoc(S.att.s2D3);
    const t2Update = await teacherPatch(t2Cookie, S.att.s2D3, {
        status: "ABSENT",
    });
    const t2After = await findAttDoc(S.att.s2D3);
    check(
        "TEACHER: can update own attendance record (200)",
        t2Update.status === 200 &&
            t2Update.data?.data?.status === "ABSENT" &&
            t2After?.status === "ABSENT",
        `status ${t2Update.status}`
    );
    check(
        "TEACHER: update records updatedBy/updatedByName and preserves original fields",
        t2Update.data?.data?.updatedBy === S.teacherIds.teacher2 &&
            t2Update.data?.data?.updatedByName === "ATT Teacher Two" &&
            t2Update.data?.data?.markedBy === S.teacherIds.teacher2 &&
            t2Update.data?.data?.markedByName === "ATT Teacher Two" &&
            t2Update.data?.data?.attendanceId === S.att.s2D3 &&
            t2After?.attendanceId === t2Before?.attendanceId &&
            t2After?.createdAt?.getTime() === t2Before?.createdAt?.getTime() &&
            t2After?.markedBy === t2Before?.markedBy &&
            t2After?.updatedAt instanceof Date &&
            !("correctedBy" in (t2After || {})) &&
            !("previousStatus" in (t2After || {})),
        `createdAtPreserved=${t2After?.createdAt?.getTime() === t2Before?.createdAt?.getTime()}`
    );

    const t2Same = await teacherPatch(t2Cookie, S.att.s2D3, {
        status: "ABSENT",
    });
    check(
        "TEACHER: updating to the same status rejected (400)",
        t2Same.status === 400,
        `status ${t2Same.status}: ${t2Same.data?.message}`
    );

    const t2BadStatus = await teacherPatch(t2Cookie, S.att.s2D3, {
        status: "LATE",
    });
    const t2NotFound = await teacherPatch(t2Cookie, "ATT-0000-999", {
        status: "ABSENT",
    });
    check(
        "TEACHER: update with invalid status rejected (400)",
        t2BadStatus.status === 400,
        `status ${t2BadStatus.status}: ${t2BadStatus.data?.message}`
    );
    check(
        "TEACHER: update of nonexistent attendanceId rejected (404)",
        t2NotFound.status === 404,
        `status ${t2NotFound.status}: ${t2NotFound.data?.message}`
    );

    const t2Revert = await teacherPatch(t2Cookie, S.att.s2D3, {
        status: "PRESENT",
    });
    const t2Reverted = await findAttDoc(S.att.s2D3);
    check(
        "TEACHER: reverting own update works and preserves timestamps/ID",
        t2Revert.status === 200 &&
            t2Reverted?.status === "PRESENT" &&
            t2Reverted?.updatedBy === S.teacherIds.teacher2 &&
            t2Reverted?.createdAt?.getTime() === t2Before?.createdAt?.getTime() &&
            t2Reverted?.attendanceId === t2Before?.attendanceId,
        `status ${t2Revert.status}, recordStatus=${t2Reverted?.status}`
    );

    // ---- Admin correction on s1 D1 ---------------------------------------
    const s1D1Before = await findAttDoc(S.att.s1D1);
    const adminPatch = (attendanceId, body) =>
        request(`/api/attendance/admin/${encodeURIComponent(attendanceId)}`, {
            method: "PATCH",
            cookie: adminCookie,
            body,
        });

    const adminSame = await adminPatch(S.att.s1D1, { status: "PRESENT" });
    const adminBadStatus = await adminPatch(S.att.s1D1, { status: "HOLIDAY" });
    const adminNotFound = await adminPatch("ATT-0000-999", { status: "ABSENT" });
    const adminBlankId = await adminPatch(" ", { status: "ABSENT" });
    check(
        "ADMIN: correction rejects same status, invalid status and bad IDs",
        adminSame.status === 400 &&
            adminBadStatus.status === 400 &&
            adminNotFound.status === 404 &&
            adminBlankId.status === 400,
        `statuses ${adminSame.status}/${adminBadStatus.status}/${adminNotFound.status}/${adminBlankId.status}`
    );

    const adminCorrect = await adminPatch(S.att.s1D1, { status: "ABSENT" });
    const s1D1After = await findAttDoc(S.att.s1D1);
    const corrected = adminCorrect.data?.data;
    check(
        "ADMIN: corrects PRESENT to ABSENT with audit fields (200)",
        adminCorrect.status === 200 &&
            corrected?.status === "ABSENT" &&
            s1D1After?.status === "ABSENT" &&
            corrected?.correctedBy === S.users.admin &&
            corrected?.correctedByName === "ATT Test Admin" &&
            corrected?.previousStatus === "PRESENT" &&
            s1D1After?.correctedBy === S.users.admin &&
            s1D1After?.correctedByName === "ATT Test Admin" &&
            s1D1After?.previousStatus === "PRESENT" &&
            s1D1After?.correctedAt instanceof Date,
        `status ${adminCorrect.status}, correctedBy=${corrected?.correctedBy}`
    );
    check(
        "ADMIN: correction preserves original marker, createdAt and attendanceId",
        corrected?.markedBy === s1D1Before?.markedBy &&
            corrected?.markedBy === S.teacherIds.teacher1 &&
            corrected?.markedByName === "ATT Teacher One" &&
            corrected?.attendanceId === s1D1Before?.attendanceId &&
            new Date(corrected?.createdAt).getTime() ===
                s1D1Before?.createdAt?.getTime() &&
            s1D1After?.markedBy === s1D1Before?.markedBy &&
            s1D1After?.markedByName === s1D1Before?.markedByName &&
            s1D1After?.createdAt?.getTime() === s1D1Before?.createdAt?.getTime() &&
            s1D1After?.attendanceId === s1D1Before?.attendanceId,
        `markedBy=${corrected?.markedBy}, attendanceId=${corrected?.attendanceId}`
    );

    const adminCorrectBack = await adminPatch(S.att.s1D1, { status: "PRESENT" });
    const s1D1Restored = await findAttDoc(S.att.s1D1);
    check(
        "ADMIN: corrects ABSENT back to PRESENT and updates previousStatus",
        adminCorrectBack.status === 200 &&
            adminCorrectBack.data?.data?.status === "PRESENT" &&
            adminCorrectBack.data?.data?.previousStatus === "ABSENT" &&
            adminCorrectBack.data?.data?.correctedBy === S.users.admin &&
            adminCorrectBack.data?.data?.markedBy === S.teacherIds.teacher1 &&
            s1D1Restored?.status === "PRESENT" &&
            s1D1Restored?.previousStatus === "ABSENT" &&
            s1D1Restored?.markedBy === S.teacherIds.teacher1 &&
            s1D1Restored?.createdAt?.getTime() === s1D1Before?.createdAt?.getTime() &&
            s1D1Restored?.attendanceId === s1D1Before?.attendanceId,
        `status ${adminCorrectBack.status}, restored=${s1D1Restored?.status}`
    );

    // ---- Teacher 1 submits D6 and updates own record ---------------------
    const d6Res = await submit(t1Cookie, {
        classId: S.class1,
        sectionId: S.secA,
        date: dates.D6,
        records: [
            { studentId: sId(1), status: "PRESENT" },
            { studentId: sId(2), status: "ABSENT" },
        ],
    });
    const d6Docs = await attendanceColl
        .find({ classId: S.class1, sectionId: S.secA, date: dates.D6 })
        .toArray();
    const s1D6 = d6Docs.find((doc) => doc.studentId === sId(1));
    S.att.s1D6 = s1D6?.attendanceId;
    check(
        "TEACHER: third valid submission for rounding dataset succeeds (201)",
        d6Res.status === 201 && d6Docs.length === 2,
        `status ${d6Res.status}`
    );

    const s1D6Before = await findAttDoc(S.att.s1D6);
    const ownUpdate = await teacherPatch(t1Cookie, S.att.s1D6, {
        status: "ABSENT",
    });
    const s1D6Updated = await findAttDoc(S.att.s1D6);
    check(
        "TEACHER: updating own record adds updatedBy and keeps original fields",
        ownUpdate.status === 200 &&
            ownUpdate.data?.data?.status === "ABSENT" &&
            ownUpdate.data?.data?.updatedBy === S.teacherIds.teacher1 &&
            ownUpdate.data?.data?.updatedByName === "ATT Teacher One" &&
            ownUpdate.data?.data?.markedBy === S.teacherIds.teacher1 &&
            ownUpdate.data?.data?.markedByName === "ATT Teacher One" &&
            ownUpdate.data?.data?.attendanceId === s1D6Before?.attendanceId &&
            new Date(ownUpdate.data?.data?.createdAt).getTime() ===
                s1D6Before?.createdAt?.getTime() &&
            s1D6Updated?.createdAt?.getTime() === s1D6Before?.createdAt?.getTime() &&
            s1D6Updated?.attendanceId === s1D6Before?.attendanceId &&
            !("correctedBy" in (s1D6Updated || {})),
        `status ${ownUpdate.status}, updatedBy=${ownUpdate.data?.data?.updatedBy}`
    );

    const ownRevert = await teacherPatch(t1Cookie, S.att.s1D6, {
        status: "PRESENT",
    });
    const s1D6Restored = await findAttDoc(S.att.s1D6);
    check(
        "TEACHER: reverting own update restores status while preserving history",
        ownRevert.status === 200 &&
            s1D6Restored?.status === "PRESENT" &&
            s1D6Restored?.updatedBy === S.teacherIds.teacher1 &&
            s1D6Restored?.markedBy === S.teacherIds.teacher1 &&
            s1D6Restored?.createdAt?.getTime() === s1D6Before?.createdAt?.getTime() &&
            s1D6Restored?.attendanceId === s1D6Before?.attendanceId,
        `status ${ownRevert.status}`
    );

    const ownSame = await teacherPatch(t1Cookie, S.att.s1D6, {
        status: "PRESENT",
    });
    check(
        "TEACHER: updating own record to same status rejected (400)",
        ownSame.status === 400,
        `status ${ownSame.status}`
    );

    // ---- Section B submission D4 + unassigned update check ---------------
    const d4Res = await submit(t1Cookie, {
        classId: S.class1,
        sectionId: S.secB,
        date: dates.D4,
        records: [
            { studentId: sId(3), status: "PRESENT" },
            { studentId: sId(5), status: "ABSENT" },
        ],
    });
    const d4Docs = await attendanceColl
        .find({ classId: S.class1, sectionId: S.secB, date: dates.D4 })
        .toArray();
    const s3D4 = d4Docs.find((doc) => doc.studentId === sId(3));
    const s5D4 = d4Docs.find((doc) => doc.studentId === sId(5));
    S.att.s3D4 = s3D4?.attendanceId;
    S.att.s5D4 = s5D4?.attendanceId;
    check(
        "TEACHER: valid submission for section B succeeds (201)",
        d4Res.status === 201 &&
            d4Docs.length === 2 &&
            d4Docs.every(
                (doc) =>
                    doc.classId === S.class1 &&
                    doc.sectionId === S.secB &&
                    doc.sectionName === "B" &&
                    doc.markedBy === S.teacherIds.teacher1
            ),
        `status ${d4Res.status}, docs=${d4Docs.length}`
    );

    const t2UnassignedPatch = await teacherPatch(t2Cookie, S.att.s3D4, {
        status: "ABSENT",
    });
    const s3D4After = await findAttDoc(S.att.s3D4);
    check(
        "TEACHER: unassigned class/section record update denied (403)",
        t2UnassignedPatch.status === 403 && s3D4After?.status === "PRESENT",
        `status ${t2UnassignedPatch.status}, recordStatus=${s3D4After?.status}`
    );

    // ---- Move student 5 to class 2 section C; history + duplicate checks --
    const moveRes = await db.collection("students").updateOne(
        { studentId: sId(5) },
        {
            $set: {
                classId: S.class2,
                sectionId: S.secC,
                className: S.className2,
                sectionName: "C",
                updatedAt: new Date(),
            },
        }
    );
    check(
        "Fixture: student moved to another class/section",
        moveRes.modifiedCount === 1,
        `modified=${moveRes.modifiedCount}`
    );

    const secBAfterMove = await getStudents(t1Cookie, S.class1, S.secB);
    const secBIds = (secBAfterMove.data?.data?.students || []).map(
        (s) => s.studentId
    );
    check(
        "TEACHER: students list reflects student's new class/section",
        secBAfterMove.status === 200 &&
            secBIds.length === 1 &&
            secBIds[0] === sId(3) &&
            !secBIds.includes(sId(5)),
        `ids=${secBIds.join(", ")}`
    );

    const secCAfterMove = await getStudents(t1Cookie, S.class2, S.secC);
    const secCIds = (secCAfterMove.data?.data?.students || []).map(
        (s) => s.studentId
    );
    check(
        "TEACHER: new section's students list includes the moved student",
        secCAfterMove.status === 200 &&
            secCIds.length === 2 &&
            secCIds.includes(sId(5)) &&
            secCIds.includes(sId(6)),
        `ids=${secCIds.join(", ")}`
    );

    const secBDailyAfterMove = await getDaily(t1Cookie, {
        classId: S.class1,
        sectionId: S.secB,
        date: dates.D4,
    });
    const secBRecords = secBDailyAfterMove.data?.data?.records || [];
    check(
        "TEACHER: historical section attendance retains moved student's record",
        secBDailyAfterMove.status === 200 &&
            secBRecords.length === 2 &&
            secBRecords.some(
                (r) =>
                    r.studentId === sId(5) &&
                    r.classId === S.class1 &&
                    r.sectionId === S.secB &&
                    r.sectionName === "B" &&
                    r.status === "ABSENT"
            ),
        `records=${secBRecords.length}`
    );

    const dupAcrossClass = await submit(t1Cookie, {
        classId: S.class2,
        sectionId: S.secC,
        date: dates.D4,
        records: [
            { studentId: sId(5), status: "PRESENT" },
            { studentId: sId(6), status: "PRESENT" },
        ],
    });
    const crossClassCreated = await attendanceColl.countDocuments({
        classId: S.class2,
        sectionId: S.secC,
        date: dates.D4,
    });
    check(
        "TEACHER: same student marked twice on same date across sections rejected (409)",
        dupAcrossClass.status === 409 && crossClassCreated === 0,
        `status ${dupAcrossClass.status}, created=${crossClassCreated}`
    );

    const movedOutSubmit = await submit(t1Cookie, {
        classId: S.class1,
        sectionId: S.secB,
        date: dates.D7,
        records: [
            { studentId: sId(3), status: "PRESENT" },
            { studentId: sId(5), status: "ABSENT" },
        ],
    });
    const movedOutCreated = await attendanceColl.countDocuments({
        classId: S.class1,
        sectionId: S.secB,
        date: dates.D7,
    });
    check(
        "TEACHER: moved-out student no longer valid in old class/section submission (400)",
        movedOutSubmit.status === 400 && movedOutCreated === 0,
        `status ${movedOutSubmit.status}, created=${movedOutCreated}`
    );

    const d7Res = await submit(t1Cookie, {
        classId: S.class1,
        sectionId: S.secB,
        date: dates.D7,
        records: [{ studentId: sId(3), status: "PRESENT" }],
    });
    const d7Docs = await attendanceColl
        .find({ classId: S.class1, sectionId: S.secB, date: dates.D7 })
        .toArray();
    S.att.s3D7 = d7Docs[0]?.attendanceId;
    check(
        "TEACHER: submission for remaining active students succeeds (201)",
        d7Res.status === 201 &&
            d7Docs.length === 1 &&
            d7Docs[0]?.studentId === sId(3) &&
            d7Docs[0]?.status === "PRESENT",
        `status ${d7Res.status}, docs=${d7Docs.length}`
    );
};

// ---------------------------------------------------------------------------
// Student, parent, admin read endpoints + inactive teacher denial
// ---------------------------------------------------------------------------
const phaseReadsAndAdmin = async () => {
    const adminCookie = S.cookies.admin;

    const getStudentMy = (cookie, query = {}) =>
        request(`/api/attendance/student/my${qs(query)}`, { cookie });
    const getParentChild = (cookie, query = {}) =>
        request(`/api/attendance/parent/my${qs(query)}`, { cookie });
    const getAdminList = (query = {}) =>
        request(`/api/attendance/admin${qs(query)}`, { cookie: adminCookie });
    const getAdminSummary = (query = {}) =>
        request(`/api/attendance/admin/summary${qs(query)}`, {
            cookie: adminCookie,
        });
    const getAdminStudent = (studentId, query = {}) =>
        request(
            `/api/attendance/admin/student/${encodeURIComponent(studentId)}${qs(query)}`,
            { cookie: adminCookie }
        );

    const isZeroSummary = (summary) =>
        summary?.totalRecordedDays === 0 &&
        summary?.presentDays === 0 &&
        summary?.absentDays === 0 &&
        summary?.attendancePercentage === 0;

    // ---- STUDENT: own attendance only ------------------------------------
    const s1My = await getStudentMy(S.cookies.student1);
    const s1MyRecords = s1My.data?.data?.records || [];
    check(
        "STUDENT: own attendance history and summary returned",
        s1My.status === 200 &&
            s1My.data?.data?.student?.studentId === sId(1) &&
            s1MyRecords.length === 3 &&
            s1MyRecords.every((record) => record.studentId === sId(1)) &&
            s1My.data?.data?.summary?.totalRecordedDays === 3 &&
            s1My.data?.data?.summary?.presentDays === 2 &&
            s1My.data?.data?.summary?.absentDays === 1 &&
            s1My.data?.data?.summary?.attendancePercentage === 66.67 &&
            s1My.data?.pagination?.page === 1 &&
            s1My.data?.pagination?.limit === 20 &&
            s1My.data?.pagination?.total === 3 &&
            s1My.data?.pagination?.totalPages === 1,
        `status ${s1My.status}, summary=${JSON.stringify(s1My.data?.data?.summary)}`
    );

    const s1Spoof = await getStudentMy(S.cookies.student1, {
        studentId: sId(2),
        page: 2,
        limit: 1,
    });
    const spoofRecords = s1Spoof.data?.data?.records || [];
    check(
        "STUDENT: query studentId is ignored and only own records return",
        s1Spoof.status === 200 &&
            s1Spoof.data?.data?.student?.studentId === sId(1) &&
            spoofRecords.length === 1 &&
            spoofRecords.every((record) => record.studentId === sId(1)) &&
            s1Spoof.data?.data?.summary?.presentDays === 2 &&
            s1Spoof.data?.pagination?.page === 2 &&
            s1Spoof.data?.pagination?.limit === 1 &&
            s1Spoof.data?.pagination?.total === 3 &&
            s1Spoof.data?.pagination?.totalPages === 3,
        `status ${s1Spoof.status}, ids=${spoofRecords.map((r) => r.studentId).join(",")}`
    );

    const s1BadPage = await getStudentMy(S.cookies.student1, { page: 0 });
    const s1BadLimit = await getStudentMy(S.cookies.student1, { limit: 101 });
    check(
        "STUDENT: invalid pagination values rejected (400)",
        s1BadPage.status === 400 && s1BadLimit.status === 400,
        `statuses ${s1BadPage.status}/${s1BadLimit.status}`
    );

    const s2My = await getStudentMy(S.cookies.student2);
    const s2Records = s2My.data?.data?.records || [];
    check(
        "STUDENT: second student gets only their own summary and records",
        s2My.status === 200 &&
            s2Records.length === 3 &&
            s2Records.every((record) => record.studentId === sId(2)) &&
            s2My.data?.data?.summary?.presentDays === 1 &&
            s2My.data?.data?.summary?.absentDays === 2 &&
            s2My.data?.data?.summary?.attendancePercentage === 33.33,
        `status ${s2My.status}, summary=${JSON.stringify(s2My.data?.data?.summary)}`
    );

    const s5My = await getStudentMy(S.cookies.student5);
    const s5Records = s5My.data?.data?.records || [];
    check(
        "STUDENT: history remains available after class change with old class snapshot",
        s5My.status === 200 &&
            s5My.data?.data?.student?.studentId === sId(5) &&
            s5Records.length === 1 &&
            s5Records[0]?.studentId === sId(5) &&
            s5Records[0]?.classId === S.class1 &&
            s5Records[0]?.sectionId === S.secB &&
            s5Records[0]?.className === S.className1 &&
            s5Records[0]?.sectionName === "B" &&
            s5Records[0]?.status === "ABSENT" &&
            s5My.data?.data?.summary?.totalRecordedDays === 1 &&
            s5My.data?.data?.summary?.presentDays === 0 &&
            s5My.data?.data?.summary?.absentDays === 1 &&
            s5My.data?.data?.summary?.attendancePercentage === 0,
        `status ${s5My.status}, records=${s5Records.length}`
    );

    const orphanMy = await getStudentMy(S.cookies.studentOrphan);
    check(
        "STUDENT: account without student profile receives 404",
        orphanMy.status === 404 && orphanMy.data?.success === false,
        `status ${orphanMy.status}: ${orphanMy.data?.message}`
    );

    // ---- PARENT: linked children only ------------------------------------
    const p1S1 = await getParentChild(S.cookies.parent1, { studentId: sId(1) });
    const p1S1Records = p1S1.data?.data?.records || [];
    check(
        "PARENT: linked child's attendance history and summary returned",
        p1S1.status === 200 &&
            p1S1.data?.data?.student?.studentId === sId(1) &&
            p1S1Records.length === 3 &&
            p1S1Records.every((record) => record.studentId === sId(1)) &&
            p1S1.data?.data?.summary?.totalRecordedDays === 3 &&
            p1S1.data?.data?.summary?.presentDays === 2 &&
            p1S1.data?.data?.summary?.absentDays === 1 &&
            p1S1.data?.data?.summary?.attendancePercentage === 66.67 &&
            p1S1.data?.pagination?.total === 3,
        `status ${p1S1.status}, summary=${JSON.stringify(p1S1.data?.data?.summary)}`
    );

    const p1S1Page = await getParentChild(S.cookies.parent1, {
        studentId: sId(1),
        page: 2,
        limit: 1,
    });
    check(
        "PARENT: pagination works on linked child history",
        p1S1Page.status === 200 &&
            (p1S1Page.data?.data?.records || []).length === 1 &&
            p1S1Page.data?.data?.records?.[0]?.studentId === sId(1) &&
            p1S1Page.data?.pagination?.page === 2 &&
            p1S1Page.data?.pagination?.limit === 1 &&
            p1S1Page.data?.pagination?.total === 3 &&
            p1S1Page.data?.pagination?.totalPages === 3,
        `status ${p1S1Page.status}`
    );

    const p1Unlinked = await getParentChild(S.cookies.parent1, {
        studentId: sId(2),
    });
    const p1Unknown = await getParentChild(S.cookies.parent1, {
        studentId: "STU-NOPE-999",
    });
    check(
        "PARENT: unlinked or unknown student rejected (403)",
        p1Unlinked.status === 403 && p1Unknown.status === 403,
        `statuses ${p1Unlinked.status}/${p1Unknown.status}`
    );

    const p1Missing = await getParentChild(S.cookies.parent1);
    const p1BadPage = await getParentChild(S.cookies.parent1, {
        studentId: sId(1),
        limit: 0,
    });
    check(
        "PARENT: missing studentId and invalid pagination rejected (400)",
        p1Missing.status === 400 && p1BadPage.status === 400,
        `statuses ${p1Missing.status}/${p1BadPage.status}`
    );

    const p2S2 = await getParentChild(S.cookies.parent2, { studentId: sId(2) });
    const p2S1 = await getParentChild(S.cookies.parent2, { studentId: sId(1) });
    check(
        "PARENT: second parent can read own linked child but not another parent's child",
        p2S2.status === 200 &&
            p2S2.data?.data?.student?.studentId === sId(2) &&
            (p2S2.data?.data?.records || []).every(
                (record) => record.studentId === sId(2)
            ) &&
            p2S2.data?.data?.summary?.attendancePercentage === 33.33 &&
            p2S1.status === 403,
        `s2=${p2S2.status}, s1=${p2S1.status}`
    );

    const p1S5 = await getParentChild(S.cookies.parent1, { studentId: sId(5) });
    check(
        "PARENT: linked child history remains available after child's class change",
        p1S5.status === 200 &&
            p1S5.data?.data?.student?.studentId === sId(5) &&
            (p1S5.data?.data?.records || []).length === 1 &&
            p1S5.data?.data?.records?.[0]?.classId === S.class1 &&
            p1S5.data?.data?.records?.[0]?.sectionId === S.secB &&
            p1S5.data?.data?.summary?.attendancePercentage === 0,
        `status ${p1S5.status}`
    );

    const p2S6 = await getParentChild(S.cookies.parent2, { studentId: sId(6) });
    check(
        "PARENT: child with no attendance returns empty list and zero summary",
        p2S6.status === 200 &&
            p2S6.data?.data?.student?.studentId === sId(6) &&
            Array.isArray(p2S6.data?.data?.records) &&
            p2S6.data.data.records.length === 0 &&
            isZeroSummary(p2S6.data?.data?.summary) &&
            p2S6.data?.pagination?.total === 0 &&
            p2S6.data?.pagination?.totalPages === 1,
        `status ${p2S6.status}, summary=${JSON.stringify(p2S6.data?.data?.summary)}`
    );

    // ---- ADMIN: list, filters, search, pagination ------------------------
    const allList = await getAdminList();
    const allRecords = allList.data?.data?.records || [];
    check(
        "ADMIN: paginated attendance list returns records, filters and pagination",
        allList.status === 200 &&
            Array.isArray(allRecords) &&
            allRecords.length >= 9 &&
            Array.isArray(allList.data?.data?.filters?.classes) &&
            Array.isArray(allList.data?.data?.filters?.sections) &&
            allList.data?.pagination?.page === 1 &&
            allList.data?.pagination?.limit === 20 &&
            typeof allList.data?.pagination?.total === "number" &&
            allList.data?.pagination?.total >= 9 &&
            allList.data?.pagination?.totalPages >= 1,
        `status ${allList.status}, total=${allList.data?.pagination?.total}`
    );

    const filterPairs = allList.data?.data?.filters || {};
    check(
        "ADMIN: list filter options include attendance class/section pairs",
        filterPairs.classes?.some(
            (item) => item.classId === S.class1 && item.className === S.className1
        ) &&
            filterPairs.sections?.some(
                (item) =>
                    item.classId === S.class1 &&
                    item.sectionId === S.secA &&
                    item.sectionName === "A"
            ) &&
            filterPairs.sections?.some(
                (item) =>
                    item.classId === S.class1 &&
                    item.sectionId === S.secB &&
                    item.sectionName === "B"
            ),
        `classes=${filterPairs.classes?.length}, sections=${filterPairs.sections?.length}`
    );

    const filterChecks = [];
    const d1List = await getAdminList({
        date: dates.D1,
        classId: S.class1,
        sectionId: S.secA,
    });
    filterChecks.push(
        d1List.status === 200 &&
            d1List.data?.pagination?.total === 2 &&
            (d1List.data?.data?.records || []).length === 2 &&
            (d1List.data?.data?.records || []).every(
                (r) => r.date === dates.D1 && r.classId === S.class1 && r.sectionId === S.secA
            ) &&
            (d1List.data?.data?.records || []).some(
                (r) => r.studentId === sId(1) && r.status === "PRESENT"
            ) &&
            (d1List.data?.data?.records || []).some(
                (r) => r.studentId === sId(2) && r.status === "ABSENT"
            )
    );

    const secBList = await getAdminList({ classId: S.class1, sectionId: S.secB });
    filterChecks.push(
        secBList.status === 200 &&
            secBList.data?.pagination?.total === 3 &&
            (secBList.data?.data?.records || []).length === 3 &&
            (secBList.data?.data?.records || []).every(
                (r) => r.classId === S.class1 && r.sectionId === S.secB
            )
    );

    const absentList = await getAdminList({ classId: S.class1, status: "ABSENT" });
    const presentList = await getAdminList({ classId: S.class1, status: "PRESENT" });
    filterChecks.push(
        absentList.status === 200 &&
            absentList.data?.pagination?.total === 4 &&
            (absentList.data?.data?.records || []).every((r) => r.status === "ABSENT") &&
            presentList.status === 200 &&
            presentList.data?.pagination?.total === 5 &&
            (presentList.data?.data?.records || []).every((r) => r.status === "PRESENT")
    );

    const studentFilterList = await getAdminList({ studentId: sId(1) });
    filterChecks.push(
        studentFilterList.status === 200 &&
            studentFilterList.data?.pagination?.total === 3 &&
            (studentFilterList.data?.data?.records || []).every(
                (r) => r.studentId === sId(1)
            )
    );

    const emptyDateList = await getAdminList({
        classId: S.class1,
        date: dates.D2,
    });
    filterChecks.push(
        emptyDateList.status === 200 &&
            emptyDateList.data?.pagination?.total === 0 &&
            (emptyDateList.data?.data?.records || []).length === 0 &&
            emptyDateList.data?.pagination?.totalPages === 1
    );

    check(
        "ADMIN: list filters by date, class, section, status and student",
        filterChecks.every(Boolean),
        filterChecks.map((ok) => (ok ? "ok" : "fail")).join("/")
    );

    const searchName = await getAdminList({
        classId: S.class1,
        search: sName(1).toLowerCase(),
    });
    const searchId = await getAdminList({
        classId: S.class1,
        search: S.att.s1D1,
    });
    const searchRegex = await getAdminList({
        classId: S.class1,
        search: ".*",
    });
    const searchClass = await getAdminList({
        classId: S.class1,
        search: S.className1,
    });
    check(
        "ADMIN: search matches name (case-insensitive) and attendanceId, and escapes regex",
        searchName.status === 200 &&
            searchName.data?.pagination?.total === 3 &&
            (searchName.data?.data?.records || []).every(
                (r) => r.studentId === sId(1)
            ) &&
            searchId.status === 200 &&
            searchId.data?.pagination?.total === 1 &&
            searchId.data?.data?.records?.[0]?.attendanceId === S.att.s1D1 &&
            searchRegex.status === 200 &&
            searchRegex.data?.pagination?.total === 0 &&
            (searchRegex.data?.data?.records || []).length === 0 &&
            searchClass.status === 200 &&
            searchClass.data?.pagination?.total === 9 &&
            (searchClass.data?.data?.records || []).every(
                (r) => r.classId === S.class1
            ),
        `name=${searchName.data?.pagination?.total}, id=${searchId.data?.pagination?.total}, regex=${searchRegex.data?.pagination?.total}, class=${searchClass.data?.pagination?.total}`
    );

    const page1 = await getAdminList({ classId: S.class1, page: 1, limit: 4 });
    const page3 = await getAdminList({ classId: S.class1, page: 3, limit: 4 });
    const page4 = await getAdminList({ classId: S.class1, page: 4, limit: 4 });
    const p1Records = page1.data?.data?.records || [];
    const p1DatesSorted = p1Records.every(
        (record, index) => index === 0 || p1Records[index - 1].date >= record.date
    );
    check(
        "ADMIN: pagination pages, totals and sort order are correct",
        page1.status === 200 &&
            p1Records.length === 4 &&
            p1DatesSorted &&
            page1.data?.pagination?.page === 1 &&
            page1.data?.pagination?.limit === 4 &&
            page1.data?.pagination?.total === 9 &&
            page1.data?.pagination?.totalPages === 3 &&
            page3.status === 200 &&
            (page3.data?.data?.records || []).length === 1 &&
            page3.data?.pagination?.page === 3 &&
            page3.data?.pagination?.total === 9 &&
            page4.status === 200 &&
            (page4.data?.data?.records || []).length === 0 &&
            page4.data?.pagination?.total === 9 &&
            page4.data?.pagination?.totalPages === 3,
        `p1=${p1Records.length}, p3=${(page3.data?.data?.records || []).length}, p4=${(page4.data?.data?.records || []).length}`
    );

    const limit100 = await getAdminList({ limit: 100 });
    check(
        "ADMIN: maximum limit 100 accepted",
        limit100.status === 200 && limit100.data?.pagination?.limit === 100,
        `status ${limit100.status}, limit=${limit100.data?.pagination?.limit}`
    );

    const badPaginationQueries = [
        { page: 0 },
        { page: -1 },
        { page: "abc" },
        { limit: 0 },
        { limit: 101 },
        { limit: 1.5 },
    ];
    const badPaginationStatuses = [];
    for (const query of badPaginationQueries) {
        const res = await getAdminList(query);
        badPaginationStatuses.push(res.status);
    }
    check(
        "ADMIN: invalid pagination values rejected (400)",
        badPaginationStatuses.every((status) => status === 400),
        `statuses ${badPaginationStatuses.join(",")}`
    );

    const badStatusFilter = await getAdminList({ status: "LATE" });
    const badDateFilter = await getAdminList({ date: "2031-02-30" });
    const badDateFilter2 = await getAdminList({ date: "03/03/2031" });
    const repeatedStatus = await getAdminList({
        status: ["PRESENT", "ABSENT"],
    });
    check(
        "ADMIN: invalid list filters rejected (400)",
        badStatusFilter.status === 400 &&
            badDateFilter.status === 400 &&
            badDateFilter2.status === 400 &&
            repeatedStatus.status === 400,
        `statuses ${badStatusFilter.status}/${badDateFilter.status}/${badDateFilter2.status}/${repeatedStatus.status}`
    );

    // ---- ADMIN: summary + breakdown + rounding ---------------------------
    const d1Summary = await getAdminSummary({
        date: dates.D1,
        classId: S.class1,
        sectionId: S.secA,
    });
    const d1Breakdown = d1Summary.data?.data?.breakdown || [];
    check(
        "ADMIN: date + class/section summary returns totals and breakdown",
        d1Summary.status === 200 &&
            d1Summary.data?.data?.filters?.date === dates.D1 &&
            d1Summary.data?.data?.filters?.classId === S.class1 &&
            d1Summary.data?.data?.filters?.sectionId === S.secA &&
            d1Summary.data?.data?.summary?.totalRecordedDays === 2 &&
            d1Summary.data?.data?.summary?.presentDays === 1 &&
            d1Summary.data?.data?.summary?.absentDays === 1 &&
            d1Summary.data?.data?.summary?.attendancePercentage === 50 &&
            d1Breakdown.length === 1 &&
            d1Breakdown[0]?.classId === S.class1 &&
            d1Breakdown[0]?.className === S.className1 &&
            d1Breakdown[0]?.sectionId === S.secA &&
            d1Breakdown[0]?.sectionName === "A" &&
            d1Breakdown[0]?.totalRecordedDays === 2 &&
            d1Breakdown[0]?.presentDays === 1 &&
            d1Breakdown[0]?.absentDays === 1 &&
            d1Breakdown[0]?.attendancePercentage === 50,
        `status ${d1Summary.status}, summary=${JSON.stringify(d1Summary.data?.data?.summary)}`
    );

    const classSummary = await getAdminSummary({ classId: S.class1 });
    const classRows = classSummary.data?.data?.breakdown || [];
    const rowA = classRows.find((row) => row.sectionId === S.secA);
    const rowB = classRows.find((row) => row.sectionId === S.secB);
    check(
        "ADMIN: class summary aggregates totals, breakdown and rounded percentages",
        classSummary.status === 200 &&
            classSummary.data?.data?.summary?.totalRecordedDays === 9 &&
            classSummary.data?.data?.summary?.presentDays === 5 &&
            classSummary.data?.data?.summary?.absentDays === 4 &&
            classSummary.data?.data?.summary?.attendancePercentage === 55.56 &&
            classRows.length === 2 &&
            rowA?.totalRecordedDays === 6 &&
            rowA?.presentDays === 3 &&
            rowA?.absentDays === 3 &&
            rowA?.attendancePercentage === 50 &&
            rowB?.totalRecordedDays === 3 &&
            rowB?.presentDays === 2 &&
            rowB?.absentDays === 1 &&
            rowB?.attendancePercentage === 66.67,
        `summary=${JSON.stringify(classSummary.data?.data?.summary)}, rows=${classRows.length}`
    );

    const d1NoSection = await getAdminSummary({ date: dates.D1, classId: S.class1 });
    check(
        "ADMIN: summary supports date + class without section",
        d1NoSection.status === 200 &&
            d1NoSection.data?.data?.summary?.totalRecordedDays === 2 &&
            d1NoSection.data?.data?.summary?.presentDays === 1 &&
            d1NoSection.data?.data?.summary?.attendancePercentage === 50 &&
            (d1NoSection.data?.data?.breakdown || []).length === 1,
        `status ${d1NoSection.status}`
    );

    const emptySummary = await getAdminSummary({
        date: "2031-12-31",
        classId: S.class1,
    });
    const class2Summary = await getAdminSummary({ classId: S.class2 });
    check(
        "ADMIN: empty summaries return zero totals, 0 percentage and empty breakdown",
        emptySummary.status === 200 &&
            isZeroSummary(emptySummary.data?.data?.summary) &&
            (emptySummary.data?.data?.breakdown || []).length === 0 &&
            class2Summary.status === 200 &&
            isZeroSummary(class2Summary.data?.data?.summary) &&
            (class2Summary.data?.data?.breakdown || []).length === 0,
        `empty=${JSON.stringify(emptySummary.data?.data?.summary)}, class2=${JSON.stringify(class2Summary.data?.data?.summary)}`
    );

    const badSummaryDate = await getAdminSummary({ date: "2031-02-30" });
    check(
        "ADMIN: summary rejects impossible date (400)",
        badSummaryDate.status === 400,
        `status ${badSummaryDate.status}: ${badSummaryDate.data?.message}`
    );

    // ---- ADMIN: individual student history -------------------------------
    const s1History = await getAdminStudent(sId(1));
    check(
        "ADMIN: individual student history returns records, summary and pagination",
        s1History.status === 200 &&
            s1History.data?.data?.student?.studentId === sId(1) &&
            (s1History.data?.data?.records || []).length === 3 &&
            (s1History.data?.data?.records || []).every(
                (record) => record.studentId === sId(1)
            ) &&
            s1History.data?.data?.summary?.totalRecordedDays === 3 &&
            s1History.data?.data?.summary?.presentDays === 2 &&
            s1History.data?.data?.summary?.absentDays === 1 &&
            s1History.data?.data?.summary?.attendancePercentage === 66.67 &&
            s1History.data?.pagination?.page === 1 &&
            s1History.data?.pagination?.limit === 20 &&
            s1History.data?.pagination?.total === 3 &&
            s1History.data?.pagination?.totalPages === 1,
        `status ${s1History.status}, summary=${JSON.stringify(s1History.data?.data?.summary)}`
    );

    const s2History = await getAdminStudent(sId(2));
    check(
        "ADMIN: second student history shows rounded percentage 33.33",
        s2History.status === 200 &&
            s2History.data?.data?.summary?.presentDays === 1 &&
            s2History.data?.data?.summary?.absentDays === 2 &&
            s2History.data?.data?.summary?.attendancePercentage === 33.33,
        `pct=${s2History.data?.data?.summary?.attendancePercentage}`
    );

    const s5History = await getAdminStudent(sId(5));
    check(
        "ADMIN: student history persists after class change with original class snapshot",
        s5History.status === 200 &&
            s5History.data?.data?.student?.studentId === sId(5) &&
            (s5History.data?.data?.records || []).length === 1 &&
            s5History.data?.data?.records?.[0]?.classId === S.class1 &&
            s5History.data?.data?.records?.[0]?.sectionId === S.secB &&
            s5History.data?.data?.records?.[0]?.className === S.className1 &&
            s5History.data?.data?.summary?.attendancePercentage === 0,
        `status ${s5History.status}`
    );

    const s6History = await getAdminStudent(sId(6));
    check(
        "ADMIN: student with no attendance returns empty records and zero summary",
        s6History.status === 200 &&
            s6History.data?.data?.student?.studentId === sId(6) &&
            (s6History.data?.data?.records || []).length === 0 &&
            isZeroSummary(s6History.data?.data?.summary) &&
            s6History.data?.pagination?.total === 0 &&
            s6History.data?.pagination?.totalPages === 1,
        `status ${s6History.status}`
    );

    const s1HistoryPage = await getAdminStudent(sId(1), { page: 2, limit: 2 });
    check(
        "ADMIN: student history pagination works",
        s1HistoryPage.status === 200 &&
            (s1HistoryPage.data?.data?.records || []).length === 1 &&
            s1HistoryPage.data?.pagination?.page === 2 &&
            s1HistoryPage.data?.pagination?.limit === 2 &&
            s1HistoryPage.data?.pagination?.total === 3 &&
            s1HistoryPage.data?.pagination?.totalPages === 2,
        `status ${s1HistoryPage.status}`
    );

    const missingHistory = await getAdminStudent("STU-NOPE-999");
    const badHistoryPage = await getAdminStudent(sId(1), { limit: 101 });
    check(
        "ADMIN: unknown student returns 404 and invalid pagination returns 400",
        missingHistory.status === 404 && badHistoryPage.status === 400,
        `statuses ${missingHistory.status}/${badHistoryPage.status}`
    );

    // ---- Inactive teacher denied on every teacher endpoint ---------------
    const inactiveCookie = S.cookies.teacherInactive;
    const inactiveResults = await Promise.all([
        request("/api/attendance/teacher/assignments", { cookie: inactiveCookie }),
        request(
            `/api/attendance/teacher/students${qs({
                classId: S.class1,
                sectionId: S.secA,
            })}`,
            { cookie: inactiveCookie }
        ),
        request(
            `/api/attendance/teacher${qs({
                classId: S.class1,
                sectionId: S.secA,
                date: dates.D1,
            })}`,
            { cookie: inactiveCookie }
        ),
        request("/api/attendance/", {
            method: "POST",
            cookie: inactiveCookie,
            body: {
                classId: S.class1,
                sectionId: S.secA,
                date: dates.D2,
                records: [
                    { studentId: sId(1), status: "PRESENT" },
                    { studentId: sId(2), status: "ABSENT" },
                ],
            },
        }),
        request(`/api/attendance/${encodeURIComponent(S.att.s1D1)}`, {
            method: "PATCH",
            cookie: inactiveCookie,
            body: { status: "ABSENT" },
        }),
    ]);
    const inactiveStatuses = inactiveResults.map((res) => res.status);
    const d2AfterInactive = await attendanceColl.countDocuments({
        classId: S.class1,
        sectionId: S.secA,
        date: dates.D2,
    });
    const s1D1AfterInactive = await findAttDoc(S.att.s1D1);
    check(
        "TEACHER (INACTIVE): all teacher endpoints denied (403) with no data changes",
        inactiveStatuses.every((status) => status === 403) &&
            d2AfterInactive === 0 &&
            s1D1AfterInactive?.status === "PRESENT",
        `statuses ${inactiveStatuses.join(",")}`
    );
};

// ---------------------------------------------------------------------------
// Database constraints, duplicate-key failures and failed-batch cleanup
// ---------------------------------------------------------------------------
const phaseDatabaseAndEdge = async () => {
    // ---- Unique (studentId, date) constraint -----------------------------
    let studentDateError = null;
    try {
        await attendanceColl.insertOne(
            testAttendanceDoc({
                attendanceId: `ATT-UNIQ-${STAMP}-SD`,
                studentId: sId(1),
                date: dates.D1,
            })
        );
    } catch (error) {
        studentDateError = error;
    }
    const s1D1Count = await attendanceColl.countDocuments({
        studentId: sId(1),
        date: dates.D1,
    });
    check(
        "DB: unique (studentId, date) constraint rejects duplicate insert (11000)",
        studentDateError?.code === 11000 && s1D1Count === 1,
        `code=${studentDateError?.code}, count=${s1D1Count}`
    );

    // ---- Unique attendanceId constraint ----------------------------------
    let attendanceIdError = null;
    const duplicateIdDate = "2031-04-01";
    try {
        await attendanceColl.insertOne(
            testAttendanceDoc({
                attendanceId: S.att.s1D1,
                studentId: sId(6),
                date: duplicateIdDate,
            })
        );
    } catch (error) {
        attendanceIdError = error;
    }
    const dupIdCount = await attendanceColl.countDocuments({
        studentId: sId(6),
        date: duplicateIdDate,
    });
    check(
        "DB: unique attendanceId constraint rejects duplicate insert (11000)",
        attendanceIdError?.code === 11000 && dupIdCount === 0,
        `code=${attendanceIdError?.code}, inserted=${dupIdCount}`
    );

    // ---- API: duplicate-key insert failure returns 409 and cleans up ------
    // Force generated attendance IDs to collide with unrelated pre-existing
    // records (simulating a reset/reused counter) so the insertMany catch path
    // is exercised end to end.
    const counterId = `attendance-${YEAR}`;
    const counterBeforeCollision = await countersColl.findOne({
        _id: counterId,
    });
    const baseSeq = Number(counterBeforeCollision?.sequence || 0);
    const collisionId1 = `ATT-${YEAR}-${String(baseSeq + 3).padStart(3, "0")}`;
    const collisionId2 = `ATT-${YEAR}-${String(baseSeq + 4).padStart(3, "0")}`;
    const oldTime = new Date(Date.now() - 60000);

    if (counterBeforeCollision) {
        await countersColl.updateOne(
            { _id: counterId },
            { $set: { sequence: baseSeq + 2 } }
        );
    } else {
        await countersColl.insertOne({ _id: counterId, sequence: baseSeq + 2 });
    }

    await attendanceColl.insertMany([
        testAttendanceDoc({
            attendanceId: collisionId1,
            studentId: sId(3),
            date: "2031-05-01",
            createdAt: oldTime,
            updatedAt: oldTime,
        }),
        testAttendanceDoc({
            attendanceId: collisionId2,
            studentId: sId(4),
            date: "2031-05-01",
            createdAt: oldTime,
            updatedAt: oldTime,
        }),
    ]);
    directAttendanceIds.push(collisionId1, collisionId2);

    let collisionRes = null;
    let collisionBatchCount = 0;
    let collisionSeededRemaining = 0;

    try {
        collisionRes = await request("/api/attendance/", {
            method: "POST",
            cookie: S.cookies.teacher1,
            body: {
                classId: S.class2,
                sectionId: S.secC,
                date: dates.D9,
                records: [
                    { studentId: sId(5), status: "PRESENT" },
                    { studentId: sId(6), status: "ABSENT" },
                ],
            },
        });
        collisionBatchCount = await attendanceColl.countDocuments({
            classId: S.class2,
            sectionId: S.secC,
            date: dates.D9,
        });
        collisionSeededRemaining = await attendanceColl.countDocuments({
            attendanceId: { $in: [collisionId1, collisionId2] },
        });
    } finally {
        if (counterBeforeCollision) {
            await countersColl.replaceOne(
                { _id: counterId },
                counterBeforeCollision
            );
        } else {
            await countersColl.deleteOne({ _id: counterId });
        }

        await attendanceColl.deleteMany({
            attendanceId: { $in: [collisionId1, collisionId2] },
        });
    }

    check(
        "API: duplicate-key insert failure is mapped to 409 (no 500/details)",
        collisionRes?.status === 409 &&
            collisionRes?.data?.success === false &&
            typeof collisionRes?.data?.message === "string" &&
            !("stack" in (collisionRes?.data || {})),
        `status ${collisionRes?.status}: ${collisionRes?.data?.message}`
    );
    check(
        "API: failed batch leaves no records for the selected class/section/date",
        collisionBatchCount === 0,
        `remaining=${collisionBatchCount}`
    );
    check(
        "API: failed-batch cleanup preserves unrelated pre-existing records",
        collisionSeededRemaining === 2,
        `seededRemaining=${collisionSeededRemaining}`
    );

    // ---- Model-level ordered insert + failed-batch cleanup ---------------
    const attendanceModel = await import(
        "../src/modules/attendance/attendance.model.js"
    );
    const preexistingId = `ATT-PART-EXIST-${STAMP}`;
    const batch1Id = `ATT-PART-BATCH-${STAMP}-1`;
    const partialOldTime = new Date(Date.now() - 60000);
    const partialNow = new Date();
    const partialDate = "2031-06-03";

    await attendanceColl.insertOne(
        testAttendanceDoc({
            attendanceId: preexistingId,
            studentId: `STU-PART-EXIST-${STAMP}`,
            date: "2031-06-02",
            createdAt: partialOldTime,
            updatedAt: partialOldTime,
        })
    );
    directAttendanceIds.push(preexistingId, batch1Id);

    const batchRecord1 = testAttendanceDoc({
        attendanceId: batch1Id,
        studentId: `STU-PART-BATCH1-${STAMP}`,
        date: partialDate,
        createdAt: partialNow,
        updatedAt: partialNow,
    });
    const batchRecord2 = testAttendanceDoc({
        attendanceId: preexistingId,
        studentId: `STU-PART-BATCH2-${STAMP}`,
        date: partialDate,
        createdAt: partialNow,
        updatedAt: partialNow,
    });

    let partialError = null;
    try {
        await attendanceModel.insertAttendanceRecords([
            batchRecord1,
            batchRecord2,
        ]);
    } catch (error) {
        partialError = error;
    }
    const partialInserted = await attendanceColl.findOne({
        attendanceId: batch1Id,
    });
    check(
        "Model: ordered batch insert fails on duplicate with partial insert",
        partialError?.code === 11000 && Boolean(partialInserted),
        `code=${partialError?.code}, partialInserted=${Boolean(partialInserted)}`
    );

    const deleted = await attendanceModel.deleteAttendanceByAttendanceIds(
        [batch1Id, preexistingId],
        partialNow
    );
    const batch1After = await attendanceColl.findOne({
        attendanceId: batch1Id,
    });
    const preexistingAfter = await attendanceColl.findOne({
        attendanceId: preexistingId,
    });
    check(
        "Model: failed-batch cleanup removes only this batch's records",
        deleted === 1 &&
            !batch1After &&
            Boolean(preexistingAfter) &&
            preexistingAfter?.studentId === `STU-PART-EXIST-${STAMP}`,
        `deleted=${deleted}, batchLeft=${Boolean(batch1After)}, preexistingKept=${Boolean(preexistingAfter)}`
    );
};

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
let exitCode = 0;

try {
    await phaseSetup();
    await phaseRoleMatrix();
    await phaseTeacherFlow();
    await phaseReadsAndAdmin();
    await phaseDatabaseAndEdge();
} catch (error) {
    exitCode = 1;
    check("Test run completed without crashing", false, error.message);
    console.error(error);
} finally {
    try {
        await cleanupAll();

        const leftoverAttendance = await attendanceColl.countDocuments({
            $or: [
                { studentId: { $in: testStudentIds } },
                { classId: { $in: testClassIds } },
                { attendanceId: { $in: directAttendanceIds } },
            ],
        });
        const leftoverStudents = await db
            .collection("students")
            .countDocuments({ studentId: { $in: testStudentIds } });
        const leftoverTeachers = await db
            .collection("teachers")
            .countDocuments({ userId: { $in: testTeacherUserIds } });
        const leftoverClasses = await db
            .collection("classes")
            .countDocuments({ classId: { $in: testClassIds } });
        const leftoverSections = await db
            .collection("sections")
            .countDocuments({ classId: { $in: testClassIds } });
        const leftoverLinks = await db
            .collection("parent_students")
            .countDocuments({ studentId: { $in: testStudentIds } });
        const leftoverUsers = await usersColl.countDocuments({
            _id: {
                $in: createdUserIds
                    .filter((id) => ObjectId.isValid(id))
                    .map((id) => new ObjectId(id)),
            },
        });

        check(
            "Cleanup: all test fixtures, attendance records and users removed",
            leftoverAttendance === 0 &&
                leftoverStudents === 0 &&
                leftoverTeachers === 0 &&
                leftoverClasses === 0 &&
                leftoverSections === 0 &&
                leftoverLinks === 0 &&
                leftoverUsers === 0,
            `attendance=${leftoverAttendance}, students=${leftoverStudents}, teachers=${leftoverTeachers}, classes=${leftoverClasses}, sections=${leftoverSections}, links=${leftoverLinks}, users=${leftoverUsers}`
        );

        const finalAttendanceCount = await attendanceColl.countDocuments({});
        const normalizeCounter = (doc) =>
            doc ? JSON.stringify(doc) : "MISSING";
        const counterMismatches = [];

        for (const key of counterKeys) {
            const current = await countersColl.findOne({ _id: key });
            const original = counterSnapshot.find((doc) => doc._id === key);

            if (normalizeCounter(current) !== normalizeCounter(original)) {
                counterMismatches.push(key);
            }
        }

        check(
            "Cleanup: pre-existing attendance count and counters restored",
            finalAttendanceCount === initialAttendanceCount &&
                counterMismatches.length === 0,
            `attendance ${initialAttendanceCount}->${finalAttendanceCount}, counters=${counterMismatches.join(",") || "restored"}`
        );
    } catch (error) {
        exitCode = 1;
        console.error("Cleanup failed:", error);
    } finally {
        await client.close().catch(() => {});
    }
}

const passed = results.filter((result) => result.pass).length;
const failed = results.length - passed;

console.log(`\n${passed}/${results.length} checks passed, ${failed} failed.`);

if (failed > 0) exitCode = 1;

process.exit(exitCode);
