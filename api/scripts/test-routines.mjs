// Integration tests for the Class Routine backend.
//
// Runs against the live API server (default http://localhost:5000) and the
// configured database. Creates temporary users and academic/routine fixtures,
// exercises Admin and Student routine behavior, verifies the legacy weekday
// migration and indexes, and removes ALL test data on completion.
//
// Usage (from the api/ folder, with the server running):
//   node scripts/test-routines.mjs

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
    console.log(
        `${condition ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`
    );
};

// ---------------------------------------------------------------------------
// HTTP helpers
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
    });

    const setCookies = response.headers.getSetCookie();
    const data = await response.json().catch(() => null);

    return {
        status: response.status,
        data,
        cookie: mergeCookies(setCookies),
    };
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
// Database setup
// ---------------------------------------------------------------------------
const { auth } = await import("../src/config/auth.js");
const { MongoClient } = await import("mongodb");

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const db = client.db(process.env.DB_NAME);

const usersColl = db.collection("user");
const classRoutinesColl = db.collection("classRoutines");
const countersColl = db.collection("counters");
const studentsColl = db.collection("students");
const classesColl = db.collection("classes");
const sectionsColl = db.collection("sections");
const subjectsColl = db.collection("subjects");
const classSubjectsColl = db.collection("classSubjects");
const teachersColl = db.collection("teachers");

const createdUserIds = [];
const testClassIds = [];
const testSectionIds = [];
const testSubjectIds = [];
const testStudentIds = [];
const testTeacherIds = [];
const testRoutineIds = [];

const initialRoutineCount = await classRoutinesColl.countDocuments({});
const initialRoutineDocs = await classRoutinesColl
    .find({})
    .sort({ routineId: 1 })
    .toArray();

const counterKeys = ["class", "section", "subject", "classSubject", "routine"];
const counterSnapshot = await countersColl
    .find({ _id: { $in: counterKeys } })
    .toArray();

const S = {
    cookies: {},
    users: {},
    password: "TestPass123!",
};

const makeEmail = (tag) => `it-routine-${tag}-${STAMP}@test.local`;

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
    if (testRoutineIds.length) {
        await classRoutinesColl.deleteMany({
            routineId: { $in: testRoutineIds },
        });
    }

    if (testStudentIds.length) {
        await studentsColl.deleteMany({ studentId: { $in: testStudentIds } });
    }

    if (testTeacherIds.length) {
        await teachersColl.deleteMany({
            teacherId: { $in: testTeacherIds },
        });
    }

    if (testSectionIds.length) {
        await sectionsColl.deleteMany({
            sectionId: { $in: testSectionIds },
        });
    }

    if (testSubjectIds.length) {
        await subjectsColl.deleteMany({
            subjectId: { $in: testSubjectIds },
        });
    }

    if (testClassIds.length) {
        await classSubjectsColl.deleteMany({
            classId: { $in: testClassIds },
        });
        await classesColl.deleteMany({ classId: { $in: testClassIds } });
    }

    await removeCreatedUsers();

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

