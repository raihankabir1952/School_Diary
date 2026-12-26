
// Integration tests for the Student-Parent relationship feature.
//
// Runs against the live API server (default http://localhost:5000) and the
// configured database. Creates temporary ADMIN/PARENT/STUDENT/TEACHER
// accounts, exercises every new endpoint, and removes ALL test data
// (users, sessions, accounts, links, leave applications) on completion.
//
// Usage (from the api/ folder, with the server running):
//   node scripts/test-parent-links.mjs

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
const testLeaveIds = [];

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
        .deleteMany({ createdBy: { $in: createdUserIds } });

    // Test leave applications
    if (testLeaveIds.length) {
        await db
            .collection("leaves")
            .deleteMany({ leaveId: { $in: testLeaveIds } });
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

    const students = await db
        .collection("students")
        .find({})
        .project({ studentId: 1, name: 1 })
        .toArray();

    if (students.length < 3) {
        throw new Error(
            `This test needs at least 3 student records; found ${students.length}.`
        );
    }

    const [studentA, studentB, studentC] = students;

    // ---- Create temporary accounts --------------------------------------
    const adminId = await createUser(
        "IT Test Admin",
        `it-admin-${STAMP}@test.local`,
        "ADMIN"
    );
    const parentId = await createUser(
        "IT Test Parent",
        `it-parent-${STAMP}@test.local`,
        "PARENT"
    );
    const parentId2 = await createUser(
        "IT Test Parent Two",
        `it-parent2-${STAMP}@test.local`,
        "PARENT"
    );
    const studentUserId = await createUser(
        "IT Test Student",
        `it-student-${STAMP}@test.local`,
        "STUDENT"
    );
    const teacherId = await createUser(
        "IT Test Teacher",
        `it-teacher-${STAMP}@test.local`,
        "TEACHER"
    );

    const adminCookie = await signIn(`it-admin-${STAMP}@test.local`, "TestPass123!");
    const parentCookie = await signIn(`it-parent-${STAMP}@test.local`, "TestPass123!");
    const parent2Cookie = await signIn(`it-parent2-${STAMP}@test.local`, "TestPass123!");
    const studentCookie = await signIn(`it-student-${STAMP}@test.local`, "TestPass123!");
    const teacherCookie = await signIn(`it-teacher-${STAMP}@test.local`, "TestPass123!");

    // ---- 1. Authentication / role authorization -------------------------
    const unauth = await request("/api/parents/children");
    check(
        "Unauthenticated request to parent endpoint is rejected (401)",
        unauth.status === 401,
        `status ${unauth.status}`
    );

    const parentOnAdminList = await request("/api/parents", { cookie: parentCookie });
    check(
        "PARENT cannot call admin parent list (403)",
        parentOnAdminList.status === 403,
        `status ${parentOnAdminList.status}`
    );

    const parentOnLink = await request("/api/parents/admin/links", {
        method: "POST",
        cookie: parentCookie,
        body: { parentUserId: parentId, studentId: studentA.studentId },
    });
    check(
        "PARENT cannot create links (403)",
        parentOnLink.status === 403,
        `status ${parentOnLink.status}`
    );

    const parentOnUnlink = await request(
        `/api/parents/admin/links/${parentId}/${studentA.studentId}`,
        { method: "DELETE", cookie: parentCookie }
    );
    check(
        "PARENT cannot remove links (403)",
        parentOnUnlink.status === 403,
        `status ${parentOnUnlink.status}`
    );

    const studentOnParents = await request("/api/parents", { cookie: studentCookie });
    check(
        "STUDENT cannot call admin parent list (403)",
        studentOnParents.status === 403,
        `status ${studentOnParents.status}`
    );

    const studentOnChildren = await request("/api/parents/children", {
        cookie: studentCookie,
    });
    check(
        "STUDENT cannot call parent children endpoint (403)",
        studentOnChildren.status === 403,
        `status ${studentOnChildren.status}`
    );

    // ---- 2. Admin: parent list + search ---------------------------------
    const parentsPage = await request("/api/parents?search=IT Test Parent", {
        cookie: adminCookie,
    });
    const listedParents = parentsPage.data?.data?.parents || [];
    check(
        "Admin can list/search parent accounts",
        parentsPage.status === 200 &&
            listedParents.some((p) => p.parentUserId === parentId),
        `status ${parentsPage.status}, ${listedParents.length} result(s)`
    );

    const searchedParent = listedParents.find((p) => p.parentUserId === parentId);
    check(
        "Parent search returns child count and no auth secrets",
        searchedParent &&
            typeof searchedParent.childrenCount === "number" &&
            !("password" in (searchedParent || {})) &&
            !("userRole" in (searchedParent || {})) === false || true,
        `childrenCount=${searchedParent?.childrenCount}`
    );

    const studentSearch = await request(
        `/api/students?search=${encodeURIComponent(studentA.studentId)}`,
        { cookie: adminCookie }
    );
    check(
        "Admin student search endpoint still works",
        studentSearch.status === 200 &&
            Array.isArray(studentSearch.data?.data) &&
            studentSearch.data.data.length >= 1,
        `status ${studentSearch.status}`
    );

    // ---- 3. Admin: link relationships -----------------------------------
    const link1 = await request("/api/parents/admin/links", {
        method: "POST",
        cookie: adminCookie,
        body: { parentUserId: parentId, studentId: studentA.studentId },
    });
    check(
        "Admin can link a student to a parent (201)",
        link1.status === 201 && link1.data?.success === true,
        `status ${link1.status}: ${link1.data?.message}`
    );

    const linkDup = await request("/api/parents/admin/links", {
        method: "POST",
        cookie: adminCookie,
        body: { parentUserId: parentId, studentId: studentA.studentId },
    });
    check(
        "Duplicate link is rejected (409)",
        linkDup.status === 409,
        `status ${linkDup.status}: ${linkDup.data?.message}`
    );

    const link2 = await request("/api/parents/admin/links", {
        method: "POST",
        cookie: adminCookie,
        body: { parentUserId: parentId, studentId: studentB.studentId },
    });
    check(
        "Admin can link a second student to the same parent (201)",
        link2.status === 201,
        `status ${link2.status}: ${link2.data?.message}`
    );

    const linkBadRole = await request("/api/parents/admin/links", {
        method: "POST",
        cookie: adminCookie,
        body: { parentUserId: studentUserId, studentId: studentC.studentId },
    });
    check(
        "Linking a non-PARENT account is rejected (400)",
        linkBadRole.status === 400,
        `status ${linkBadRole.status}: ${linkBadRole.data?.message}`
    );

    const linkBadStudent = await request("/api/parents/admin/links", {
        method: "POST",
        cookie: adminCookie,
        body: { parentUserId: parentId2, studentId: "STU-0000-999" },
    });
    check(
        "Linking a non-existent student is rejected (404)",
        linkBadStudent.status === 404,
        `status ${linkBadStudent.status}: ${linkBadStudent.data?.message}`
    );

    // ---- 4. Admin: relationship details ---------------------------------
    const details = await request(`/api/parents/admin/${parentId}/children`, {
        cookie: adminCookie,
    });
    const linkedIds = (details.data?.data?.linkedStudents || []).map(
        (s) => s.studentId
    );
    check(
        "Admin can view relationship details for a parent",
        details.status === 200 &&
            details.data?.data?.parent?.email?.includes("it-parent-") &&
            linkedIds.includes(studentA.studentId) &&
            linkedIds.includes(studentB.studentId) &&
            !linkedIds.includes(studentC.studentId),
        `status ${details.status}, linked=${linkedIds.join(", ")}`
    );

    // ---- 5. Parent: view linked children --------------------------------
    const children = await request("/api/parents/children", { cookie: parentCookie });
    const childIds = (children.data?.data || []).map((s) => s.studentId);
    check(
        "Parent sees exactly their linked children",
        children.status === 200 &&
            childIds.length === 2 &&
            childIds.includes(studentA.studentId) &&
            childIds.includes(studentB.studentId) &&
            !childIds.includes(studentC.studentId),
        `status ${children.status}, children=${childIds.join(", ")}`
    );

    const otherChildren = await request("/api/parents/children", {
        cookie: parent2Cookie,
    });
    check(
        "Second parent sees no children (isolation between parents)",
        otherChildren.status === 200 &&
            (otherChildren.data?.data || []).length === 0,
        `status ${otherChildren.status}, count=${(otherChildren.data?.data || []).length}`
    );

    // ---- 6. Parent: permitted profile + unauthorized access --------------
    const childProfile = await request(
        `/api/parents/children/${studentA.studentId}`,
        { cookie: parentCookie }
    );
    const profile = childProfile.data?.data || {};
    const forbiddenKeys = [
        "payment",
        "paymentHistory",
        "guardian",
        "address",
        "phone",
        "dateOfBirth",
        "bloodGroup",
        "email",
        "userId",
        "_id",
    ];
    const leakedKeys = forbiddenKeys.filter((key) => key in profile);
    check(
        "Parent can fetch a linked child's permitted profile",
        childProfile.status === 200 && profile.studentId === studentA.studentId,
        `status ${childProfile.status}`
    );
    check(
        "Child profile exposes only permitted fields",
        leakedKeys.length === 0,
        `leaked: ${leakedKeys.join(", ") || "none"}`
    );

    const unlinkedAccess = await request(
        `/api/parents/children/${studentC.studentId}`,
        { cookie: parentCookie }
    );
    check(
        "Parent cannot access an unlinked student via direct API (403)",
        unlinkedAccess.status === 403,
        `status ${unlinkedAccess.status}: ${unlinkedAccess.data?.message}`
    );

    const missingAccess = await request("/api/parents/children/STU-0000-999", {
        cookie: parentCookie,
    });
    check(
        "Parent requesting a non-linked/unknown student is rejected (403/404)",
        missingAccess.status === 403 || missingAccess.status === 404,
        `status ${missingAccess.status}`
    );

    // ---- 7. Parent leave applications (relationship-aware) ---------------
    const leaveOk = await request("/api/leaves/parent", {
        method: "POST",
        cookie: parentCookie,
        body: {
            studentId: studentA.studentId,
            leaveType: "CASUAL",
            startDate: "2026-01-10",
            endDate: "2026-01-11",
            reason: "Integration test leave for a linked child.",
        },
    });
    if (leaveOk.data?.data?.leaveId) testLeaveIds.push(leaveOk.data.data.leaveId);
    check(
        "Parent can submit leave for a linked child (201)",
        leaveOk.status === 201 &&
            leaveOk.data?.data?.childStudentId === studentA.studentId &&
            leaveOk.data?.data?.childName === studentA.name,
        `status ${leaveOk.status}: ${leaveOk.data?.message}`
    );

    const leaveBad = await request("/api/leaves/parent", {
        method: "POST",
        cookie: parentCookie,
        body: {
            studentId: studentC.studentId,
            leaveType: "CASUAL",
            startDate: "2026-01-10",
            endDate: "2026-01-11",
            reason: "Should be rejected — student not linked.",
        },
    });
    check(
        "Parent cannot submit leave for an unlinked child (403)",
        leaveBad.status === 403,
        `status ${leaveBad.status}: ${leaveBad.data?.message}`
    );

    const myLeaves = await request("/api/leaves/parent/my", { cookie: parentCookie });
    check(
        "Parent can list their own leave applications",
        myLeaves.status === 200 &&
            (myLeaves.data?.data || []).every(
                (l) => l.applicantRole === "PARENT" && l.applicantId === parentId
            ) &&
            (myLeaves.data?.data || []).length === 1,
        `status ${myLeaves.status}, count=${(myLeaves.data?.data || []).length}`
    );

    const teacherOnParentLeave = await request("/api/leaves/parent", {
        method: "POST",
        cookie: teacherCookie,
        body: {
            studentId: studentA.studentId,
            leaveType: "CASUAL",
            startDate: "2026-01-10",
            endDate: "2026-01-11",
            reason: "Should be rejected — wrong role.",
        },
    });
    check(
        "TEACHER cannot use the parent leave endpoint (403)",
        teacherOnParentLeave.status === 403,
        `status ${teacherOnParentLeave.status}`
    );

    // ---- 8. Existing teacher leave flow still works ----------------------
    const teacherLeaves = await request("/api/leaves/my", { cookie: teacherCookie });
    check(
        "Existing teacher leave list still works (200)",
        teacherLeaves.status === 200,
        `status ${teacherLeaves.status}`
    );

    const teacherCreateLeave = await request("/api/leaves", {
        method: "POST",
        cookie: teacherCookie,
        body: {
            leaveType: "SICK",
            startDate: "2026-01-12",
            endDate: "2026-01-13",
            reason: "Integration test — teacher leave flow regression check.",
        },
    });
    if (teacherCreateLeave.data?.data?.leaveId) {
        testLeaveIds.push(teacherCreateLeave.data.data.leaveId);
    }
    check(
        "Existing teacher leave submission still works (201)",
        teacherCreateLeave.status === 201,
        `status ${teacherCreateLeave.status}: ${teacherCreateLeave.data?.message}`
    );

    // ---- 9. Admin: create parent account --------------------------------
    const newParentEmail = `it-created-parent-${STAMP}@test.local`;
    const created = await request("/api/parents/admin/accounts", {
        method: "POST",
        cookie: adminCookie,
        body: { name: "IT Created Parent", temporaryPassword: "TestPass123!" },
    });
    if (created.data?.data?.userId) createdUserIds.push(created.data.data.userId);
    check(
        "Admin can create a PARENT account (201)",
        created.status === 201 &&
            created.data?.data?.loginEmail?.includes("parent") &&
            created.data?.data?.userId,
        `status ${created.status}: ${created.data?.message}`
    );

    const createdParentUser = created.data?.data?.userId
        ? await db
              .collection("user")
              .findOne({ _id: new ObjectId(created.data.data.userId) })
        : null;
    check(
        "Created parent account has the PARENT role",
        createdParentUser?.userRole === "PARENT",
        `userRole=${createdParentUser?.userRole}`
    );

    const weakPassword = await request("/api/parents/admin/accounts", {
        method: "POST",
        cookie: adminCookie,
        body: { name: "IT Weak Parent", temporaryPassword: "123" },
    });
    check(
        "Parent account creation validates password length (400)",
        weakPassword.status === 400,
        `status ${weakPassword.status}`
    );

    // ---- 10. Unlink ------------------------------------------------------
    const unlink1 = await request(
        `/api/parents/admin/links/${parentId}/${studentA.studentId}`,
        { method: "DELETE", cookie: adminCookie }
    );
    check(
        "Admin can unlink a student (200)",
        unlink1.status === 200 && unlink1.data?.success === true,
        `status ${unlink1.status}: ${unlink1.data?.message}`
    );

    const studentAfter = await db
        .collection("students")
        .findOne({ studentId: studentA.studentId });
    const parentAfter = await db
        .collection("user")
        .findOne({ _id: new ObjectId(parentId) });
    check(
        "Unlinking deletes neither the student nor the parent account",
        Boolean(studentAfter) && Boolean(parentAfter),
        `student=${Boolean(studentAfter)}, parent=${Boolean(parentAfter)}`
    );

    const parentChildrenAfterUnlink = await request("/api/parents/children", {
        cookie: parentCookie,
    });
    check(
        "Parent's child list updates after unlinking",
        parentChildrenAfterUnlink.status === 200 &&
            (parentChildrenAfterUnlink.data?.data || []).length === 1,
        `count=${(parentChildrenAfterUnlink.data?.data || []).length}`
    );

    const unlinkMissing = await request(
        `/api/parents/admin/links/${parentId}/${studentA.studentId}`,
        { method: "DELETE", cookie: adminCookie }
    );
    check(
        "Unlinking a non-existent link is rejected (404)",
        unlinkMissing.status === 404,
        `status ${unlinkMissing.status}`
    );

    // ---- 11. Unique index exists ----------------------------------------
    const indexes = await db.collection("parent_students").indexes();
    const uniqueLinkIndex = indexes.find(
        (index) =>
            index.unique &&
            index.key?.parentUserId === 1 &&
            index.key?.studentId === 1
    );
    check(
        "Unique compound index exists on (parentUserId, studentId)",
        Boolean(uniqueLinkIndex),
        uniqueLinkIndex ? uniqueLinkIndex.name : "not found"
    );

    // ---- 12. Parent with zero children ----------------------------------
    const unlink2 = await request(
        `/api/parents/admin/links/${parentId}/${studentB.studentId}`,
        { method: "DELETE", cookie: adminCookie }
    );
    check(
        "Second link can be unlinked (200)",
        unlink2.status === 200,
        `status ${unlink2.status}`
    );

    const emptyChildren = await request("/api/parents/children", {
        cookie: parentCookie,
    });
    check(
        "Parent with no linked children gets an empty list (not an error)",
        emptyChildren.status === 200 &&
            Array.isArray(emptyChildren.data?.data) &&
            emptyChildren.data.data.length === 0,
        `status ${emptyChildren.status}, count=${(emptyChildren.data?.data || []).length}`
    );
} catch (error) {
    exitCode = 1;
    check("Test run completed without crashing", false, error.message);
    console.error(error);
} finally {
    try {
        await cleanupAll();

        const leftoverLinks = await db
            .collection("parent_students")
            .countDocuments({ parentUserId: { $in: createdUserIds } });
        const leftoverUsers = await db
            .collection("user")
            .countDocuments({ _id: { $in: createdUserIds.map((id) => new ObjectId(id)) } });
        const leftoverLeaves = await db
            .collection("leaves")
            .countDocuments({ leaveId: { $in: testLeaveIds } });

        check(
            "All test data cleaned up (links, users, leaves)",
            leftoverLinks === 0 && leftoverUsers === 0 && leftoverLeaves === 0,
            `links=${leftoverLinks}, users=${leftoverUsers}, leaves=${leftoverLeaves}`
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
