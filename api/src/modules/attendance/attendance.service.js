import {
    getClassById,
    getClasses,
    getSectionById,
    getSections,
} from "../academics/academic.model.js";
import { getStudentForParent } from "../parents/parent.model.js";
import { assertParentCanAccessStudent } from "../parents/parent.service.js";
import { getStudentById, getStudentByUserId } from "../students/student.model.js";
import { getTeacherByUserId } from "../teachers/teacher.model.js";
import {
    notifyAttendanceCorrection,
    notifyAttendanceSubmitted,
} from "../notifications/notification.events.js";
import {
    ATTENDANCE_STATUS,
    deleteAttendanceByAttendanceIds,
    findAttendanceByAttendanceId,
    findAttendanceByClassSectionDate,
    findAttendanceConflict,
    findStudentDateAttendance,
    generateAttendanceId,
    getActiveStudentsByClassSection,
    getAttendanceBreakdown,
    getAttendanceFilterPairs,
    getAttendancePage,
    getAttendanceTotals,
    insertAttendanceRecords,
    updateAttendanceByAttendanceId,
} from "./attendance.model.js";

const VALID_STATUSES = Object.values(ATTENDANCE_STATUS);
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const fail = (message, status = 400) => {
    const error = new Error(message);
    error.status = status;
    throw error;
};

const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const readRequiredString = (value, message) => {
    if (typeof value !== "string" || !value.trim()) {
        fail(message, 400);
    }

    return value.trim();
};

const readOptionalQueryString = (query, field) => {
    const value = query?.[field];

    if (value === undefined) {
        return "";
    }

    if (typeof value !== "string") {
        fail(`Invalid ${field} filter.`, 400);
    }

    return value.trim();
};

const readClassSection = (values = {}) => {
    const classId = readRequiredString(
        values.classId,
        "classId and sectionId are required."
    );
    const sectionId = readRequiredString(
        values.sectionId,
        "classId and sectionId are required."
    );

    return { classId, sectionId };
};

const parseDate = (value, { required = true } = {}) => {
    if (
        value === undefined ||
        value === null ||
        (typeof value === "string" && !value.trim())
    ) {
        if (required) {
            fail("date is required.", 400);
        }

        return "";
    }

    if (typeof value !== "string") {
        fail("Invalid date. Use YYYY-MM-DD format.", 400);
    }

    const date = value.trim();

    if (!DATE_PATTERN.test(date)) {
        fail("Invalid date. Use YYYY-MM-DD format.", 400);
    }

    const [year, month, day] = date.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    if (
        parsed.getUTCFullYear() !== year ||
        parsed.getUTCMonth() !== month - 1 ||
        parsed.getUTCDate() !== day
    ) {
        fail("Invalid date. Use YYYY-MM-DD format.", 400);
    }

    return date;
};

const parsePagination = (query = {}) => {
    const rawPage = query?.page;
    const rawLimit = query?.limit;

    if (Array.isArray(rawPage) || Array.isArray(rawLimit)) {
        fail("Invalid pagination parameters.", 400);
    }

    const page =
        rawPage === undefined || rawPage === "" ? 1 : Number(rawPage);
    const limit =
        rawLimit === undefined || rawLimit === "" ? 20 : Number(rawLimit);

    if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {
        fail("Invalid pagination parameters.", 400);
    }

    return {
        page,
        limit,
        skip: (page - 1) * limit,
    };
};

const buildPagination = (total, page, limit) => ({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
});

const calculateAttendancePercentage = (presentDays, totalRecordedDays) => {
    if (!totalRecordedDays || totalRecordedDays <= 0) {
        return 0;
    }

    return Number(((presentDays / totalRecordedDays) * 100).toFixed(2));
};

const buildSummary = ({
    totalRecordedDays = 0,
    presentDays = 0,
    absentDays = 0,
} = {}) => ({
    totalRecordedDays,
    presentDays,
    absentDays,
    attendancePercentage: calculateAttendancePercentage(
        presentDays,
        totalRecordedDays
    ),
});