const normalizedInitialRoutine = (doc) => ({
    routineId: doc.routineId,
    classId: doc.classId,
    sectionId: doc.sectionId,
    subjectId: doc.subjectId,
    teacherId: doc.teacherId ?? null,
    teacherName: doc.teacherName ?? null,
    day: doc.day,
    dayOrder: doc.dayOrder,
    startTime: doc.startTime,
    endTime: doc.endTime,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
});

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------
const phaseSetup = async () => {
    const ping = await request("/");
    check("API server is reachable", ping.status === 200, `status ${ping.status}`);

    const indexes = await classRoutinesColl.indexes();
    const byName = (name) => indexes.find((index) => index.name === name);
    const sameKey = (index, key) =>
        Boolean(index) && JSON.stringify(index.key) === JSON.stringify(key);

    const uniqueId = byName("unique_routine_id");
    check(
        "Index: unique routineId index is preserved",
        sameKey(uniqueId, { routineId: 1 }) && uniqueId.unique === true,
        uniqueId ? JSON.stringify(uniqueId.key) : "missing"
    );

    const byClassSectionDay = byName("routine_by_class_section_day");
    check(
        "Index: (classId, sectionId, day) exists",
        sameKey(byClassSectionDay, { classId: 1, sectionId: 1, day: 1 }),
        byClassSectionDay ? JSON.stringify(byClassSectionDay.key) : "missing"
    );

    const byClassSectionDayTime = byName(
        "routine_by_class_section_day_time"
    );
    check(
        "Index: (classId, sectionId, day, startTime) exists",
        sameKey(byClassSectionDayTime, {
            classId: 1,
            sectionId: 1,
            day: 1,
            startTime: 1,
        }),
        byClassSectionDayTime
            ? JSON.stringify(byClassSectionDayTime.key)
            : "missing"
    );

    check(
        "Index: no legacy weekday index remains",
        indexes.every(
            (index) => !Object.prototype.hasOwnProperty.call(index.key, "dayOfWeek")
        ),
        indexes.map((index) => index.name).join(", ")
    );

    const byTeacherDayTime = byName("routine_by_teacher_day_time");
    check(
        "Index: non-unique teacher schedule index exists",
        sameKey(byTeacherDayTime, {
            teacherId: 1,
            day: 1,
            startTime: 1,
            endTime: 1,
        }) && byTeacherDayTime?.unique !== true,
        byTeacherDayTime
            ? `${JSON.stringify(byTeacherDayTime.key)}, unique=${Boolean(
                  byTeacherDayTime.unique
              )}`
            : "missing"
    );

    // ---- Temporary accounts ----------------------------------------------
    S.users.admin = await createUser(
        "RTN Test Admin",
        makeEmail("admin"),
        "ADMIN"
    );
    S.users.student = await createUser(
        "RTN Test Student",
        makeEmail("student"),
        "STUDENT"
    );
    S.users.teacher = await createUser(
        "RTN Test Teacher",
        makeEmail("teacher"),
        "TEACHER"
    );
    S.users.parent = await createUser(
        "RTN Test Parent",
        makeEmail("parent"),
        "PARENT"
    );
    S.users.coordinator = await createUser(
        "RTN Test Coordinator",
        makeEmail("coordinator"),
        "ACTIVITY_COORDINATOR"
    );

    for (const role of ["admin", "student", "teacher", "parent", "coordinator"]) {
        S.cookies[role] = await signIn(makeEmail(role), S.password);
    }

    // ---- Academic fixtures via existing Admin APIs -----------------------
    S.className1 = `RTN Test Class One ${STAMP}`;
    S.className2 = `RTN Test Class Two ${STAMP}`;

    const class1Res = await request("/api/academics/classes", {
        method: "POST",
        cookie: S.cookies.admin,
        body: { name: S.className1, gradeLevel: 6 },
    });
    const class2Res = await request("/api/academics/classes", {
        method: "POST",
        cookie: S.cookies.admin,
        body: { name: S.className2, gradeLevel: 7 },
    });

    S.class1 = class1Res.data?.data?.classId || null;
    S.class2 = class2Res.data?.data?.classId || null;

    if (S.class1) testClassIds.push(S.class1);
    if (S.class2) testClassIds.push(S.class2);

    check(
        "Fixture: two test classes created",
        class1Res.status === 201 &&
            class2Res.status === 201 &&
            Boolean(S.class1) &&
            Boolean(S.class2),
        `statuses ${class1Res.status}/${class2Res.status}`
    );

    const createSection = async (classId, name) => {
        const response = await request("/api/academics/sections", {
            method: "POST",
            cookie: S.cookies.admin,
            body: { classId, name },
        });
        const id = response.data?.data?.sectionId || null;
        if (id) testSectionIds.push(id);
        return { response, id };
    };

    const secA = await createSection(S.class1, "A");
    const secB = await createSection(S.class1, "B");
    const secC = await createSection(S.class2, "C");
    const secInactive = await createSection(S.class1, "D");

    S.secA = secA.id;
    S.secB = secB.id;
    S.secC = secC.id;
    S.secInactive = secInactive.id;

    check(
        "Fixture: four test sections created",
        [secA, secB, secC, secInactive].every(
            (item) => item.response.status === 201 && item.id
        ),
        `ids ${[S.secA, S.secB, S.secC, S.secInactive].join(", ")}`
    );

    if (S.secInactive) {
        const deactivateSection = await request(
            `/api/academics/sections/${S.secInactive}/status`,
            {
                method: "PATCH",
                cookie: S.cookies.admin,
                body: { status: "INACTIVE" },
            }
        );
        check(
            "Fixture: inactive section prepared",
            deactivateSection.status === 200,
            `status ${deactivateSection.status}`
        );
    }

    const createSubject = async (label, code) => {
        const name = `RTN Test Subject ${label} ${STAMP}`;
        const response = await request("/api/academics/subjects", {
            method: "POST",
            cookie: S.cookies.admin,
            body: { name, code },
        });
        const id = response.data?.data?.subjectId || null;
        if (id) testSubjectIds.push(id);
        return { response, id, name };
    };

    const subject1 = await createSubject("One", `R1-${STAMP}`);
    const subject2 = await createSubject("Two", `R2-${STAMP}`);
    const subjectInactive = await createSubject("Inactive", `RI-${STAMP}`);
    const subjectUnassigned = await createSubject(
        "Unassigned",
        `RU-${STAMP}`
    );
    const subjectInactiveLink = await createSubject(
        "Inactive Link",
        `RL-${STAMP}`
    );

    S.subject1 = subject1.id;
    S.subject2 = subject2.id;
    S.subjectInactive = subjectInactive.id;
    S.subjectUnassigned = subjectUnassigned.id;
    S.subjectInactiveLink = subjectInactiveLink.id;
    S.subject1Name = subject1.name;
    S.subject2Name = subject2.name;

    check(
        "Fixture: five test subjects created",
        [
            subject1,
            subject2,
            subjectInactive,
            subjectUnassigned,
            subjectInactiveLink,
        ].every((item) => item.response.status === 201 && item.id),
        `ids ${[
            S.subject1,
            S.subject2,
            S.subjectInactive,
            S.subjectUnassigned,
            S.subjectInactiveLink,
        ].join(", ")}`
    );

    if (S.subjectInactive) {
        const deactivateSubject = await request(
            `/api/academics/subjects/${S.subjectInactive}/status`,
            {
                method: "PATCH",
                cookie: S.cookies.admin,
                body: { status: "INACTIVE" },
            }
        );
        check(
            "Fixture: inactive subject prepared",
            deactivateSubject.status === 200,
            `status ${deactivateSubject.status}`
        );
    }

    // ---- Class Subject assignments via existing Admin APIs --------------
    const assignClassSubject = async (classId, subjectId) =>
        await request(
            `/api/academics/classes/${encodeURIComponent(classId)}/subjects`,
            {
                method: "POST",
                cookie: S.cookies.admin,
                body: { subjectId },
            }
        );

    const csClass1Subject1 = await assignClassSubject(S.class1, S.subject1);
    const csClass1Subject2 = await assignClassSubject(S.class1, S.subject2);
    const csClass2Subject1 = await assignClassSubject(S.class2, S.subject1);
    const csClass1InactiveLink = await assignClassSubject(
        S.class1,
        S.subjectInactiveLink
    );

    check(
        "Fixture: active Class Subject assignments created",
        [
            csClass1Subject1,
            csClass1Subject2,
            csClass2Subject1,
            csClass1InactiveLink,
        ].every((response) => response.status === 201),
        `statuses ${[
            csClass1Subject1,
            csClass1Subject2,
            csClass2Subject1,
            csClass1InactiveLink,
        ]
            .map((response) => response.status)
            .join("/")}`
    );

    const inactiveClassSubjectId =
        csClass1InactiveLink.data?.data?.classSubjectId || null;

    if (inactiveClassSubjectId) {
        const deactivateClassSubject = await request(
            `/api/academics/class-subjects/${encodeURIComponent(
                inactiveClassSubjectId
            )}/status`,
            {
                method: "PATCH",
                cookie: S.cookies.admin,
                body: { status: "INACTIVE" },
            }
        );
        check(
            "Fixture: inactive Class Subject assignment prepared",
            deactivateClassSubject.status === 200,
            `status ${deactivateClassSubject.status}`
        );
    } else {
        check(
            "Fixture: inactive Class Subject assignment prepared",
            false,
            "missing classSubjectId"
        );
    }

    // ---- Temporary teacher profiles -------------------------------------
    S.teacher1 = `TCH-RTN-${STAMP}-1`;
    S.teacher1Name = `RTN Teacher One ${STAMP}`;
    S.teacher2 = `TCH-RTN-${STAMP}-2`;
    S.teacher2Name = `RTN Teacher Two ${STAMP}`;
    S.teacher3 = `TCH-RTN-${STAMP}-3`;
    S.teacher3Name = `RTN Teacher Inactive ${STAMP}`;
    S.teacher4 = `TCH-RTN-${STAMP}-4`;
    S.teacher4Name = `RTN Teacher Four ${STAMP}`;

    testTeacherIds.push(
        S.teacher1,
        S.teacher2,
        S.teacher3,
        S.teacher4
    );

    const teacherNow = new Date();
    await teachersColl.insertMany([
        {
            teacherId: S.teacher1,
            name: S.teacher1Name,
            accountStatus: "ACTIVE",
            assignedAssignments: [
                {
                    classId: S.class1,
                    sectionId: S.secA,
                    subjectIds: [S.subject1, S.subject2],
                },
                {
                    classId: S.class2,
                    sectionId: S.secC,
                    subjectIds: [S.subject1],
                },
            ],
            createdAt: teacherNow,
            updatedAt: teacherNow,
        },
        {
            teacherId: S.teacher2,
            name: S.teacher2Name,
            accountStatus: "ACTIVE",
            assignedAssignments: [
                {
                    classId: S.class1,
                    sectionId: S.secA,
                    subjectIds: [S.subject1, S.subject2],
                },
                {
                    classId: S.class1,
                    sectionId: S.secB,
                    subjectIds: [S.subject1, S.subject2],
                },
                {
                    classId: S.class2,
                    sectionId: S.secC,
                    subjectIds: [S.subject1],
                },
            ],
            createdAt: teacherNow,
            updatedAt: teacherNow,
        },
        {
            teacherId: S.teacher3,
            name: S.teacher3Name,
            accountStatus: "INACTIVE",
            assignedAssignments: [
                {
                    classId: S.class1,
                    sectionId: S.secA,
                    subjectIds: [S.subject1, S.subject2],
                },
            ],
            createdAt: teacherNow,
            updatedAt: teacherNow,
        },
        {
            teacherId: S.teacher4,
            name: S.teacher4Name,
            accountStatus: "ACTIVE",
            assignedAssignments: [
                {
                    classId: S.class1,
                    sectionId: S.secB,
                    subjectIds: [S.subject1, S.subject2],
                },
                {
                    classId: S.class2,
                    sectionId: S.secC,
                    subjectIds: [S.subject1],
                },
            ],
            createdAt: teacherNow,
            updatedAt: teacherNow,
        },
    ]);

    check(
        "Fixture: four temporary teacher profiles inserted",
        (await teachersColl.countDocuments({
            teacherId: { $in: testTeacherIds },
        })) === 4,
        testTeacherIds.join(", ")
    );

    // ---- Student profile linked to the temporary Student user ------------
    S.studentId = `STU-RTN-${STAMP}-1`;
    await studentsColl.insertOne({
        studentId: S.studentId,
        name: `RTN Test Student ${STAMP}`,
        userId: S.users.student,
        classId: S.class1,
        sectionId: S.secA,
        className: S.className1,
        sectionName: "A",
        rollNumber: "1",
        accountStatus: "ACTIVE",
        createdAt: new Date(),
        updatedAt: new Date(),
    });
    testStudentIds.push(S.studentId);

    check(
        "Fixture: temporary active student profile inserted",
        Boolean(
            await studentsColl.findOne({ studentId: S.studentId })
        ),
        S.studentId
    );
};

// ---------------------------------------------------------------------------
// Authorization and validation
// ---------------------------------------------------------------------------
const phaseAuthAndValidation = async () => {
    const noAuthList = await request("/api/routines");
    const noAuthMine = await request("/api/routines/my-routine");
    check(
        "Auth: unauthenticated routine endpoints return 401",
        noAuthList.status === 401 && noAuthMine.status === 401,
        `list=${noAuthList.status}, mine=${noAuthMine.status}`
    );

    const adminList = await request("/api/routines", {
        cookie: S.cookies.admin,
    });
    const teacherList = await request("/api/routines", {
        cookie: S.cookies.teacher,
    });
    const teacherMine = await request("/api/routines/my-routine", {
        cookie: S.cookies.teacher,
    });
    const parentList = await request("/api/routines", {
        cookie: S.cookies.parent,
    });
    const parentMine = await request("/api/routines/my-routine", {
        cookie: S.cookies.parent,
    });
    const coordinatorList = await request("/api/routines", {
        cookie: S.cookies.coordinator,
    });
    const coordinatorMine = await request("/api/routines/my-routine", {
        cookie: S.cookies.coordinator,
    });
    const studentList = await request("/api/routines", {
        cookie: S.cookies.student,
    });
    const studentMine = await request("/api/routines/my-routine", {
        cookie: S.cookies.student,
    });
    const teacherCreate = await request("/api/routines", {
        method: "POST",
        cookie: S.cookies.teacher,
        body: {},
    });
    const parentCreate = await request("/api/routines", {
        method: "POST",
        cookie: S.cookies.parent,
        body: {},
    });
    const coordinatorCreate = await request("/api/routines", {
        method: "POST",
        cookie: S.cookies.coordinator,
        body: {},
    });

    check(
        "Auth: Admin can list routines; non-Admin roles cannot access Admin CRUD",
        adminList.status === 200 &&
            teacherList.status === 403 &&
            parentList.status === 403 &&
            coordinatorList.status === 403 &&
            studentList.status === 403 &&
            teacherCreate.status === 403 &&
            parentCreate.status === 403 &&
            coordinatorCreate.status === 403,
        `admin=${adminList.status}, teacher=${teacherList.status}, parent=${parentList.status}, coordinator=${coordinatorList.status}, student=${studentList.status}, create=${teacherCreate.status}/${parentCreate.status}/${coordinatorCreate.status}`
    );

    check(
        "Auth: only Student can access /my-routine",
        teacherMine.status === 200 &&
            parentMine.status === 403 &&
            coordinatorMine.status === 403 &&
            studentMine.status === 200,
        `teacher=${teacherMine.status}, parent=${parentMine.status}, coordinator=${coordinatorMine.status}, student=${studentMine.status}`
    );

    S.routines = {};

    const baseRoutine = () => ({
        classId: S.class1,
        sectionId: S.secA,
        subjectId: S.subject1,
        teacherId: S.teacher1,
        day: "Saturday",
        startTime: "09:00",
        endTime: "10:00",
    });

    const createRoutine = async (body, key) => {
        const response = await request("/api/routines", {
            method: "POST",
            cookie: S.cookies.admin,
            body,
        });

        if (response.status === 201 && response.data?.data?.routineId) {
            testRoutineIds.push(response.data.data.routineId);
            if (key) S.routines[key] = response.data.data;
        }

        return response;
    };

    const r1 = await createRoutine(baseRoutine(), "r1");
    check(
        "Create: valid routine succeeds with canonical day and dayOrder",
        r1.status === 201 &&
            r1.data?.data?.day === "Saturday" &&
            r1.data?.data?.dayOrder === 1 &&
            r1.data?.data?.startTime === "09:00" &&
            r1.data?.data?.endTime === "10:00" &&
            r1.data?.data?.teacherId === S.teacher1 &&
            r1.data?.data?.teacherName === S.teacher1Name &&
            !Object.prototype.hasOwnProperty.call(
                r1.data?.data || {},
                "dayOfWeek"
            ),
        `status ${r1.status}, day=${r1.data?.data?.day}, teacher=${r1.data?.data?.teacherName}`
    );

    const storedR1 = S.routines.r1
        ? await classRoutinesColl.findOne({
              routineId: S.routines.r1.routineId,
          })
        : null;
    check(
        "Create: database stores day, resolved teacher fields and no dayOfWeek",
        storedR1?.day === "Saturday" &&
            storedR1?.teacherId === S.teacher1 &&
            storedR1?.teacherName === S.teacher1Name &&
            !Object.prototype.hasOwnProperty.call(storedR1, "dayOfWeek"),
        storedR1
            ? `day=${storedR1.day}, teacherId=${storedR1.teacherId}, teacherName=${storedR1.teacherName}`
            : "not stored"
    );

    const invalidWeekday = await createRoutine({
        ...baseRoutine(),
        day: "Friday",
        startTime: "11:00",
        endTime: "12:00",
    });
    const legacyPayload = await createRoutine({
        classId: S.class1,
        sectionId: S.secA,
        subjectId: S.subject1,
        teacherId: S.teacher1,
        dayOfWeek: "Saturday",
        startTime: "11:00",
        endTime: "12:00",
    });
    const invalidStartFormat = await createRoutine({
        ...baseRoutine(),
        startTime: "9:00",
    });
    const invalidEndFormat = await createRoutine({
        ...baseRoutine(),
        endTime: "24:00",
    });
    const equalTimes = await createRoutine({
        ...baseRoutine(),
        startTime: "10:00",
        endTime: "10:00",
    });
    const reversedTimes = await createRoutine({
        ...baseRoutine(),
        startTime: "10:00",
        endTime: "09:00",
    });
    const missingSubject = await createRoutine({
        ...baseRoutine(),
        subjectId: "",
    });
    const wrongSectionClass = await createRoutine({
        ...baseRoutine(),
        sectionId: S.secC,
    });
    const unknownClass = await createRoutine({
        ...baseRoutine(),
        classId: `CLS-RTN-MISSING-${STAMP}`,
    });
    const unknownSubject = await createRoutine({
        ...baseRoutine(),
        subjectId: `SUB-RTN-MISSING-${STAMP}`,
    });
    const inactiveSection = await createRoutine({
        ...baseRoutine(),
        sectionId: S.secInactive,
    });
    const inactiveSubject = await createRoutine({
        ...baseRoutine(),
        subjectId: S.subjectInactive,
    });

    check(
        "Validation: unsupported weekday and legacy dayOfWeek payload rejected (400)",
        invalidWeekday.status === 400 && legacyPayload.status === 400,
        `weekday=${invalidWeekday.status}, legacy=${legacyPayload.status}`
    );

    check(
        "Validation: invalid HH:MM and non-increasing times rejected (400)",
        invalidStartFormat.status === 400 &&
            invalidEndFormat.status === 400 &&
            equalTimes.status === 400 &&
            reversedTimes.status === 400,
        `statuses ${invalidStartFormat.status}/${invalidEndFormat.status}/${equalTimes.status}/${reversedTimes.status}`
    );

    check(
        "Validation: missing required and unknown references rejected",
        missingSubject.status === 400 &&
            unknownClass.status === 404 &&
            unknownSubject.status === 404,
        `missing=${missingSubject.status}, class=${unknownClass.status}, subject=${unknownSubject.status}`
    );

    check(
        "Validation: section-class relationship and inactive entities rejected (404)",
        wrongSectionClass.status === 404 &&
            inactiveSection.status === 404 &&
            inactiveSubject.status === 404,
        `wrongSection=${wrongSectionClass.status}, inactiveSection=${inactiveSection.status}, inactiveSubject=${inactiveSubject.status}`
    );
};