const summarizeRecords = (records = []) => {
    let presentDays = 0;
    let absentDays = 0;

    for (const record of records) {
        if (record.status === ATTENDANCE_STATUS.PRESENT) {
            presentDays += 1;
        } else if (record.status === ATTENDANCE_STATUS.ABSENT) {
            absentDays += 1;
        }
    }

    return buildSummary({
        totalRecordedDays: records.length,
        presentDays,
        absentDays,
    });
};

const parseStatus = (value, field = "status") => {
    if (typeof value !== "string") {
        fail(`${field} must be PRESENT or ABSENT.`, 400);
    }

    const status = value.trim();

    if (!VALID_STATUSES.includes(status)) {
        fail(`${field} must be PRESENT or ABSENT.`, 400);
    }

    return status;
};

const parseSubmissionRecords = (records) => {
    if (!Array.isArray(records) || records.length === 0) {
        fail("records must be a non-empty array.", 400);
    }

    const seenStudentIds = new Set();

    return records.map((record, index) => {
        if (
            !record ||
            typeof record !== "object" ||
            Array.isArray(record)
        ) {
            fail(`Invalid attendance record at position ${index + 1}.`, 400);
        }

        const studentId = readRequiredString(
            record.studentId,
            `studentId is required at position ${index + 1}.`
        );

        if (seenStudentIds.has(studentId)) {
            fail(`Duplicate studentId in attendance records: ${studentId}.`, 400);
        }

        seenStudentIds.add(studentId);

        return {
            studentId,
            status: parseStatus(
                record.status,
                `status at position ${index + 1}`
            ),
        };
    });
};

const toAttendanceStudent = (student) => ({
    studentId: student.studentId || "",
    name: student.name || "",
    image: student.image || "",
    classId: student.classId || "",
    className: student.className || "",
    sectionId: student.sectionId || "",
    sectionName: student.sectionName || "",
    rollNumber: student.rollNumber || "",
    academicYear: student.academicYear || "",
    accountStatus: student.accountStatus || "",
});

const buildAdminFilter = (query = {}) => {
    const date = parseDate(query.date, { required: false });
    const classId = readOptionalQueryString(query, "classId");
    const sectionId = readOptionalQueryString(query, "sectionId");
    const studentId = readOptionalQueryString(query, "studentId");
    const status = readOptionalQueryString(query, "status");
    const search = readOptionalQueryString(query, "search");

    if (status && !VALID_STATUSES.includes(status)) {
        fail("status must be PRESENT or ABSENT.", 400);
    }

    const filter = {};

    if (date) filter.date = date;
    if (classId) filter.classId = classId;
    if (sectionId) filter.sectionId = sectionId;
    if (studentId) filter.studentId = studentId;
    if (status) filter.status = status;

    if (search) {
        const escapedSearch = escapeRegex(search);

        filter.$or = [
            { studentName: { $regex: escapedSearch, $options: "i" } },
            { studentId: { $regex: escapedSearch, $options: "i" } },
            { attendanceId: { $regex: escapedSearch, $options: "i" } },
            { className: { $regex: escapedSearch, $options: "i" } },
            { sectionName: { $regex: escapedSearch, $options: "i" } },
        ];
    }

    return filter;
};

const buildSummaryFilter = (query = {}) => {
    const date = parseDate(query.date, { required: false });
    const classId = readOptionalQueryString(query, "classId");
    const sectionId = readOptionalQueryString(query, "sectionId");

    const filter = {};

    if (date) filter.date = date;
    if (classId) filter.classId = classId;
    if (sectionId) filter.sectionId = sectionId;

    return {
        filter,
        appliedFilters: {
            date: date || null,
            classId: classId || null,
            sectionId: sectionId || null,
        },
    };
};