// ---------------------------------------------------------------------------
// Teacher assignment, Class Subject validation and teacher conflicts
// ---------------------------------------------------------------------------
const phaseTeacherAssignmentAndConflicts = async () => {
    const create = async (overrides = {}, key = null) => {
        const body = {
            classId: S.class1,
            sectionId: S.secA,
            subjectId: S.subject1,
            teacherId: S.teacher1,
            day: "Wednesday",
            startTime: "09:00",
            endTime: "10:00",
            ...overrides,
        };
        const response = await request("/api/routines", {
            method: "POST",
            cookie: S.cookies.admin,
            body,
        });

        if (response.status === 201 && response.data?.data?.routineId) {
            testRoutineIds.push(response.data.data.routineId);
            if (key) S.routines[key] = response.data.data;
        }

        return response;
    };

    const teacherAssigned = await create(
        { teacherName: "Untrusted Frontend Teacher" },
        "teacherAssigned"
    );
    const storedTeacherAssigned = S.routines.teacherAssigned
        ? await classRoutinesColl.findOne({
              routineId: S.routines.teacherAssigned.routineId,
          })
        : null;

    check(
        "Teacher: valid assignment succeeds and teacherName resolves from DB",
        teacherAssigned.status === 201 &&
            teacherAssigned.data?.data?.teacherId === S.teacher1 &&
            teacherAssigned.data?.data?.teacherName === S.teacher1Name &&
            storedTeacherAssigned?.teacherId === S.teacher1 &&
            storedTeacherAssigned?.teacherName === S.teacher1Name &&
            storedTeacherAssigned?.teacherName !==
                "Untrusted Frontend Teacher",
        `status=${teacherAssigned.status}, teacherId=${teacherAssigned.data?.data?.teacherId}, teacherName=${teacherAssigned.data?.data?.teacherName}`
    );

    const missingTeacherId = await create({
        teacherId: undefined,
        startTime: "10:00",
        endTime: "11:00",
    });
    const unknownTeacher = await create({
        teacherId: `TCH-RTN-MISSING-${STAMP}`,
        startTime: "10:00",
        endTime: "11:00",
    });
    const inactiveTeacher = await create({
        teacherId: S.teacher3,
        startTime: "10:00",
        endTime: "11:00",
    });
    const unassignedTeacher = await create({
        teacherId: S.teacher4,
        startTime: "10:00",
        endTime: "11:00",
    });

    check(
        "Teacher: missing and nonexistent teacher rejected (400/404)",
        missingTeacherId.status === 400 && unknownTeacher.status === 404,
        `missing=${missingTeacherId.status}, unknown=${unknownTeacher.status}`
    );

    check(
        "Teacher: inactive and class/section-unassigned teacher rejected (400)",
        inactiveTeacher.status === 400 &&
            unassignedTeacher.status === 400 &&
            inactiveTeacher.data?.message ===
                "Teacher account is not active." &&
            unassignedTeacher.data?.message ===
                "Teacher is not assigned to the selected class and section.",
        `inactive=${inactiveTeacher.status}, unassigned=${unassignedTeacher.status}`
    );

    const unassignedClassSubject = await create({
        subjectId: S.subjectUnassigned,
        startTime: "10:00",
        endTime: "11:00",
    });
    const inactiveClassSubject = await create({
        subjectId: S.subjectInactiveLink,
        startTime: "10:00",
        endTime: "11:00",
    });

    check(
        "Class Subject: active unassigned and inactive class-subject links rejected (400)",
        unassignedClassSubject.status === 400 &&
            inactiveClassSubject.status === 400 &&
            unassignedClassSubject.data?.message ===
                "Subject is not assigned to the selected class and section." &&
            inactiveClassSubject.data?.message ===
                "Subject is not assigned to the selected class and section.",
        `unassigned=${unassignedClassSubject.status}, inactiveLink=${inactiveClassSubject.status}`
    );

    const teacherOverlapOtherClass = await create({
        classId: S.class2,
        sectionId: S.secC,
        startTime: "09:30",
        endTime: "10:30",
    });
    check(
        "Conflict: same teacher same day overlapping time rejected across classes (409)",
        teacherOverlapOtherClass.status === 409 &&
            teacherOverlapOtherClass.data?.message ===
                "This teacher already has another routine during this time.",
        `status=${teacherOverlapOtherClass.status}, message=${teacherOverlapOtherClass.data?.message}`
    );

    const teacherOtherDay = await create(
        {
            day: "Thursday",
        },
        "teacherOtherDay"
    );
    const teacherAdjacent = await create(
        {
            startTime: "10:00",
            endTime: "11:00",
        },
        "teacherAdjacent"
    );
    check(
        "Teacher: same teacher different day and non-overlapping time allowed (201)",
        teacherOtherDay.status === 201 &&
            teacherAdjacent.status === 201 &&
            teacherOtherDay.data?.data?.teacherId === S.teacher1 &&
            teacherAdjacent.data?.data?.teacherId === S.teacher1,
        `otherDay=${teacherOtherDay.status}, adjacent=${teacherAdjacent.status}`
    );

    const teacherDifferent = await create(
        {
            classId: S.class2,
            sectionId: S.secC,
            teacherId: S.teacher4,
        },
        "teacherDifferent"
    );
    check(
        "Teacher: different teacher same day/time allowed (201)",
        teacherDifferent.status === 201 &&
            teacherDifferent.data?.data?.teacherId === S.teacher4 &&
            teacherDifferent.data?.data?.teacherName === S.teacher4Name,
        `status=${teacherDifferent.status}, teacher=${teacherDifferent.data?.data?.teacherId}`
    );

    const teacher2Wednesday = await create(
        {
            sectionId: S.secB,
            teacherId: S.teacher2,
            startTime: "10:30",
            endTime: "11:30",
        },
        "teacher2Wednesday"
    );
    check(
        "Fixture: teacher two Wednesday routine created",
        teacher2Wednesday.status === 201 &&
            teacher2Wednesday.data?.data?.teacherId === S.teacher2,
        `status=${teacher2Wednesday.status}, teacher=${teacher2Wednesday.data?.data?.teacherId}`
    );
};

// ---------------------------------------------------------------------------
// Conflict prevention, filters and sorting
// ---------------------------------------------------------------------------
const phaseConflictFiltersAndSorting = async () => {
    const create = async (overrides = {}, key = null) => {
        const body = {
            classId: S.class1,
            sectionId: S.secA,
            subjectId: S.subject1,
            teacherId: S.teacher1,
            day: "Saturday",
            startTime: "11:00",
            endTime: "12:00",
            ...overrides,
        };
        const response = await request("/api/routines", {
            method: "POST",
            cookie: S.cookies.admin,
            body,
        });

        if (response.status === 201 && response.data?.data?.routineId) {
            testRoutineIds.push(response.data.data.routineId);
            if (key) S.routines[key] = response.data.data;
        }

        return response;
    };

    const overlap = await create({
        startTime: "09:30",
        endTime: "10:30",
    });
    const exactDuplicate = await create({
        startTime: "09:00",
        endTime: "10:00",
    });
    const contained = await create({
        startTime: "09:15",
        endTime: "09:45",
    });

    check(
        "Conflict: overlapping/duplicate slots in same class-section-day return 409",
        overlap.status === 409 &&
            exactDuplicate.status === 409 &&
            contained.status === 409,
        `statuses ${overlap.status}/${exactDuplicate.status}/${contained.status}`
    );

    const after = await create(
        { startTime: "10:00", endTime: "11:00" },
        "after"
    );
    const before = await create(
        { startTime: "08:00", endTime: "09:00" },
        "before"
    );
    const otherSection = await create(
        {
            sectionId: S.secB,
            teacherId: S.teacher2,
            startTime: "09:00",
            endTime: "10:00",
        },
        "otherSection"
    );
    const otherDay = await create(
        {
            day: "Sunday",
            startTime: "09:00",
            endTime: "10:00",
        },
        "otherDay"
    );
    const otherClass = await create(
        {
            classId: S.class2,
            sectionId: S.secC,
            teacherId: S.teacher4,
            startTime: "09:00",
            endTime: "10:00",
        },
        "otherClass"
    );

    check(
        "Conflict: adjacent slots and other section/day/class are allowed (201)",
        [after, before, otherSection, otherDay, otherClass].every(
            (item) => item.status === 201
        ),
        `statuses ${[after, before, otherSection, otherDay, otherClass]
            .map((item) => item.status)
            .join("/")}`
    );

    const mondayLate = await create(
        {
            subjectId: S.subject2,
            day: "Monday",
            startTime: "10:00",
            endTime: "11:00",
        },
        "mondayLate"
    );
    const mondayEarly = await create(
        {
            day: "Monday",
            startTime: "08:00",
            endTime: "09:00",
        },
        "mondayEarly"
    );

    check(
        "Fixture: two Monday routines created for sorting checks",
        mondayLate.status === 201 && mondayEarly.status === 201,
        `statuses ${mondayLate.status}/${mondayEarly.status}`
    );

    const classSectionList = await request(
        `/api/routines?classId=${encodeURIComponent(S.class1)}&sectionId=${encodeURIComponent(S.secA)}`,
        { cookie: S.cookies.admin }
    );
    const listData = Array.isArray(classSectionList.data?.data)
        ? classSectionList.data.data
        : [];
    const sortedSignature = listData.map(
        (item) => `${item.dayOrder}:${item.day}:${item.startTime}:${item.routineId}`
    );
    const expectedSorted = [...listData].sort((a, b) => {
        if (a.dayOrder !== b.dayOrder) return a.dayOrder - b.dayOrder;
        return a.startTime.localeCompare(b.startTime);
    });
    const expectedSignature = expectedSorted.map(
        (item) => `${item.dayOrder}:${item.day}:${item.startTime}:${item.routineId}`
    );

    check(
        "Filters: classId + sectionId returns matching routines sorted by dayOrder/startTime",
        classSectionList.status === 200 &&
            listData.length > 0 &&
            listData.every(
                (item) =>
                    item.classId === S.class1 &&
                    item.sectionId === S.secA &&
                    item.day &&
                    item.teacherId &&
                    item.teacherName &&
                    !Object.prototype.hasOwnProperty.call(item, "dayOfWeek")
            ) &&
            JSON.stringify(sortedSignature) === JSON.stringify(expectedSignature),
        `count=${listData.length}, order=${sortedSignature.join(" | ")}`
    );

    const saturdayExpected = [
        S.routines.before,
        S.routines.r1,
        S.routines.after,
    ]
        .filter(Boolean)
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((item) => item.routineId)
        .join(",");
    const saturdayActual = listData
        .filter((item) => item.day === "Saturday")
        .map((item) => item.routineId)
        .join(",");

    check(
        "Sorting: same-day routines are sorted by ascending startTime",
        saturdayActual === saturdayExpected,
        `expected=${saturdayExpected}, actual=${saturdayActual}`
    );

    const mondayList = await request("/api/routines?day=Monday", {
        cookie: S.cookies.admin,
    });
    const mondayData = Array.isArray(mondayList.data?.data)
        ? mondayList.data.data
        : [];

    check(
        "Filters: day filter returns only that weekday in startTime order",
        mondayList.status === 200 &&
            mondayData.length === 2 &&
            mondayData.every((item) => item.day === "Monday") &&
            mondayData[0]?.routineId === S.routines.mondayEarly?.routineId &&
            mondayData[1]?.routineId === S.routines.mondayLate?.routineId,
        `count=${mondayData.length}`
    );

    const combinedFilter = await request(
        `/api/routines?classId=${encodeURIComponent(S.class1)}&sectionId=${encodeURIComponent(S.secB)}&day=Saturday`,
        { cookie: S.cookies.admin }
    );
    const combinedData = Array.isArray(combinedFilter.data?.data)
        ? combinedFilter.data.data
        : [];

    check(
        "Filters: combined classId + sectionId + day filter works",
        combinedFilter.status === 200 &&
            combinedData.length === 1 &&
            combinedData[0]?.routineId === S.routines.otherSection?.routineId,
        `status=${combinedFilter.status}, count=${combinedData.length}`
    );

    const invalidDay = await request("/api/routines?day=Friday", {
        cookie: S.cookies.admin,
    });
    const legacyFilter = await request("/api/routines?dayOfWeek=Saturday", {
        cookie: S.cookies.admin,
    });
    const emptyFilter = await request("/api/routines?classId=", {
        cookie: S.cookies.admin,
    });
    const unknownFilter = await request("/api/routines?teacherId=TCH-1", {
        cookie: S.cookies.admin,
    });
    const repeatedFilter = await request(
        "/api/routines?day=Saturday&day=Sunday",
        { cookie: S.cookies.admin }
    );
    const missingFilterResult = await request(
        `/api/routines?classId=CLS-RTN-MISSING-${STAMP}`,
        { cookie: S.cookies.admin }
    );

    check(
        "Filters: invalid, legacy, empty, unknown and repeated filters rejected (400)",
        invalidDay.status === 400 &&
            legacyFilter.status === 400 &&
            emptyFilter.status === 400 &&
            unknownFilter.status === 400 &&
            repeatedFilter.status === 400,
        `statuses ${invalidDay.status}/${legacyFilter.status}/${emptyFilter.status}/${unknownFilter.status}/${repeatedFilter.status}`
    );

    check(
        "Filters: valid filter with no matches returns empty array",
        missingFilterResult.status === 200 &&
            Array.isArray(missingFilterResult.data?.data) &&
            missingFilterResult.data.data.length === 0,
        `status=${missingFilterResult.status}`
    );
};