const buildFilterOptions = (pairs = []) => {
    const classes = [];
    const sections = [];
    const seenClasses = new Set();
    const seenSections = new Set();

    for (const pair of pairs) {
        if (!pair?.classId && !pair?.sectionId) continue;

        if (pair.classId && !seenClasses.has(pair.classId)) {
            seenClasses.add(pair.classId);
            classes.push({
                classId: pair.classId,
                className: pair.className || pair.classId,
            });
        }

        if (pair.sectionId) {
            const sectionKey = `${pair.classId || ""}::${pair.sectionId}`;

            if (!seenSections.has(sectionKey)) {
                seenSections.add(sectionKey);
                sections.push({
                    classId: pair.classId || "",
                    sectionId: pair.sectionId,
                    sectionName: pair.sectionName || pair.sectionId,
                });
            }
        }
    }

    return { classes, sections };
};

const requireActiveTeacher = async (userId) => {
    const teacher = await getTeacherByUserId(userId);

    if (!teacher || teacher.accountStatus !== "ACTIVE") {
        fail("Active teacher profile not found.", 403);
    }

    return teacher;
};

const isAssignedToClassSection = (teacher, classId, sectionId) => {
    const assignments = Array.isArray(teacher?.assignedAssignments)
        ? teacher.assignedAssignments
        : [];

    return assignments.some(
        (assignment) =>
            assignment &&
            assignment.classId === classId &&
            assignment.sectionId === sectionId
    );
};

const assertTeacherAssignment = (teacher, classId, sectionId) => {
    if (!isAssignedToClassSection(teacher, classId, sectionId)) {
        fail("You are not assigned to this class and section.", 403);
    }
};

const getStudentAttendanceData = async (studentId, student, query = {}) => {
    const { page, limit, skip } = parsePagination(query);

    const [{ records, total }, totals] = await Promise.all([
        getAttendancePage({ studentId }, { skip, limit }),
        getAttendanceTotals({ studentId }),
    ]);

    return {
        data: {
            student: toAttendanceStudent(student),
            summary: buildSummary(totals),
            records,
        },
        pagination: buildPagination(total, page, limit),
    };
};

// ----- Admin -----

export const getAdminAttendanceList = async (query = {}) => {
    const { page, limit, skip } = parsePagination(query);
    const filter = buildAdminFilter(query);

    const [{ records, total }, pairs] = await Promise.all([
        getAttendancePage(filter, { skip, limit }),
        getAttendanceFilterPairs(),
    ]);

    return {
        data: {
            records,
            filters: buildFilterOptions(pairs),
        },
        pagination: buildPagination(total, page, limit),
    };
};

export const getAdminAttendanceSummary = async (query = {}) => {
    const { filter, appliedFilters } = buildSummaryFilter(query);
    const breakdownRows = await getAttendanceBreakdown(filter);

    const breakdown = breakdownRows.map((row) => ({
        ...row,
        attendancePercentage: calculateAttendancePercentage(
            row.presentDays,
            row.totalRecordedDays
        ),
    }));

    const totals = breakdown.reduce(
        (accumulator, row) => ({
            totalRecordedDays:
                accumulator.totalRecordedDays + row.totalRecordedDays,
            presentDays: accumulator.presentDays + row.presentDays,
            absentDays: accumulator.absentDays + row.absentDays,
        }),
        { totalRecordedDays: 0, presentDays: 0, absentDays: 0 }
    );

    return {
        filters: appliedFilters,
        summary: buildSummary(totals),
        breakdown,
    };
};

export const getAdminStudentAttendance = async (
    studentIdParam,
    query = {}
) => {
    const studentId = readRequiredString(
        studentIdParam,
        "Student ID is required."
    );

    const student = await getStudentById(studentId);

    if (!student) {
        fail("Student not found.", 404);
    }

    return await getStudentAttendanceData(studentId, student, query);
};