// ---------------------------------------------------------------------------
// Update, self-exclusion and delete
// ---------------------------------------------------------------------------
const phaseUpdateAndDelete = async () => {
    const { r1, after, mondayLate, before } = S.routines;

    const update = await request(
        `/api/routines/${encodeURIComponent(mondayLate.routineId)}`,
        {
            method: "PATCH",
            cookie: S.cookies.admin,
            body: {
                classId: mondayLate.classId,
                sectionId: mondayLate.sectionId,
                subjectId: S.subject2,
                teacherId: S.teacher1,
                day: "Sunday",
                startTime: "11:00",
                endTime: "12:00",
            },
        }
    );

    check(
        "Update: routine day/time changes persist with recalculated dayOrder and unchanged teacher",
        update.status === 200 &&
            update.data?.data?.day === "Sunday" &&
            update.data?.data?.dayOrder === 2 &&
            update.data?.data?.startTime === "11:00" &&
            update.data?.data?.endTime === "12:00" &&
            update.data?.data?.teacherId === S.teacher1 &&
            update.data?.data?.teacherName === S.teacher1Name &&
            !Object.prototype.hasOwnProperty.call(
                update.data?.data || {},
                "dayOfWeek"
            ),
        `status=${update.status}, day=${update.data?.data?.day}, teacher=${update.data?.data?.teacherName}`
    );

    const conflictingUpdate = await request(
        `/api/routines/${encodeURIComponent(r1.routineId)}`,
        {
            method: "PATCH",
            cookie: S.cookies.admin,
            body: {
                classId: r1.classId,
                sectionId: r1.sectionId,
                subjectId: r1.subjectId,
                teacherId: S.teacher1,
                day: "Saturday",
                startTime: "10:30",
                endTime: "11:30",
            },
        }
    );
    const r1AfterConflict = await request(
        `/api/routines/${encodeURIComponent(r1.routineId)}`,
        { cookie: S.cookies.admin }
    );

    check(
        "Update: overlap with another routine returns 409 and preserves original",
        conflictingUpdate.status === 409 &&
            r1AfterConflict.status === 200 &&
            r1AfterConflict.data?.data?.startTime === "09:00" &&
            r1AfterConflict.data?.data?.endTime === "10:00",
        `conflict=${conflictingUpdate.status}, original=${r1AfterConflict.data?.data?.startTime}-${r1AfterConflict.data?.data?.endTime}`
    );

    const selfUpdate = await request(
        `/api/routines/${encodeURIComponent(r1.routineId)}`,
        {
            method: "PATCH",
            cookie: S.cookies.admin,
            body: {
                classId: r1.classId,
                sectionId: r1.sectionId,
                subjectId: r1.subjectId,
                teacherId: S.teacher1,
                day: r1.day,
                startTime: r1.startTime,
                endTime: r1.endTime,
            },
        }
    );
    check(
        "Update: excluding the routine being edited avoids false class/teacher self-overlap",
        selfUpdate.status === 200 &&
            selfUpdate.data?.data?.teacherId === S.teacher1,
        `status=${selfUpdate.status}`
    );

    const legacyUpdate = await request(
        `/api/routines/${encodeURIComponent(r1.routineId)}`,
        {
            method: "PATCH",
            cookie: S.cookies.admin,
            body: {
                classId: r1.classId,
                sectionId: r1.sectionId,
                subjectId: r1.subjectId,
                teacherId: S.teacher1,
                dayOfWeek: "Sunday",
                startTime: "09:00",
                endTime: "10:00",
            },
        }
    );
    check(
        "Update: legacy dayOfWeek payload rejected (400)",
        legacyUpdate.status === 400,
        `status=${legacyUpdate.status}`
    );

    const deleteRes = await request(
        `/api/routines/${encodeURIComponent(before.routineId)}`,
        { method: "DELETE", cookie: S.cookies.admin }
    );
    const getDeleted = await request(
        `/api/routines/${encodeURIComponent(before.routineId)}`,
        { cookie: S.cookies.admin }
    );
    const deleteAgain = await request(
        `/api/routines/${encodeURIComponent(before.routineId)}`,
        { method: "DELETE", cookie: S.cookies.admin }
    );

    check(
        "Delete: routine removed and subsequent detail/delete return 404",
        deleteRes.status === 200 &&
            getDeleted.status === 404 &&
            deleteAgain.status === 404,
        `delete=${deleteRes.status}, get=${getDeleted.status}, again=${deleteAgain.status}`
    );

    // Keep a reference for the student test even though the fixture was deleted.
    S.routines.after = after;
};

// ---------------------------------------------------------------------------
// Teacher assignment updates and atomic failure behavior
// ---------------------------------------------------------------------------
const phaseTeacherUpdates = async () => {
    const patchRoutine = async (routineId, body) =>
        await request(`/api/routines/${encodeURIComponent(routineId)}`, {
            method: "PATCH",
            cookie: S.cookies.admin,
            body,
        });

    const { teacherAdjacent, teacherOtherDay, teacherDifferent } = S.routines;

    const updatedTeacher = await patchRoutine(teacherOtherDay.routineId, {
        classId: teacherOtherDay.classId,
        sectionId: teacherOtherDay.sectionId,
        subjectId: teacherOtherDay.subjectId,
        teacherId: S.teacher2,
        teacherName: "Untrusted Replacement Name",
        day: "Thursday",
        startTime: "09:00",
        endTime: "10:00",
    });
    const updatedTeacherStored = await classRoutinesColl.findOne({
        routineId: teacherOtherDay.routineId,
    });

    check(
        "Update: changing teacher succeeds and resolves the new teacherName from DB",
        updatedTeacher.status === 200 &&
            updatedTeacher.data?.data?.teacherId === S.teacher2 &&
            updatedTeacher.data?.data?.teacherName === S.teacher2Name &&
            updatedTeacherStored?.teacherId === S.teacher2 &&
            updatedTeacherStored?.teacherName === S.teacher2Name &&
            updatedTeacherStored?.teacherName !==
                "Untrusted Replacement Name",
        `status=${updatedTeacher.status}, teacherId=${updatedTeacher.data?.data?.teacherId}, teacherName=${updatedTeacher.data?.data?.teacherName}`
    );

    const inactiveTeacherUpdate = await patchRoutine(
        teacherAdjacent.routineId,
        {
            classId: S.class1,
            sectionId: S.secA,
            subjectId: S.subject1,
            teacherId: S.teacher3,
            day: "Wednesday",
            startTime: "12:00",
            endTime: "13:00",
        }
    );
    const unassignedTeacherUpdate = await patchRoutine(
        teacherAdjacent.routineId,
        {
            classId: S.class1,
            sectionId: S.secA,
            subjectId: S.subject1,
            teacherId: S.teacher4,
            day: "Wednesday",
            startTime: "12:00",
            endTime: "13:00",
        }
    );
    const invalidSubjectUpdate = await patchRoutine(
        teacherAdjacent.routineId,
        {
            classId: S.class1,
            sectionId: S.secA,
            subjectId: S.subjectUnassigned,
            teacherId: S.teacher1,
            day: "Wednesday",
            startTime: "12:00",
            endTime: "13:00",
        }
    );
    const teacherAdjacentAfterFailures = await request(
        `/api/routines/${encodeURIComponent(teacherAdjacent.routineId)}`,
        { cookie: S.cookies.admin }
    );

    check(
        "Update: invalid teacher/Class Subject changes return 400 and leave routine unchanged",
        inactiveTeacherUpdate.status === 400 &&
            unassignedTeacherUpdate.status === 400 &&
            invalidSubjectUpdate.status === 400 &&
            teacherAdjacentAfterFailures.status === 200 &&
            teacherAdjacentAfterFailures.data?.data?.teacherId ===
                S.teacher1 &&
            teacherAdjacentAfterFailures.data?.data?.teacherName ===
                S.teacher1Name &&
            teacherAdjacentAfterFailures.data?.data?.subjectId ===
                S.subject1 &&
            teacherAdjacentAfterFailures.data?.data?.day === "Wednesday" &&
            teacherAdjacentAfterFailures.data?.data?.startTime === "10:00" &&
            teacherAdjacentAfterFailures.data?.data?.endTime === "11:00",
        `statuses ${inactiveTeacherUpdate.status}/${unassignedTeacherUpdate.status}/${invalidSubjectUpdate.status}, original=${teacherAdjacentAfterFailures.data?.data?.teacherId}:${teacherAdjacentAfterFailures.data?.data?.startTime}-${teacherAdjacentAfterFailures.data?.data?.endTime}`
    );

    const teacherConflictUpdate = await patchRoutine(
        teacherDifferent.routineId,
        {
            classId: S.class2,
            sectionId: S.secC,
            subjectId: S.subject1,
            teacherId: S.teacher2,
            day: "Wednesday",
            startTime: "10:30",
            endTime: "11:30",
        }
    );
    const teacherDifferentAfterConflict = await request(
        `/api/routines/${encodeURIComponent(teacherDifferent.routineId)}`,
        { cookie: S.cookies.admin }
    );

    check(
        "Update: teacher conflict returns 409 and preserves original assignment",
        teacherConflictUpdate.status === 409 &&
            teacherConflictUpdate.data?.message ===
                "This teacher already has another routine during this time." &&
            teacherDifferentAfterConflict.status === 200 &&
            teacherDifferentAfterConflict.data?.data?.teacherId ===
                S.teacher4 &&
            teacherDifferentAfterConflict.data?.data?.teacherName ===
                S.teacher4Name &&
            teacherDifferentAfterConflict.data?.data?.startTime === "09:00" &&
            teacherDifferentAfterConflict.data?.data?.endTime === "10:00",
        `conflict=${teacherConflictUpdate.status}, original=${teacherDifferentAfterConflict.data?.data?.teacherId}:${teacherDifferentAfterConflict.data?.data?.startTime}-${teacherDifferentAfterConflict.data?.data?.endTime}`
    );
};