export const correctAdminAttendance = async (
    attendanceIdParam,
    body = {},
    actor = {}
) => {
    const attendanceId = readRequiredString(
        attendanceIdParam,
        "Attendance ID is required."
    );
    const status = parseStatus(body?.status);

    const existing = await findAttendanceByAttendanceId(attendanceId);

    if (!existing) {
        fail("Attendance record not found.", 404);
    }

    if (existing.status === status) {
        fail(`Attendance is already marked as ${status}.`, 400);
    }

    const updated = await updateAttendanceByAttendanceId(attendanceId, {
        status,
        correctedBy: actor.id || "",
        correctedByName: actor.name || actor.email || "",
        correctedAt: new Date(),
        previousStatus: existing.status,
    });

    if (!updated) {
        fail("Attendance record not found.", 404);
    }

    await notifyAttendanceCorrection(updated, existing.status);

    return updated;
};

// ----- Teacher -----

export const getTeacherAssignments = async (userId) => {
    const teacher = await requireActiveTeacher(userId);

    const [classes, sections] = await Promise.all([
        getClasses(),
        getSections(),
    ]);

    const classNames = new Map(
        classes.map((item) => [item.classId, item.name])
    );
    const sectionNames = new Map(
        sections.map((item) => [item.sectionId, item.name])
    );

    const seen = new Set();
    const assignments = [];

    for (const assignment of teacher.assignedAssignments || []) {
        if (!assignment?.classId || !assignment?.sectionId) continue;

        const key = `${assignment.classId}::${assignment.sectionId}`;

        if (seen.has(key)) continue;
        seen.add(key);

        assignments.push({
            classId: assignment.classId,
            className:
                classNames.get(assignment.classId) || assignment.classId,
            sectionId: assignment.sectionId,
            sectionName:
                sectionNames.get(assignment.sectionId) || assignment.sectionId,
        });
    }

    return {
        teacherId: teacher.teacherId,
        teacherName: teacher.name || "",
        assignments,
    };
};

export const getTeacherStudents = async (userId, query = {}) => {
    const { classId, sectionId } = readClassSection(query);
    const teacher = await requireActiveTeacher(userId);

    assertTeacherAssignment(teacher, classId, sectionId);

    const students = await getActiveStudentsByClassSection(classId, sectionId);

    return {
        classId,
        sectionId,
        students: students.map(toAttendanceStudent),
    };
};

export const getTeacherAttendanceForDate = async (userId, query = {}) => {
    const { classId, sectionId } = readClassSection(query);
    const date = parseDate(query.date);
    const teacher = await requireActiveTeacher(userId);

    assertTeacherAssignment(teacher, classId, sectionId);

    const records = await findAttendanceByClassSectionDate(
        classId,
        sectionId,
        date
    );

    return {
        classId,
        sectionId,
        date,
        submitted: records.length > 0,
        summary: summarizeRecords(records),
        records,
    };
};