// ---------------------------------------------------------------------------
// Student routine endpoint
// ---------------------------------------------------------------------------
const phaseStudentRoutine = async () => {
    const adminExpected = await request(
        `/api/routines?classId=${encodeURIComponent(S.class1)}&sectionId=${encodeURIComponent(S.secA)}`,
        { cookie: S.cookies.admin }
    );
    const expectedList = Array.isArray(adminExpected.data?.data)
        ? adminExpected.data.data
        : [];

    const studentMine = await request("/api/routines/my-routine", {
        cookie: S.cookies.student,
    });
    const studentList = Array.isArray(studentMine.data?.data)
        ? studentMine.data.data
        : [];

    const expectedIds = expectedList.map((item) => item.routineId).join(",");
    const actualIds = studentList.map((item) => item.routineId).join(",");

    check(
        "Student: /my-routine returns only the student's class/section routines in sorted order",
        studentMine.status === 200 &&
            expectedList.length > 0 &&
            actualIds === expectedIds &&
            studentList.every(
                (item) =>
                    item.classId === S.class1 &&
                    item.sectionId === S.secA &&
                    typeof item.day === "string" &&
                    typeof item.teacherName === "string" &&
                    item.teacherName.length > 0 &&
                    !Object.prototype.hasOwnProperty.call(item, "dayOfWeek")
            ),
        `status=${studentMine.status}, count=${studentList.length}, ids=${actualIds}`
    );

    const r1 = studentList.find(
        (item) => item.routineId === S.routines.r1?.routineId
    );
    check(
        "Student: response includes standardized day, times, subjectName and teacherName",
        r1?.day === "Saturday" &&
            r1?.startTime === "09:00" &&
            r1?.endTime === "10:00" &&
            r1?.subjectName === S.subject1Name &&
            r1?.teacherId === S.teacher1 &&
            r1?.teacherName === S.teacher1Name,
        r1
            ? `day=${r1.day}, ${r1.startTime}-${r1.endTime}, subject=${r1.subjectName}, teacher=${r1.teacherName}`
            : "routine missing"
    );

    check(
        "Student: other section/class routines are excluded",
        !studentList.some(
            (item) =>
                item.routineId === S.routines.otherSection?.routineId ||
                item.routineId === S.routines.otherClass?.routineId
        ),
        `count=${studentList.length}`
    );
};

// ---------------------------------------------------------------------------
// Legacy weekday migration and idempotency
// ---------------------------------------------------------------------------
const phaseMigration = async () => {
    const {
        migrateRoutineWeekdayField,
        ensureRoutineIndexes,
        ROUTINE_WEEKDAYS,
    } = await import("../src/modules/routines/routine.model.js");

    check(
        "Migration: supported weekdays are Saturday through Thursday",
        JSON.stringify(ROUTINE_WEEKDAYS) ===
            JSON.stringify([
                "Saturday",
                "Sunday",
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
            ]),
        ROUTINE_WEEKDAYS.join(", ")
    );

    const fixedCreatedAt = new Date("2031-01-02T03:04:05.000Z");
    const fixedUpdatedAt = new Date("2031-01-02T03:04:06.000Z");
    const migrationClassId = `CLS-RTN-MIG-${STAMP}`;
    const migrationSectionId = `SEC-RTN-MIG-${STAMP}`;
    const migrationSubjectId = `SUB-RTN-MIG-${STAMP}`;
    const legacyId = `RTN-MIG-${STAMP}-LEGACY`;
    const bothId = `RTN-MIG-${STAMP}-BOTH`;
    const canonicalId = `RTN-MIG-${STAMP}-CANONICAL`;

    testRoutineIds.push(legacyId, bothId, canonicalId);

    await classRoutinesColl.insertMany([
        {
            routineId: legacyId,
            classId: migrationClassId,
            sectionId: migrationSectionId,
            subjectId: migrationSubjectId,
            dayOfWeek: "Sunday",
            dayOrder: 2,
            startTime: "08:00",
            endTime: "09:00",
            createdAt: fixedCreatedAt,
            updatedAt: fixedUpdatedAt,
            marker: `migration-${STAMP}`,
        },
        {
            routineId: bothId,
            classId: migrationClassId,
            sectionId: migrationSectionId,
            subjectId: migrationSubjectId,
            day: "Monday",
            dayOfWeek: "Monday",
            dayOrder: 3,
            startTime: "09:00",
            endTime: "10:00",
            createdAt: fixedCreatedAt,
            updatedAt: fixedUpdatedAt,
            marker: `migration-${STAMP}`,
        },
        {
            routineId: canonicalId,
            classId: migrationClassId,
            sectionId: migrationSectionId,
            subjectId: migrationSubjectId,
            day: "Tuesday",
            dayOrder: 4,
            startTime: "10:00",
            endTime: "11:00",
            createdAt: fixedCreatedAt,
            updatedAt: fixedUpdatedAt,
            marker: `migration-${STAMP}`,
        },
    ]);

    const firstRun = await migrateRoutineWeekdayField();
    const legacyDoc = await classRoutinesColl.findOne({ routineId: legacyId });
    const bothDoc = await classRoutinesColl.findOne({ routineId: bothId });
    const canonicalDoc = await classRoutinesColl.findOne({
        routineId: canonicalId,
    });

    check(
        "Migration: legacy-only dayOfWeek moves to day and removes dayOfWeek",
        firstRun.migratedLegacyOnly === 1 &&
            legacyDoc?.day === "Sunday" &&
            !Object.prototype.hasOwnProperty.call(legacyDoc, "dayOfWeek") &&
            legacyDoc?.routineId === legacyId &&
            legacyDoc?.classId === migrationClassId &&
            legacyDoc?.sectionId === migrationSectionId &&
            legacyDoc?.subjectId === migrationSubjectId &&
            legacyDoc?.dayOrder === 2 &&
            legacyDoc?.startTime === "08:00" &&
            legacyDoc?.endTime === "09:00" &&
            legacyDoc?.marker === `migration-${STAMP}` &&
            legacyDoc?.createdAt?.toISOString() ===
                fixedCreatedAt.toISOString() &&
            legacyDoc?.updatedAt?.toISOString() ===
                fixedUpdatedAt.toISOString(),
        JSON.stringify(firstRun)
    );

    check(
        "Migration: documents with both matching fields keep day and remove dayOfWeek",
        firstRun.normalizedBothFields === 1 &&
            bothDoc?.day === "Monday" &&
            !Object.prototype.hasOwnProperty.call(bothDoc, "dayOfWeek") &&
            bothDoc?.dayOrder === 3,
        JSON.stringify({
            normalized: firstRun.normalizedBothFields,
            day: bothDoc?.day,
            hasLegacy: Object.prototype.hasOwnProperty.call(
                bothDoc || {},
                "dayOfWeek"
            ),
        })
    );

    check(
        "Migration: canonical documents remain untouched",
        canonicalDoc?.day === "Tuesday" &&
            canonicalDoc?.dayOrder === 4 &&
            !Object.prototype.hasOwnProperty.call(canonicalDoc, "dayOfWeek"),
        `day=${canonicalDoc?.day}`
    );

    const migratedCount = await classRoutinesColl.countDocuments({
        classId: migrationClassId,
    });
    const secondRun = await migrateRoutineWeekdayField();

    check(
        "Migration: second run is idempotent and creates no duplicates",
        firstRun.totalUpdated === 2 &&
            secondRun.totalUpdated === 0 &&
            secondRun.migratedLegacyOnly === 0 &&
            secondRun.normalizedBothFields === 0 &&
            migratedCount === 3,
        `second=${JSON.stringify(secondRun)}, count=${migratedCount}`
    );

    const conflictId = `RTN-MIG-${STAMP}-CONFLICT`;
    testRoutineIds.push(conflictId);
    await classRoutinesColl.insertOne({
        routineId: conflictId,
        classId: migrationClassId,
        sectionId: migrationSectionId,
        subjectId: migrationSubjectId,
        day: "Wednesday",
        dayOfWeek: "Thursday",
        dayOrder: 5,
        startTime: "11:00",
        endTime: "12:00",
    });

    let conflictError = null;
    try {
        await migrateRoutineWeekdayField();
    } catch (error) {
        conflictError = error;
    }
    const conflictDoc = await classRoutinesColl.findOne({
        routineId: conflictId,
    });
    check(
        "Migration: conflicting day/dayOfWeek stops safely without data loss",
        Boolean(conflictError?.message?.includes("conflicting")) &&
            conflictDoc?.day === "Wednesday" &&
            conflictDoc?.dayOfWeek === "Thursday",
        conflictError?.message || "no error"
    );
    await classRoutinesColl.deleteOne({ routineId: conflictId });

    const indexResult = await ensureRoutineIndexes();
    const finalIndexes = await classRoutinesColl.indexes();
    const finalByName = (name) =>
        finalIndexes.find((index) => index.name === name);
    const sameKey = (index, key) =>
        Boolean(index) && JSON.stringify(index.key) === JSON.stringify(key);

    check(
        "Migration: index helper is idempotent and indexes use day",
        Array.isArray(indexResult.droppedLegacyIndexes) &&
            indexResult.droppedLegacyIndexes.length === 0 &&
            sameKey(finalByName("unique_routine_id"), { routineId: 1 }) &&
            finalByName("unique_routine_id")?.unique === true &&
            sameKey(finalByName("routine_by_class_section_day"), {
                classId: 1,
                sectionId: 1,
                day: 1,
            }) &&
            sameKey(finalByName("routine_by_class_section_day_time"), {
                classId: 1,
                sectionId: 1,
                day: 1,
                startTime: 1,
            }) &&
            sameKey(finalByName("routine_by_teacher_day_time"), {
                teacherId: 1,
                day: 1,
                startTime: 1,
                endTime: 1,
            }) &&
            finalByName("routine_by_teacher_day_time")?.unique !== true &&
            finalIndexes.every(
                (index) =>
                    !Object.prototype.hasOwnProperty.call(
                        index.key,
                        "dayOfWeek"
                    )
            ),
        finalIndexes.map((index) => index.name).join(", ")
    );
};

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
let exitCode = 0;

try {
    await phaseSetup();
    await phaseAuthAndValidation();
    await phaseTeacherAssignmentAndConflicts();
    await phaseConflictFiltersAndSorting();
    await phaseUpdateAndDelete();
    await phaseTeacherUpdates();
    await phaseStudentRoutine();
    await phaseMigration();
} catch (error) {
    exitCode = 1;
    check("Test run completed without crashing", false, error.message);
    console.error(error);
} finally {
    try {
        await cleanupAll();

        const leftoverRoutines = await classRoutinesColl.countDocuments({
            routineId: { $in: testRoutineIds },
        });
        const leftoverStudents = await studentsColl.countDocuments({
            studentId: { $in: testStudentIds },
        });
        const leftoverClasses = await classesColl.countDocuments({
            classId: { $in: testClassIds },
        });
        const leftoverSections = await sectionsColl.countDocuments({
            sectionId: { $in: testSectionIds },
        });
        const leftoverSubjects = await subjectsColl.countDocuments({
            subjectId: { $in: testSubjectIds },
        });
        const leftoverTeachers = await teachersColl.countDocuments({
            teacherId: { $in: testTeacherIds },
        });
        const leftoverUsers = await usersColl.countDocuments({
            _id: {
                $in: createdUserIds
                    .filter((id) => ObjectId.isValid(id))
                    .map((id) => new ObjectId(id)),
            },
        });

        check(
            "Cleanup: all test routines, academics, student, teachers and users removed",
            leftoverRoutines === 0 &&
                leftoverStudents === 0 &&
                leftoverClasses === 0 &&
                leftoverSections === 0 &&
                leftoverSubjects === 0 &&
                leftoverTeachers === 0 &&
                leftoverUsers === 0,
            `routines=${leftoverRoutines}, students=${leftoverStudents}, classes=${leftoverClasses}, sections=${leftoverSections}, subjects=${leftoverSubjects}, teachers=${leftoverTeachers}, users=${leftoverUsers}`
        );

        const finalRoutineCount = await classRoutinesColl.countDocuments({});
        const preservedDocs = await classRoutinesColl
            .find({ routineId: { $in: initialRoutineDocs.map((doc) => doc.routineId) } })
            .sort({ routineId: 1 })
            .toArray();
        const beforeSnapshot = initialRoutineDocs.map(normalizedInitialRoutine);
        const afterSnapshot = preservedDocs.map(normalizedInitialRoutine);

        check(
            "Cleanup: pre-existing routine count and documents are preserved",
            finalRoutineCount === initialRoutineCount &&
                JSON.stringify(beforeSnapshot) === JSON.stringify(afterSnapshot),
            `count ${initialRoutineCount}->${finalRoutineCount}, preserved=${preservedDocs.length}`
        );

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
            "Cleanup: class, section, subject, class-subject and routine counters restored",
            counterMismatches.length === 0,
            counterMismatches.join(", ") || "restored"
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