export const submitTeacherAttendance = async (userId, body = {}) => {
    const payload =
        body && typeof body === "object" && !Array.isArray(body) ? body : {};

    const { classId, sectionId } = readClassSection(payload);
    const date = parseDate(payload.date);
    const submittedRecords = parseSubmissionRecords(payload.records);

    const teacher = await requireActiveTeacher(userId);

    assertTeacherAssignment(teacher, classId, sectionId);

    const submittedStudentIds = submittedRecords.map(
        (record) => record.studentId
    );

    const [
        existingForClass,
        existingForStudents,
        activeStudents,
        classData,
        sectionData,
    ] = await Promise.all([
        findAttendanceConflict(classId, sectionId, date),
        findStudentDateAttendance(submittedStudentIds, date),
        getActiveStudentsByClassSection(classId, sectionId),
        getClassById(classId),
        getSectionById(sectionId),
    ]);

    if (existingForClass) {
        fail(
            "Attendance for this class, section and date has already been submitted.",
            409
        );
    }

    if (existingForStudents) {
        fail(
            "Attendance for one or more students has already been submitted for this date.",
            409
        );
    }

    if (activeStudents.length === 0) {
        fail("No active students found for the selected class and section.", 400);
    }

    const activeStudentMap = new Map(
        activeStudents.map((student) => [student.studentId, student])
    );

    for (const record of submittedRecords) {
        if (!activeStudentMap.has(record.studentId)) {
            fail(
                "Every student must be an active student belonging to the selected class and section.",
                400
            );
        }
    }

    if (submittedRecords.length !== activeStudents.length) {
        fail(
            "Attendance must be submitted for every active student in the selected class and section.",
            400
        );
    }

    const className =
        classData?.name || activeStudents[0]?.className || classId;
    const sectionName =
        sectionData?.name || activeStudents[0]?.sectionName || sectionId;

    const attendanceIds = await Promise.all(
        submittedRecords.map(() => generateAttendanceId())
    );
    const now = new Date();

    const attendanceRecords = submittedRecords.map((record, index) => {
        const student = activeStudentMap.get(record.studentId);

        return {
            attendanceId: attendanceIds[index],
            studentId: student.studentId,
            studentName: student.name,
            classId,
            className,
            sectionId,
            sectionName,
            date,
            status: record.status,
            markedBy: teacher.teacherId,
            markedByName: teacher.name || "",
            createdAt: now,
            updatedAt: now,
        };
    });

    try {
        await insertAttendanceRecords(attendanceRecords);
    } catch (error) {
        try {
            await deleteAttendanceByAttendanceIds(attendanceIds, now);
        } catch (cleanupError) {
            console.error(
                "Attendance insertion cleanup error:",
                cleanupError.message
            );
        }

        if (error?.code === 11000) {
            fail(
                "Attendance for one or more students has already been submitted for this date.",
                409
            );
        }

        throw error;
    }

    await notifyAttendanceSubmitted(attendanceRecords);

    return {
        classId,
        className,
        sectionId,
        sectionName,
        date,
        totalRecordedDays: attendanceRecords.length,
        summary: summarizeRecords(attendanceRecords),
        records: attendanceRecords,
    };
};

export const updateTeacherAttendance = async (
    userId,
    attendanceIdParam,
    body = {}
) => {
    const attendanceId = readRequiredString(
        attendanceIdParam,
        "Attendance ID is required."
    );
    const status = parseStatus(body?.status);
    const teacher = await requireActiveTeacher(userId);

    const existing = await findAttendanceByAttendanceId(attendanceId);

    if (!existing) {
        fail("Attendance record not found.", 404);
    }

    assertTeacherAssignment(teacher, existing.classId, existing.sectionId);

    if (existing.markedBy !== teacher.teacherId) {
        fail("You do not have permission to update this attendance record.", 403);
    }

    if (existing.status === status) {
        fail(`Attendance is already marked as ${status}.`, 400);
    }

    const updated = await updateAttendanceByAttendanceId(attendanceId, {
        status,
        updatedBy: teacher.teacherId,
        updatedByName: teacher.name || "",
    });

    if (!updated) {
        fail("Attendance record not found.", 404);
    }

    await notifyAttendanceCorrection(updated, existing.status);

    return updated;
};

// ----- Student -----

export const getStudentOwnAttendance = async (userId, query = {}) => {
    const student = await getStudentByUserId(userId);

    if (!student) {
        fail("Student profile not found.", 404);
    }

    return await getStudentAttendanceData(
        student.studentId,
        student,
        query
    );
};

// ----- Parent -----

export const getParentChildAttendance = async (
    parentUserId,
    query = {}
) => {
    const studentId = readRequiredString(
        query?.studentId,
        "Student ID is required."
    );

    // Backend relationship check — the child must be linked to this parent.
    await assertParentCanAccessStudent(parentUserId, studentId);

    const student = await getStudentForParent(studentId);

    if (!student) {
        fail("Student not found.", 404);
    }

    return await getStudentAttendanceData(
        student.studentId,
        student,
        query
    );
};
