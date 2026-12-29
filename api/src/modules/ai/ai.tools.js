// AI Assistant tool registry.
// Every tool has a strict JSON schema (additionalProperties: false), a fixed
// server-side handler, and returns `{ toolResult, blocks }`. The AI can never
// pass raw MongoDB queries: only these validated arguments reach the helpers.

import {
    getStudentOverviewData,
    searchStudentsForAI,
    getStudentForAI,
    getPaymentOverviewData,
    getDueStudentsForAI,
    getPaymentTrendFromHistory,
    getRecentPaymentsFromHistory,
    getTotalStudentCount,
    getStudentCountByClass,
} from "../students/student.model.js";

import {
    getAttendanceTotals,
    getAttendanceBreakdown,
    getAttendanceDailyTrend,
    getLowAttendanceStudents,
} from "../attendance/attendance.model.js";

import {
    getAcademicYears,
    getClasses,
    getSections,
    getSubjects,
    getAllClassSubjects,
    getClassById,
    getSectionById,
    getSubjectById,
} from "../academics/academic.model.js";

import {
    getTeacherOverviewData,
    searchTeachersForAI,
} from "../teachers/teacher.model.js";

import { getPublishedNotices } from "../notices/notice.service.js";
import { searchNoticesForAI } from "../notices/notice.model.js";

import {
    getRoutines,
    searchRoutinesForAI,
    ROUTINE_WEEKDAYS,
} from "../routines/routine.model.js";

import {
    getExams,
    getExamById,
    getExamTypes,
    getExamSubjectConfigs,
    getExamMarks,
    getGradingConfig,
    getStudentsForClassSection,
    getResultSummary,
} from "../exams/exam.model.js";

import { calculateStudentResult } from "../exams/result.service.js";

import {
    getPaymentTrendFromOnlinePayments,
    getRecentOnlinePaymentsForAI,
    getUnmatchedOnlinePaymentTotal,
} from "../payments/payment.model.js";

import {
    buildMetricsBlock,
    buildTableBlock,
    buildChartBlock,
    buildInsightListBlock,
    buildSearchResultsBlock,
    buildReportBlock,
    sanitizeReport,
} from "./ai.blocks.js";

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

const DHAKA_TIME_ZONE = "Asia/Dhaka";
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DATE_RANGE_DAYS = 366;

class ToolValidationError extends Error {}

const round2 = (value) => {
    const number = Number(value);
    if (!Number.isFinite(number)) return 0;
    return Math.round(number * 100) / 100;
};

const roundPercent = (part, total) => {
    if (!total || total <= 0) return 0;
    return round2((part / total) * 100);
};

const escapeRegex = (value) =>
    String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatDate = (value) => {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toISOString().slice(0, 10);
};

const getDhakaToday = () =>
    new Intl.DateTimeFormat("en-CA", {
        timeZone: DHAKA_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());

const getDhakaWeekday = () =>
    new Intl.DateTimeFormat("en-US", {
        timeZone: DHAKA_TIME_ZONE,
        weekday: "long",
    }).format(new Date());

const addDays = (dateString, days) => {
    const date = new Date(`${dateString}T00:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
};

const addMonths = (monthString, delta) => {
    const [year, month] = monthString.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1 + delta, 1));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(
        2,
        "0"
    )}`;
};

const validateDate = (value, field) => {
    if (value === undefined || value === null || value === "") return null;

    if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
        throw new ToolValidationError(`${field} must use YYYY-MM-DD format.`);
    }

    const parsed = new Date(`${value}T00:00:00.000Z`);

    if (
        Number.isNaN(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== value
    ) {
        throw new ToolValidationError(`${field} is not a valid calendar date.`);
    }

    return value;
};

const validateDateRange = (dateFrom, dateTo, maxDays = MAX_DATE_RANGE_DAYS) => {
    const from = validateDate(dateFrom, "dateFrom");
    const to = validateDate(dateTo, "dateTo");

    if (from && to) {
        if (from > to) {
            throw new ToolValidationError(
                "dateFrom must be on or before dateTo."
            );
        }

        const diffDays = Math.round(
            (Date.parse(`${to}T00:00:00.000Z`) -
                Date.parse(`${from}T00:00:00.000Z`)) /
                86400000
        );

        if (diffDays > maxDays) {
            throw new ToolValidationError(
                `Date range cannot exceed ${maxDays} days.`
            );
        }
    }

    return { from, to };
};

const buildStudentScope = (args = {}) => ({
    classId: args.classId || null,
    className: args.className || null,
    sectionId: args.sectionId || null,
    sectionName: args.sectionName || null,
});

const buildAttendanceMatch = (args, exactDate = null) => {
    const match = {};
    const range = {};

    if (exactDate) {
        match.date = exactDate;
    } else {
        if (args.dateFrom) range.$gte = args.dateFrom;
        if (args.dateTo) range.$lte = args.dateTo;
        if (Object.keys(range).length > 0) match.date = range;
    }

    if (args.classId) match.classId = args.classId;
    if (args.className) {
        match.className = {
            $regex: `^${escapeRegex(args.className)}$`,
            $options: "i",
        };
    }
    if (args.sectionId) match.sectionId = args.sectionId;
    if (args.sectionName) {
        match.sectionName = {
            $regex: `^${escapeRegex(args.sectionName)}$`,
            $options: "i",
        };
    }

    return match;
};

const buildAttendanceOverview = async (args = {}) => {
    const today = getDhakaToday();
    const exactDate = validateDate(args.date, "date");
    const { from, to } = validateDateRange(args.dateFrom, args.dateTo);

    if (exactDate && (from || to)) {
        throw new ToolValidationError(
            "Provide either date or dateFrom/dateTo, not both."
        );
    }

    const selectedDate = exactDate || (!from && !to ? today : null);
    const match = buildAttendanceMatch(args, selectedDate);

    const [totals, rawBreakdown] = await Promise.all([
        getAttendanceTotals(match),
        getAttendanceBreakdown(match),
    ]);

    const breakdown = rawBreakdown.slice(0, 50).map((row) => ({
        classId: row.classId || null,
        className: row.className || row.classId || "Unassigned",
        sectionId: row.sectionId || null,
        sectionName: row.sectionName || row.sectionId || "Unassigned",
        totalRecordedDays: row.totalRecordedDays || 0,
        presentDays: row.presentDays || 0,
        absentDays: row.absentDays || 0,
        attendancePercentage: roundPercent(
            row.presentDays || 0,
            row.totalRecordedDays || 0
        ),
    }));

    const totalRecorded = totals.totalRecordedDays || 0;
    const presentCount = totals.presentDays || 0;
    const absentCount = totals.absentDays || 0;

    return {
        filters: {
            date: selectedDate,
            dateFrom: selectedDate ? null : from,
            dateTo: selectedDate ? null : to,
            ...buildStudentScope(args),
        },
        totalRecorded,
        presentCount,
        absentCount,
        attendancePercentage: roundPercent(presentCount, totalRecorded),
        breakdown,
    };
};

const buildPaymentOverview = async (args = {}) => {
    const filters = buildStudentScope(args);
    const hasScope = Boolean(
        filters.classId ||
            filters.className ||
            filters.sectionId ||
            filters.sectionName
    );

    const [overview, unmatched] = await Promise.all([
        getPaymentOverviewData(filters),
        hasScope
            ? Promise.resolve({ amount: 0, count: 0 })
            : getUnmatchedOnlinePaymentTotal(),
    ]);

    const additionalOnlineCollected = round2(unmatched.amount || 0);
    const totalCollected = round2(
        (overview.totalCollected || 0) + additionalOnlineCollected
    );
    const totalExpectedFees = round2(overview.totalFee || 0);
    const totalDue = round2(Math.max(totalExpectedFees - totalCollected, 0));

    return {
        filters,
        totalStudents: overview.totalStudents || 0,
        totalExpectedFees,
        totalCollected,
        totalDue,
        collectionPercentage: roundPercent(totalCollected, totalExpectedFees),
        paidStudentCount: overview.paidStudents || 0,
        partiallyPaidStudentCount: overview.partialStudents || 0,
        unpaidStudentCount: overview.unpaidStudents || 0,
        additionalOnlineCollected,
        additionalOnlineTransactions: unmatched.count || 0,
    };
};

const mergePaymentTrends = (historyRows, onlineRows) => {
    const monthMap = new Map();

    for (const row of historyRows) {
        if (!row.month) continue;
        const entry = monthMap.get(row.month) || {
            month: row.month,
            amount: 0,
            transactions: 0,
        };
        entry.amount += row.amount || 0;
        entry.transactions += row.count || 0;
        monthMap.set(row.month, entry);
    }

    for (const row of onlineRows) {
        if (!row.month) continue;
        const entry = monthMap.get(row.month) || {
            month: row.month,
            amount: 0,
            transactions: 0,
        };
        entry.amount += row.amount || 0;
        entry.transactions += row.count || 0;
        monthMap.set(row.month, entry);
    }

    return [...monthMap.values()]
        .map((entry) => ({
            month: entry.month,
            amount: round2(entry.amount),
            transactions: entry.transactions,
        }))
        .sort((a, b) => a.month.localeCompare(b.month));
};

const mergeRecentPayments = (historyRows, onlineRows, limit) => {
    const combined = [...historyRows, ...onlineRows];

    return combined
        .map((row) => ({
            studentId: row.studentId || "",
            studentName: row.studentName || "",
            className: row.className || "",
            sectionName: row.sectionName || "",
            amount: round2(row.amount || 0),
            paymentDate: row.paymentDate || null,
            paymentMethod: row.paymentMethod || "UNKNOWN",
            feeType: row.feeType || "School Fee",
            receiptNumber: row.receiptNumber || null,
            reference:
                row.receiptNumber ||
                (row.transactionId
                    ? `TXN-${String(row.transactionId).slice(-6)}`
                    : null),
            source:
                row.source === "online_payments"
                    ? "Online Payment"
                    : "Student Payment History",
        }))
        .sort((a, b) => {
            const aTime = a.paymentDate
                ? new Date(a.paymentDate).getTime()
                : 0;
            const bTime = b.paymentDate
                ? new Date(b.paymentDate).getTime()
                : 0;
            return bTime - aTime;
        })
        .slice(0, limit)
        .map((row) => ({
            ...row,
            paymentDate: formatDate(row.paymentDate),
        }));
};

const collectCombinationResult = async (exam, combination) => {
    const classId = combination.classId;
    const sectionId = combination.sectionId;

    const [summary, configs, students] = await Promise.all([
        getResultSummary(exam.examId, classId, sectionId),
        getExamSubjectConfigs(exam.examId, classId, sectionId),
        getStudentsForClassSection(
            classId,
            sectionId,
            combination.className,
            combination.sectionName
        ),
    ]);

    const resultStatus = summary?.status || "PENDING";
    let grades = summary?.gradingSnapshot?.grades || null;
    let gradingSource = grades ? "finalized_snapshot" : "none";

    if (!grades) {
        const gradingConfig = await getGradingConfig(exam.academicYearId);
        grades = gradingConfig?.grades || null;
        if (grades) gradingSource = "grading_configuration";
    }

    let rows = [];
    let source = "computed";
    let incompleteStudents = 0;

    if (
        Array.isArray(summary?.studentResults) &&
        summary.studentResults.length > 0
    ) {
        rows = summary.studentResults;
        source = "finalized_snapshot";
    } else if (configs.length > 0 && students.length > 0 && grades?.length) {
        const marks = await getExamMarks({
            examId: exam.examId,
            classId,
            sectionId,
        });
        const markMap = new Map(
            marks.map((mark) => [
                `${mark.subjectId}_${mark.studentId}`,
                mark,
            ])
        );

        for (const student of students) {
            const complete = configs.every((config) => {
                const mark = markMap.get(
                    `${config.subjectId}_${student.studentId}`
                );
                return mark && Number.isFinite(Number(mark.obtainedMarks));
            });

            if (!complete) {
                incompleteStudents += 1;
                continue;
            }

            const subjects = configs.map((config) => ({
                subjectId: config.subjectId,
                subjectName: config.subjectName,
                fullMarks: config.fullMarks,
                passMarks: config.passMarks,
                obtainedMarks: Number(
                    markMap.get(`${config.subjectId}_${student.studentId}`)
                        .obtainedMarks
                ),
            }));

            const calculated = calculateStudentResult(subjects, grades);

            rows.push({
                studentId: student.studentId,
                name: student.name,
                rollNumber: student.rollNumber || "",
                ...calculated,
            });
        }
    } else {
        source = "unavailable";
    }

    return {
        classId,
        className: combination.className || classId,
        sectionId,
        sectionName: combination.sectionName || sectionId,
        resultStatus,
        source,
        gradingSource,
        totalStudents: students.length || rows.length || 0,
        incompleteStudents,
        configuredSubjects: configs.length,
        rows,
    };
};

const summarizeExamResults = async (args = {}) => {
    let exam = null;

    if (args.examId) {
        exam = await getExamById(args.examId);
        if (!exam) {
            throw new ToolValidationError("Exam not found.");
        }
    } else {
        const exams = await getExams({});
        exam = exams[0] || null;
    }

    if (!exam) {
        return {
            available: false,
            exam: null,
            message: "No exams found in the school database.",
        };
    }

    const allCombinations = Array.isArray(exam.classSections)
        ? exam.classSections
        : [];

    if (args.sectionId && !args.classId) {
        throw new ToolValidationError(
            "classId is required when sectionId is provided."
        );
    }

    if (args.classId && !args.sectionId) {
        throw new ToolValidationError(
            "sectionId is required when classId is provided."
        );
    }

    let selected = allCombinations;

    if (args.classId && args.sectionId) {
        selected = allCombinations.filter(
            (item) =>
                item.classId === args.classId &&
                item.sectionId === args.sectionId
        );

        if (selected.length === 0) {
            throw new ToolValidationError(
                "This class and section combination is not part of the exam."
            );
        }
    }

    const cappedCombinations = selected.slice(0, 6);
    const combinationResults = await Promise.all(
        cappedCombinations.map((combination) =>
            collectCombinationResult(exam, combination)
        )
    );

    let evaluatedStudents = 0;
    let passCount = 0;
    let failCount = 0;
    let incompleteStudents = 0;
    let totalStudents = 0;
    const gradeCounts = new Map();
    const gpaCounts = new Map();
    const subjectTotals = new Map();
    const performers = [];

    for (const combination of combinationResults) {
        totalStudents += combination.totalStudents;
        incompleteStudents += combination.incompleteStudents;

        for (const row of combination.rows) {
            evaluatedStudents += 1;

            if (row.status === "PASS") passCount += 1;
            else failCount += 1;

            const grade = row.overallGrade || "-";
            gradeCounts.set(grade, (gradeCounts.get(grade) || 0) + 1);

            const gpaKey = round2(row.gpa ?? 0);
            gpaCounts.set(gpaKey, (gpaCounts.get(gpaKey) || 0) + 1);

            performers.push({
                studentId: row.studentId,
                name: row.name,
                rollNumber: row.rollNumber || "",
                className: combination.className,
                sectionName: combination.sectionName,
                gpa: gpaKey,
                grade,
                percentage: round2(row.overallPercentage ?? 0),
                status: row.status,
            });

            for (const subject of row.subjects || []) {
                const key = subject.subjectId || subject.subjectName;
                const entry = subjectTotals.get(key) || {
                    subjectId: subject.subjectId,
                    subjectName: subject.subjectName || subject.subjectId,
                    totalObtained: 0,
                    totalFull: 0,
                    studentCount: 0,
                    passCount: 0,
                };
                entry.totalObtained += Number(subject.obtainedMarks) || 0;
                entry.totalFull += Number(subject.fullMarks) || 0;
                entry.studentCount += 1;
                if (subject.status === "PASS") entry.passCount += 1;
                subjectTotals.set(key, entry);
            }
        }
    }

    const subjectAverages = [...subjectTotals.values()]
        .map((entry) => ({
            subjectId: entry.subjectId,
            subjectName: entry.subjectName,
            averagePercentage: roundPercent(
                entry.totalObtained,
                entry.totalFull
            ),
            averageMarks: entry.studentCount
                ? round2(entry.totalObtained / entry.studentCount)
                : 0,
            studentCount: entry.studentCount,
            passPercentage: roundPercent(entry.passCount, entry.studentCount),
        }))
        .sort((a, b) => a.averagePercentage - b.averagePercentage);

    const topPerformers = performers
        .sort(
            (a, b) =>
                b.percentage - a.percentage ||
                b.gpa - a.gpa ||
                a.name.localeCompare(b.name)
        )
        .slice(0, 5);

    const combinationSummaries = combinationResults.map((combination) => {
        const passed = combination.rows.filter(
            (row) => row.status === "PASS"
        ).length;
        const failed = combination.rows.length - passed;
        const evaluated = combination.rows.length;
        return {
            classId: combination.classId,
            className: combination.className,
            sectionId: combination.sectionId,
            sectionName: combination.sectionName,
            resultStatus: combination.resultStatus,
            source: combination.source,
            totalStudents: combination.totalStudents,
            evaluatedStudents: evaluated,
            incompleteStudents: combination.incompleteStudents,
            passCount: passed,
            failCount: failed,
            passPercentage: roundPercent(passed, evaluated),
        };
    });

    const available = evaluatedStudents > 0;

    return {
        available,
        exam: {
            examId: exam.examId,
            name: exam.name,
            examTypeName: exam.examTypeName || null,
            academicYearName: exam.academicYearName || null,
            status: exam.status || null,
        },
        filters: {
            classId: args.classId || null,
            sectionId: args.sectionId || null,
        },
        totalCombinations: selected.length,
        includedCombinations: cappedCombinations.length,
        totalStudents,
        evaluatedStudents,
        incompleteStudents,
        passCount,
        failCount,
        passPercentage: roundPercent(passCount, evaluatedStudents),
        gradeDistribution: [...gradeCounts.entries()]
            .map(([grade, count]) => ({ grade, count }))
            .sort((a, b) => a.grade.localeCompare(b.grade)),
        gpaDistribution: [...gpaCounts.entries()]
            .map(([gpa, count]) => ({ gpa, count }))
            .sort((a, b) => b.gpa - a.gpa),
        topPerformers,
        subjectAverages,
        combinations: combinationSummaries,
        message: available
            ? null
            : "No complete exam results are available for the selected exam/filters.",
    };
};

const buildPublishedNoticesResult = async () => {
    const notices = await getPublishedNotices();
    const safeNotices = notices.slice(0, 50).map((notice) => ({
        noticeId: notice.noticeId,
        title: notice.title,
        description: notice.description,
        category: notice.category,
        priority: notice.priority,
        expiryDate: notice.expiryDate || null,
        createdAt: notice.createdAt || null,
    }));

    return {
        toolResult: {
            success: true,
            totalNotices: notices.length,
            notices: safeNotices,
        },
        blocks: [
            buildTableBlock(
                "Published Notices",
                [
                    { key: "title", label: "Title" },
                    { key: "category", label: "Category" },
                    { key: "priority", label: "Priority" },
                    { key: "expiryDate", label: "Expiry Date" },
                ],
                safeNotices.map((notice) => ({
                    title: notice.title,
                    category: notice.category,
                    priority: notice.priority,
                    expiryDate: notice.expiryDate || "No expiry",
                })),
                "No active published notices."
            ),
        ],
    };
};

// ---------------------------------------------------------------------------
// Tool handlers
// ---------------------------------------------------------------------------

const handleGetStudentOverview = async (args = {}) => {
    const data = await getStudentOverviewData(buildStudentScope(args));

    const toolResult = {
        success: true,
        totalStudents: data.totalStudents,
        activeStudents: data.activeStudents,
        inactiveStudents: data.inactiveStudents,
        otherStatusStudents: data.otherStatusStudents,
        classDistribution: data.classDistribution.slice(0, 50),
        sectionDistribution: data.sectionDistribution.slice(0, 50),
        recentAdmissions: data.recentAdmissions.map((student) => ({
            studentId: student.studentId,
            name: student.name,
            className: student.className,
            sectionName: student.sectionName,
            admissionDate: formatDate(student.admissionDate),
        })),
        genderBreakdown: data.genderBreakdown,
    };

    const blocks = [
        buildMetricsBlock("Student Overview", [
            { label: "Total Students", value: data.totalStudents },
            { label: "Active Students", value: data.activeStudents },
            { label: "Inactive Students", value: data.inactiveStudents },
        ]),
    ];

    if (data.classDistribution.length > 0) {
        blocks.push(
            buildChartBlock({
                chartType: "bar",
                title: "Class-wise Student Distribution",
                labels: data.classDistribution.slice(0, 20).map((row) => row.className || "Unassigned"),
                series: [
                    {
                        name: "Students",
                        values: data.classDistribution
                            .slice(0, 20)
                            .map((row) => row.totalStudents || 0),
                    },
                ],
            })
        );

        blocks.push(
            buildTableBlock(
                "Class-wise Distribution",
                [
                    { key: "className", label: "Class" },
                    { key: "totalStudents", label: "Students" },
                ],
                data.classDistribution.map((row) => ({
                    className: row.className || "Unassigned",
                    totalStudents: row.totalStudents || 0,
                }))
            )
        );
    }

    if (data.genderBreakdown.length > 0) {
        blocks.push(
            buildChartBlock({
                chartType: "donut",
                title: "Gender Breakdown",
                labels: data.genderBreakdown.map((row) => row.gender),
                series: [
                    {
                        name: "Students",
                        values: data.genderBreakdown.map((row) => row.count || 0),
                    },
                ],
            })
        );
    }

    blocks.push(
        buildTableBlock(
            "Recent Admissions",
            [
                { key: "name", label: "Student" },
                { key: "studentId", label: "Student ID" },
                { key: "className", label: "Class" },
                { key: "sectionName", label: "Section" },
                { key: "admissionDate", label: "Admission Date" },
            ],
            toolResult.recentAdmissions.map((student) => ({
                ...student,
                admissionDate: student.admissionDate || "N/A",
            })),
            "No recent admissions found."
        )
    );

    return { toolResult, blocks };
};

const handleSearchStudents = async (args = {}) => {
    const query = String(args.query || "").trim();
    const limit = args.limit || 8;
    const students = await searchStudentsForAI(query, limit);

    const mapped = students.map((student) => ({
        studentId: student.studentId,
        name: student.name,
        className: student.className || "",
        sectionName: student.sectionName || "",
        rollNumber: student.rollNumber || "",
        accountStatus: student.accountStatus || "UNKNOWN",
    }));

    const toolResult = {
        success: true,
        query,
        totalReturned: mapped.length,
        students: mapped,
    };

    return {
        toolResult,
        blocks: [
            buildTableBlock(
                `Student Search Results — "${query}"`,
                [
                    { key: "name", label: "Student" },
                    { key: "studentId", label: "Student ID" },
                    { key: "className", label: "Class" },
                    { key: "sectionName", label: "Section" },
                    { key: "accountStatus", label: "Status" },
                ],
                mapped.map((student) => ({
                    ...student,
                    className: student.className || "N/A",
                    sectionName: student.sectionName || "N/A",
                })),
                "No students matched your search."
            ),
        ],
    };
};

const handleGetStudentInsights = async (args = {}) => {
    const student = await getStudentForAI(args.studentId);

    if (!student) {
        return {
            toolResult: {
                success: false,
                error: "Student not found.",
            },
            blocks: [],
        };
    }

    const attendanceTotals = await getAttendanceTotals({
        studentId: student.studentId,
    });

    const attendance = {
        totalRecordedDays: attendanceTotals.totalRecordedDays || 0,
        presentDays: attendanceTotals.presentDays || 0,
        absentDays: attendanceTotals.absentDays || 0,
        attendancePercentage: roundPercent(
            attendanceTotals.presentDays || 0,
            attendanceTotals.totalRecordedDays || 0
        ),
    };

    const payment = {
        totalFee: round2(student.payment?.totalFee ?? 0),
        paidAmount: round2(student.payment?.paidAmount ?? 0),
        dueAmount: round2(student.payment?.dueAmount ?? 0),
        paymentStatus: student.payment?.paymentStatus || "UNKNOWN",
    };

    const guardian = args.includeGuardian
        ? {
              name: student.guardian?.name || "",
              relationship: student.guardian?.relationship || "",
              phone: student.guardian?.phone || "",
              address: student.guardian?.address || "",
          }
        : null;

    const toolResult = {
        success: true,
        student: {
            studentId: student.studentId,
            name: student.name,
            className: student.className || "",
            sectionName: student.sectionName || "",
            rollNumber: student.rollNumber || "",
            academicYear: student.academicYear || null,
            accountStatus: student.accountStatus || "UNKNOWN",
            gender: student.gender || null,
            admissionDate: formatDate(student.admissionDate),
        },
        guardian,
        payment,
        attendance,
    };

    const blocks = [
        buildMetricsBlock("Student Profile", [
            { label: "Student", value: student.name },
            { label: "Student ID", value: student.studentId },
            {
                label: "Class & Section",
                value: `${student.className || "N/A"} · ${
                    student.sectionName || "N/A"
                }`,
            },
            { label: "Status", value: student.accountStatus || "UNKNOWN" },
            { label: "Roll Number", value: student.rollNumber || "N/A" },
        ]),
        buildMetricsBlock("Payment Summary", [
            { label: "Total Fee", value: payment.totalFee },
            { label: "Paid", value: payment.paidAmount },
            { label: "Due", value: payment.dueAmount },
            { label: "Payment Status", value: payment.paymentStatus },
        ]),
        buildMetricsBlock("Attendance Summary", [
            {
                label: "Attendance %",
                value: `${attendance.attendancePercentage}%`,
            },
            { label: "Present Days", value: attendance.presentDays },
            { label: "Absent Days", value: attendance.absentDays },
            { label: "Recorded Days", value: attendance.totalRecordedDays },
        ]),
    ];

    if (guardian) {
        blocks.push(
            buildTableBlock(
                "Guardian Information",
                [
                    { key: "field", label: "Field" },
                    { key: "value", label: "Value" },
                ],
                [
                    { field: "Name", value: guardian.name || "N/A" },
                    {
                        field: "Relationship",
                        value: guardian.relationship || "N/A",
                    },
                    { field: "Phone", value: guardian.phone || "N/A" },
                    { field: "Address", value: guardian.address || "N/A" },
                ]
            )
        );
    }

    return { toolResult, blocks };
};

const handleGetAttendanceOverview = async (args = {}) => {
    const overview = await buildAttendanceOverview(args);
    const toolResult = { success: true, ...overview };

    const blocks = [
        buildMetricsBlock("Attendance Overview", [
            { label: "Total Recorded", value: overview.totalRecorded },
            { label: "Present", value: overview.presentCount },
            { label: "Absent", value: overview.absentCount },
            {
                label: "Attendance %",
                value: `${overview.attendancePercentage}%`,
            },
        ]),
    ];

    if (overview.totalRecorded > 0) {
        blocks.push(
            buildChartBlock({
                chartType: "donut",
                title: "Present vs Absent",
                labels: ["Present", "Absent"],
                series: [
                    {
                        name: "Records",
                        values: [overview.presentCount, overview.absentCount],
                    },
                ],
            })
        );
    }

    blocks.push(
        buildTableBlock(
            "Class / Section Breakdown",
            [
                { key: "className", label: "Class" },
                { key: "sectionName", label: "Section" },
                { key: "totalRecordedDays", label: "Recorded" },
                { key: "presentDays", label: "Present" },
                { key: "absentDays", label: "Absent" },
                { key: "attendancePercentage", label: "Attendance %" },
            ],
            overview.breakdown.map((row) => ({
                ...row,
                attendancePercentage: `${row.attendancePercentage}%`,
            })),
            "No attendance records found for this selection."
        )
    );

    return { toolResult, blocks };
};

const handleGetAttendanceTrend = async (args = {}) => {
    const today = getDhakaToday();
    let dateFrom = args.dateFrom;
    let dateTo = args.dateTo;

    if (!dateFrom && !dateTo) {
        dateFrom = addDays(today, -29);
        dateTo = today;
    } else if (dateFrom && !dateTo) {
        dateTo = dateFrom > today ? dateFrom : today;
    } else if (!dateFrom && dateTo) {
        dateFrom = addDays(dateTo, -29);
    }

    const { from, to } = validateDateRange(dateFrom, dateTo);

    if (from > to) {
        throw new ToolValidationError("dateFrom must be on or before dateTo.");
    }

    const maxDays = Math.min(Math.max(args.maxDays || 30, 7), 60);
    const match = buildAttendanceMatch({ ...args, dateFrom: from, dateTo: to });
    const rows = await getAttendanceDailyTrend(match, maxDays);

    const days = rows.map((row) => ({
        date: row.date,
        totalRecorded: row.totalRecorded || 0,
        presentCount: row.present || 0,
        absentCount: row.absent || 0,
        attendancePercentage:
            row.totalRecorded > 0
                ? roundPercent(row.present || 0, row.totalRecorded)
                : 0,
    }));

    const totalRecorded = days.reduce(
        (sum, day) => sum + day.totalRecorded,
        0
    );
    const totalPresent = days.reduce((sum, day) => sum + day.presentCount, 0);
    const totalAbsent = days.reduce((sum, day) => sum + day.absentCount, 0);

    const toolResult = {
        success: true,
        dateFrom: from,
        dateTo: to,
        totalDays: days.length,
        totalRecorded,
        presentCount: totalPresent,
        absentCount: totalAbsent,
        attendancePercentage: roundPercent(totalPresent, totalRecorded),
        days,
    };

    const blocks = [
        buildMetricsBlock("Attendance Trend Summary", [
            { label: "Days with Records", value: days.length },
            { label: "Total Recorded", value: totalRecorded },
            { label: "Present", value: totalPresent },
            { label: "Absent", value: totalAbsent },
            {
                label: "Attendance %",
                value: `${toolResult.attendancePercentage}%`,
            },
        ]),
    ];

    if (days.length > 0) {
        blocks.push(
            buildChartBlock({
                chartType: "line",
                title: "Daily Attendance Trend",
                description: `${from} to ${to}`,
                labels: days.map((day) => day.date),
                series: [
                    {
                        name: "Attendance %",
                        values: days.map((day) => day.attendancePercentage),
                    },
                ],
                valueSuffix: "%",
            })
        );

        blocks.push(
            buildChartBlock({
                chartType: "bar",
                title: "Present vs Absent by Day",
                labels: days.map((day) => day.date),
                series: [
                    {
                        name: "Present",
                        values: days.map((day) => day.presentCount),
                    },
                    {
                        name: "Absent",
                        values: days.map((day) => day.absentCount),
                    },
                ],
            })
        );
    }

    return { toolResult, blocks };
};

const handleGetLowAttendanceStudents = async (args = {}) => {
    const { from, to } = validateDateRange(args.dateFrom, args.dateTo);
    const threshold = args.threshold ?? 75;
    const minDays = args.minDays ?? 5;
    const limit = args.limit ?? 10;

    const rows = await getLowAttendanceStudents({
        ...buildStudentScope(args),
        dateFrom: from,
        dateTo: to,
        threshold,
        minDays,
        limit,
    });

    const students = rows.slice(0, limit).map((row) => ({
        studentId: row.studentId,
        studentName: row.studentName || "",
        className: row.className || "",
        sectionName: row.sectionName || "",
        totalRecordedDays: row.totalRecordedDays || 0,
        presentDays: row.presentDays || 0,
        absentDays: row.absentDays || 0,
        attendancePercentage: round2(row.attendancePercentage || 0),
    }));

    const toolResult = {
        success: true,
        filters: {
            ...buildStudentScope(args),
            dateFrom: from,
            dateTo: to,
            threshold,
            minDays,
            limit,
        },
        totalReturned: students.length,
        students,
    };

    return {
        toolResult,
        blocks: [
            buildMetricsBlock("Low Attendance Criteria", [
                {
                    label: "Attendance Threshold",
                    value: `${threshold}%`,
                },
                { label: "Minimum Recorded Days", value: minDays },
                { label: "Students Found (shown)", value: students.length },
            ]),
            buildTableBlock(
                "Low Attendance Students",
                [
                    { key: "studentName", label: "Student" },
                    { key: "studentId", label: "Student ID" },
                    { key: "className", label: "Class" },
                    { key: "sectionName", label: "Section" },
                    { key: "totalRecordedDays", label: "Recorded Days" },
                    { key: "presentDays", label: "Present" },
                    { key: "absentDays", label: "Absent" },
                    { key: "attendancePercentage", label: "Attendance %" },
                ],
                students.map((student) => ({
                    ...student,
                    className: student.className || "N/A",
                    sectionName: student.sectionName || "N/A",
                    attendancePercentage: `${student.attendancePercentage}%`,
                })),
                "No students matched the low attendance criteria."
            ),
        ],
    };
};

const handleGetPaymentOverview = async (args = {}) => {
    const overview = await buildPaymentOverview(args);
    const toolResult = { success: true, ...overview };

    const blocks = [
        buildMetricsBlock("Payment Overview", [
            { label: "Total Expected Fees", value: overview.totalExpectedFees },
            { label: "Total Collected", value: overview.totalCollected },
            { label: "Total Due", value: overview.totalDue },
            {
                label: "Collection %",
                value: `${overview.collectionPercentage}%`,
            },
            { label: "Paid Students", value: overview.paidStudentCount },
            {
                label: "Partially Paid",
                value: overview.partiallyPaidStudentCount,
            },
            { label: "Unpaid Students", value: overview.unpaidStudentCount },
        ]),
    ];

    if (overview.totalStudents > 0) {
        blocks.push(
            buildChartBlock({
                chartType: "donut",
                title: "Payment Status Distribution",
                labels: ["Paid", "Partially Paid", "Unpaid"],
                series: [
                    {
                        name: "Students",
                        values: [
                            overview.paidStudentCount,
                            overview.partiallyPaidStudentCount,
                            overview.unpaidStudentCount,
                        ],
                    },
                ],
            })
        );
    }

    return { toolResult, blocks };
};

const handleGetPaymentTrend = async (args = {}) => {
    const today = getDhakaToday();
    const anchorMonth = (args.dateTo || today).slice(0, 7);
    const dateFrom = args.dateFrom || `${addMonths(anchorMonth, -11)}-01`;
    const dateTo = args.dateTo || today;
    const { from, to } = validateDateRange(dateFrom, dateTo);

    const rangeStart = new Date(`${from}T00:00:00.000Z`);
    const rangeEnd = new Date(`${to}T23:59:59.999Z`);

    const [historyRows, onlineRows] = await Promise.all([
        getPaymentTrendFromHistory(rangeStart, rangeEnd),
        getPaymentTrendFromOnlinePayments(rangeStart, rangeEnd),
    ]);

    const monthlyTrend = mergePaymentTrends(historyRows, onlineRows);
    const totalCollected = round2(
        monthlyTrend.reduce((sum, row) => sum + row.amount, 0)
    );
    const totalTransactions = monthlyTrend.reduce(
        (sum, row) => sum + row.transactions,
        0
    );

    const toolResult = {
        success: true,
        dateFrom: from,
        dateTo: to,
        totalCollected,
        totalTransactions,
        monthlyTrend,
    };

    const blocks = [
        buildMetricsBlock("Payment Collection Trend", [
            { label: "Period", value: `${from} to ${to}` },
            { label: "Total Collected", value: totalCollected },
            { label: "Transactions", value: totalTransactions },
            { label: "Months with Collections", value: monthlyTrend.length },
        ]),
    ];

    if (monthlyTrend.length > 0) {
        blocks.push(
            buildChartBlock({
                chartType: "bar",
                title: "Monthly Fee Collection",
                description: `${from} to ${to}`,
                labels: monthlyTrend.map((row) => row.month),
                series: [
                    {
                        name: "Collected",
                        values: monthlyTrend.map((row) => row.amount),
                    },
                ],
            })
        );
    }

    blocks.push(
        buildTableBlock(
            "Monthly Collection Details",
            [
                { key: "month", label: "Month" },
                { key: "amount", label: "Collected" },
                { key: "transactions", label: "Transactions" },
            ],
            monthlyTrend,
            "No payment collections found for this period."
        )
    );

    return { toolResult, blocks };
};

const handleGetDueStudents = async (args = {}) => {
    const limit = args.limit || 10;
    const rows = await getDueStudentsForAI({
        ...buildStudentScope(args),
        limit,
    });

    const students = rows.map((row) => {
        const totalFee = round2(row.payment?.totalFee ?? 0);
        const paidAmount = round2(row.payment?.paidAmount ?? 0);
        const dueAmount = round2(row.payment?.dueAmount ?? 0);
        let paymentStatus = row.payment?.paymentStatus;

        if (!paymentStatus) {
            if (dueAmount <= 0 && totalFee > 0) paymentStatus = "PAID";
            else if (paidAmount > 0) paymentStatus = "PARTIAL";
            else paymentStatus = "UNPAID";
        }

        return {
            studentId: row.studentId,
            studentName: row.name || "",
            className: row.className || "",
            sectionName: row.sectionName || "",
            totalFee,
            paidAmount,
            dueAmount,
            paymentStatus,
        };
    });

    const toolResult = {
        success: true,
        filters: { ...buildStudentScope(args), limit },
        totalReturned: students.length,
        students,
    };

    return {
        toolResult,
        blocks: [
            buildTableBlock(
                "Students with Outstanding Dues",
                [
                    { key: "studentName", label: "Student" },
                    { key: "studentId", label: "Student ID" },
                    { key: "className", label: "Class" },
                    { key: "sectionName", label: "Section" },
                    { key: "totalFee", label: "Total Fee" },
                    { key: "paidAmount", label: "Paid" },
                    { key: "dueAmount", label: "Due" },
                    { key: "paymentStatus", label: "Payment Status" },
                ],
                students.map((student) => ({
                    ...student,
                    className: student.className || "N/A",
                    sectionName: student.sectionName || "N/A",
                })),
                "No outstanding dues found for this selection."
            ),
        ],
    };
};

const handleGetRecentPayments = async (args = {}) => {
    const limit = args.limit || 10;

    const [historyRows, onlineRows] = await Promise.all([
        getRecentPaymentsFromHistory(limit),
        getRecentOnlinePaymentsForAI(limit),
    ]);

    const payments = mergeRecentPayments(historyRows, onlineRows, limit);

    const toolResult = {
        success: true,
        limit,
        totalReturned: payments.length,
        payments,
    };

    return {
        toolResult,
        blocks: [
            buildTableBlock(
                "Recent Verified Payments",
                [
                    { key: "studentName", label: "Student" },
                    { key: "studentId", label: "Student ID" },
                    { key: "className", label: "Class" },
                    { key: "amount", label: "Amount" },
                    { key: "paymentDate", label: "Date" },
                    { key: "paymentMethod", label: "Method" },
                    { key: "feeType", label: "Fee Type" },
                ],
                payments.map((payment) => ({
                    ...payment,
                    className: payment.className || "N/A",
                    paymentDate: payment.paymentDate || "N/A",
                })),
                "No verified payments found."
            ),
        ],
    };
};

const handleGetAcademicOverview = async (args = {}) => {
    const [years, classes, sections, subjects, classSubjects, teacherOverview] =
        await Promise.all([
            getAcademicYears(null),
            getClasses(null),
            getSections(null, null),
            getSubjects(null),
            getAllClassSubjects(),
            getTeacherOverviewData(),
        ]);

    const classMap = new Map(classes.map((item) => [item.classId, item.name]));
    const subjectMap = new Map(
        subjects.map((item) => [item.subjectId, item.name])
    );

    const assignments = classSubjects.slice(0, 150).map((item) => ({
        classSubjectId: item.classSubjectId,
        classId: item.classId,
        className: classMap.get(item.classId) || item.classId,
        subjectId: item.subjectId,
        subjectName: subjectMap.get(item.subjectId) || item.subjectId,
        status: item.status || "UNKNOWN",
    }));

    const subjectCountByClass = new Map();
    for (const item of classSubjects) {
        if (item.status && item.status !== "ACTIVE") continue;
        const name = classMap.get(item.classId) || item.classId;
        subjectCountByClass.set(
            name,
            (subjectCountByClass.get(name) || 0) + 1
        );
    }

    const toolResult = {
        success: true,
        academicYears: years.map((year) => ({
            yearId: year.yearId,
            name: year.name,
            startDate: formatDate(year.startDate),
            endDate: formatDate(year.endDate),
            isCurrent: Boolean(year.isCurrent),
            status: year.status || "UNKNOWN",
        })),
        totalAcademicYears: years.length,
        totalClasses: classes.length,
        totalSections: sections.length,
        totalSubjects: subjects.length,
        totalClassSubjectAssignments: classSubjects.length,
        teacherCount: teacherOverview.totalTeachers || 0,
        classSubjects: assignments,
    };

    const chartEntries = [...subjectCountByClass.entries()];

    const blocks = [
        buildMetricsBlock("Academic Overview", [
            { label: "Academic Years", value: years.length },
            { label: "Classes", value: classes.length },
            { label: "Sections", value: sections.length },
            { label: "Subjects", value: subjects.length },
            {
                label: "Class-Subject Assignments",
                value: classSubjects.length,
            },
            { label: "Teachers", value: teacherOverview.totalTeachers || 0 },
        ]),
    ];

    if (chartEntries.length > 0) {
        blocks.push(
            buildChartBlock({
                chartType: "bar",
                title: "Active Subjects per Class",
                labels: chartEntries.slice(0, 20).map(([label]) => label),
                series: [
                    {
                        name: "Subjects",
                        values: chartEntries
                            .slice(0, 20)
                            .map(([, count]) => count),
                    },
                ],
            })
        );
    }

    blocks.push(
        buildTableBlock(
            "Class-Subject Assignments",
            [
                { key: "className", label: "Class" },
                { key: "subjectName", label: "Subject" },
                { key: "status", label: "Status" },
            ],
            assignments.slice(0, 100).map((item) => ({
                className: item.className,
                subjectName: item.subjectName,
                status: item.status,
            })),
            "No class-subject assignments found."
        )
    );

    return { toolResult, blocks };
};

const handleGetExamOverview = async (args = {}) => {
    const limit = args.limit || 10;
    const [exams, examTypes] = await Promise.all([
        getExams({}),
        getExamTypes(null),
    ]);

    const statusCounts = new Map();
    for (const exam of exams) {
        const status = exam.status || "UNKNOWN";
        statusCounts.set(status, (statusCounts.get(status) || 0) + 1);
    }

    const latestExams = exams.slice(0, limit).map((exam) => ({
        examId: exam.examId,
        name: exam.name,
        examTypeName: exam.examTypeName || "",
        academicYearName: exam.academicYearName || "",
        status: exam.status || "UNKNOWN",
        startDate: formatDate(exam.startDate),
        endDate: formatDate(exam.endDate),
        classSectionCount: Array.isArray(exam.classSections)
            ? exam.classSections.length
            : 0,
    }));

    const toolResult = {
        success: true,
        totalExams: exams.length,
        examTypes: examTypes.map((type) => ({
            typeId: type.typeId,
            name: type.name,
            status: type.status || "UNKNOWN",
        })),
        statusBreakdown: [...statusCounts.entries()].map(
            ([status, count]) => ({ status, count })
        ),
        latestExams,
    };

    const statusEntries = [...statusCounts.entries()];

    const blocks = [
        buildMetricsBlock("Exam Overview", [
            { label: "Total Exams", value: exams.length },
            { label: "Exam Types", value: examTypes.length },
            {
                label: "Active Exams",
                value: statusCounts.get("ACTIVE") || 0,
            },
            { label: "Draft Exams", value: statusCounts.get("DRAFT") || 0 },
        ]),
    ];

    if (statusEntries.length > 0) {
        blocks.push(
            buildChartBlock({
                chartType: "donut",
                title: "Exam Status Distribution",
                labels: statusEntries.map(([status]) => status),
                series: [
                    {
                        name: "Exams",
                        values: statusEntries.map(([, count]) => count),
                    },
                ],
            })
        );
    }

    blocks.push(
        buildTableBlock(
            "Latest Exams",
            [
                { key: "name", label: "Exam" },
                { key: "examTypeName", label: "Type" },
                { key: "academicYearName", label: "Academic Year" },
                { key: "status", label: "Status" },
                { key: "startDate", label: "Start Date" },
                { key: "endDate", label: "End Date" },
            ],
            latestExams.map((exam) => ({
                ...exam,
                examTypeName: exam.examTypeName || "N/A",
                academicYearName: exam.academicYearName || "N/A",
                startDate: exam.startDate || "N/A",
                endDate: exam.endDate || "N/A",
            })),
            "No exams have been created yet."
        )
    );

    return { toolResult, blocks };
};

const handleGetExamResultSummary = async (args = {}) => {
    const summary = await summarizeExamResults(args);

    if (!summary.exam) {
        return {
            toolResult: {
                success: true,
                available: false,
                message: summary.message,
            },
            blocks: [],
        };
    }

    const toolResult = {
        success: true,
        ...summary,
    };

    if (!summary.available) {
        return { toolResult, blocks: [] };
    }

    const blocks = [
        buildMetricsBlock(
            `Exam Result Summary — ${summary.exam.name}`,
            [
                { label: "Total Students", value: summary.totalStudents },
                {
                    label: "Evaluated Students",
                    value: summary.evaluatedStudents,
                },
                { label: "Passed", value: summary.passCount },
                { label: "Failed", value: summary.failCount },
                {
                    label: "Pass %",
                    value: `${summary.passPercentage}%`,
                },
            ]
        ),
    ];

    if (summary.gradeDistribution.length > 0) {
        blocks.push(
            buildChartBlock({
                chartType: "donut",
                title: "Grade Distribution",
                labels: summary.gradeDistribution.map((row) => row.grade),
                series: [
                    {
                        name: "Students",
                        values: summary.gradeDistribution.map(
                            (row) => row.count
                        ),
                    },
                ],
            })
        );
    }

    if (summary.subjectAverages.length > 0) {
        blocks.push(
            buildChartBlock({
                chartType: "bar",
                title: "Subject Average Performance",
                labels: summary.subjectAverages.map(
                    (subject) => subject.subjectName
                ),
                series: [
                    {
                        name: "Average %",
                        values: summary.subjectAverages.map(
                            (subject) => subject.averagePercentage
                        ),
                    },
                ],
                valueSuffix: "%",
            })
        );
    }

    blocks.push(
        buildTableBlock(
            "Top Performers",
            [
                { key: "name", label: "Student" },
                { key: "studentId", label: "Student ID" },
                { key: "className", label: "Class" },
                { key: "sectionName", label: "Section" },
                { key: "gpa", label: "GPA" },
                { key: "grade", label: "Grade" },
                { key: "percentage", label: "Percentage" },
            ],
            summary.topPerformers.map((student) => ({
                ...student,
                percentage: `${student.percentage}%`,
            })),
            "No student results available."
        )
    );

    blocks.push(
        buildTableBlock(
            "Subject Performance",
            [
                { key: "subjectName", label: "Subject" },
                { key: "averagePercentage", label: "Average %" },
                { key: "averageMarks", label: "Average Marks" },
                { key: "studentCount", label: "Students" },
                { key: "passPercentage", label: "Pass %" },
            ],
            summary.subjectAverages.map((subject) => ({
                ...subject,
                averagePercentage: `${subject.averagePercentage}%`,
                passPercentage: `${subject.passPercentage}%`,
            })),
            "No subject performance data available."
        )
    );

    return { toolResult, blocks };
};

const handleGetRoutineSummary = async (args = {}) => {
    const day = args.day || getDhakaWeekday();

    if (!ROUTINE_WEEKDAYS.includes(day)) {
        return {
            toolResult: {
                success: true,
                day,
                routines: [],
                message:
                    "No classes are scheduled on Friday. The school week runs Saturday to Thursday.",
            },
            blocks: [
                buildTableBlock(
                    "Routine Summary",
                    [
                        { key: "day", label: "Day" },
                        { key: "className", label: "Class" },
                        { key: "sectionName", label: "Section" },
                        { key: "subjectName", label: "Subject" },
                        { key: "teacherName", label: "Teacher" },
                        { key: "startTime", label: "Start" },
                        { key: "endTime", label: "End" },
                    ],
                    [],
                    "No classes are scheduled on Friday. The school week runs Saturday to Thursday."
                ),
            ],
        };
    }

    const filter = { day };
    if (args.classId) filter.classId = args.classId;
    if (args.sectionId) filter.sectionId = args.sectionId;

    const [routines, classes, sections, subjects] = await Promise.all([
        getRoutines(filter),
        getClasses(null),
        getSections(null, null),
        getSubjects(null),
    ]);

    const classMap = new Map(classes.map((item) => [item.classId, item.name]));
    const sectionMap = new Map(
        sections.map((item) => [item.sectionId, item.name])
    );
    const subjectMap = new Map(
        subjects.map((item) => [item.subjectId, item.name])
    );

    let filtered = routines;

    if (args.className) {
        const needle = args.className.toLowerCase();
        filtered = filtered.filter((routine) =>
            (routine.className || classMap.get(routine.classId) || "")
                .toLowerCase()
                .includes(needle)
        );
    }

    if (args.sectionName) {
        const needle = args.sectionName.toLowerCase();
        filtered = filtered.filter((routine) =>
            (routine.sectionName || sectionMap.get(routine.sectionId) || "")
                .toLowerCase()
                .includes(needle)
        );
    }

    const mapped = filtered.slice(0, 100).map((routine) => ({
        routineId: routine.routineId,
        day: routine.day,
        classId: routine.classId,
        className:
            routine.className || classMap.get(routine.classId) || routine.classId,
        sectionId: routine.sectionId,
        sectionName:
            routine.sectionName ||
            sectionMap.get(routine.sectionId) ||
            routine.sectionId,
        subjectId: routine.subjectId,
        subjectName:
            routine.subjectName ||
            subjectMap.get(routine.subjectId) ||
            routine.subjectId,
        teacherName: routine.teacherName || "N/A",
        startTime: routine.startTime || "",
        endTime: routine.endTime || "",
    }));

    const toolResult = {
        success: true,
        filters: {
            day,
            classId: args.classId || null,
            className: args.className || null,
            sectionId: args.sectionId || null,
            sectionName: args.sectionName || null,
        },
        totalReturned: mapped.length,
        routines: mapped,
    };

    return {
        toolResult,
        blocks: [
            buildTableBlock(
                `Routine Summary — ${day}`,
                [
                    { key: "className", label: "Class" },
                    { key: "sectionName", label: "Section" },
                    { key: "subjectName", label: "Subject" },
                    { key: "teacherName", label: "Teacher" },
                    { key: "startTime", label: "Start" },
                    { key: "endTime", label: "End" },
                ],
                mapped.map((routine) => ({
                    className: routine.className,
                    sectionName: routine.sectionName,
                    subjectName: routine.subjectName,
                    teacherName: routine.teacherName,
                    startTime: routine.startTime,
                    endTime: routine.endTime,
                })),
                "No routine entries found for this selection."
            ),
        ],
    };
};

const handleGetTeacherOverview = async () => {
    const [overview, classes] = await Promise.all([
        getTeacherOverviewData(),
        getClasses(null),
    ]);
    const classMap = new Map(classes.map((item) => [item.classId, item.name]));

    const classAssignments = (overview.assignmentSummary?.classAssignments || [])
        .slice(0, 50)
        .map((row) => ({
            classId: row.classId,
            className: classMap.get(row.classId) || row.classId,
            teacherCount: row.teacherCount || 0,
            totalAssignments: row.totalAssignments || 0,
        }));

    const toolResult = {
        success: true,
        totalTeachers: overview.totalTeachers || 0,
        activeTeachers: overview.activeTeachers || 0,
        inactiveTeachers: overview.inactiveTeachers || 0,
        designationDistribution: overview.designationDistribution || [],
        assignmentSummary: {
            classAssignments,
            teachersWithoutAssignments:
                overview.assignmentSummary?.teachersWithoutAssignments || 0,
        },
    };

    const blocks = [
        buildMetricsBlock("Teacher Overview", [
            { label: "Total Teachers", value: toolResult.totalTeachers },
            { label: "Active Teachers", value: toolResult.activeTeachers },
            { label: "Inactive Teachers", value: toolResult.inactiveTeachers },
            {
                label: "Without Assignments",
                value: toolResult.assignmentSummary.teachersWithoutAssignments,
            },
        ]),
    ];

    if (toolResult.designationDistribution.length > 0) {
        blocks.push(
            buildChartBlock({
                chartType: "bar",
                title: "Designation Distribution",
                labels: toolResult.designationDistribution
                    .slice(0, 15)
                    .map((row) => row.designation),
                series: [
                    {
                        name: "Teachers",
                        values: toolResult.designationDistribution
                            .slice(0, 15)
                            .map((row) => row.count),
                    },
                ],
            })
        );

        blocks.push(
            buildTableBlock(
                "Designation Distribution",
                [
                    { key: "designation", label: "Designation" },
                    { key: "count", label: "Teachers" },
                ],
                toolResult.designationDistribution
            )
        );
    }

    if (classAssignments.length > 0) {
        blocks.push(
            buildTableBlock(
                "Teacher Assignment Summary by Class",
                [
                    { key: "className", label: "Class" },
                    { key: "teacherCount", label: "Teachers" },
                    { key: "totalAssignments", label: "Assignments" },
                ],
                classAssignments
            )
        );
    }

    return { toolResult, blocks };
};

const handleSmartSearch = async (args = {}) => {
    const query = String(args.query || "").trim();
    const entity = args.entity || "all";
    const lowerQuery = query.toLowerCase();
    const limitPerEntity = 5;
    const groups = [];

    const shouldSearch = (name) => entity === "all" || entity === name;

    const tasks = [];

    if (shouldSearch("students")) {
        tasks.push(
            searchStudentsForAI(query, limitPerEntity).then((rows) => ({
                entity: "students",
                label: "Students",
                items: rows.map((row) => ({
                    id: row.studentId,
                    label: row.name || row.studentId,
                    subtitle: [
                        row.studentId,
                        [row.className, row.sectionName]
                            .filter(Boolean)
                            .join(" - "),
                        row.accountStatus,
                    ]
                        .filter(Boolean)
                        .join(" · "),
                    route: `/dashboard/students/${row.studentId}`,
                })),
            }))
        );
    }

    if (shouldSearch("teachers")) {
        tasks.push(
            searchTeachersForAI(query, limitPerEntity).then((rows) => ({
                entity: "teachers",
                label: "Teachers",
                items: rows.map((row) => ({
                    id: row.teacherId,
                    label: row.name || row.teacherId,
                    subtitle: [row.teacherId, row.designation, row.accountStatus]
                        .filter(Boolean)
                        .join(" · "),
                    route: `/dashboard/teachers/${row.teacherId}`,
                })),
            }))
        );
    }

    if (shouldSearch("notices")) {
        tasks.push(
            searchNoticesForAI(query, limitPerEntity).then((rows) => ({
                entity: "notices",
                label: "Notices",
                items: rows.map((row) => ({
                    id: row.noticeId,
                    label: row.title || row.noticeId,
                    subtitle: [row.category, row.priority, row.status]
                        .filter(Boolean)
                        .join(" · "),
                    route: "/dashboard/notices",
                })),
            }))
        );
    }

    if (shouldSearch("classes")) {
        tasks.push(
            getClasses(null).then((rows) => ({
                entity: "classes",
                label: "Classes",
                items: rows
                    .filter((row) =>
                        `${row.name || ""} ${row.classId || ""}`
                            .toLowerCase()
                            .includes(lowerQuery)
                    )
                    .slice(0, limitPerEntity)
                    .map((row) => ({
                        id: row.classId,
                        label: row.name || row.classId,
                        subtitle: [row.classId, row.status]
                            .filter(Boolean)
                            .join(" · "),
                        route: "/dashboard/classes",
                    })),
            }))
        );
    }

    if (shouldSearch("subjects")) {
        tasks.push(
            getSubjects(null).then((rows) => ({
                entity: "subjects",
                label: "Subjects",
                items: rows
                    .filter((row) =>
                        `${row.name || ""} ${row.code || ""} ${row.subjectId || ""}`
                            .toLowerCase()
                            .includes(lowerQuery)
                    )
                    .slice(0, limitPerEntity)
                    .map((row) => ({
                        id: row.subjectId,
                        label: row.name || row.subjectId,
                        subtitle: [row.code, row.subjectId, row.status]
                            .filter(Boolean)
                            .join(" · "),
                        route: "/dashboard/subjects",
                    })),
            }))
        );
    }

    if (shouldSearch("exams")) {
        tasks.push(
            getExams({ search: query }).then((rows) => ({
                entity: "exams",
                label: "Exams",
                items: rows.slice(0, limitPerEntity).map((row) => ({
                    id: row.examId,
                    label: row.name || row.examId,
                    subtitle: [
                        row.examTypeName,
                        row.academicYearName,
                        row.status,
                    ]
                        .filter(Boolean)
                        .join(" · "),
                    route: `/dashboard/exams/${row.examId}`,
                })),
            }))
        );
    }

    if (shouldSearch("routines")) {
        tasks.push(
            Promise.all([
                searchRoutinesForAI(query, limitPerEntity),
                getClasses(null),
                getSections(null, null),
                getSubjects(null),
            ]).then(([rows, classes, sections, subjects]) => {
                const classMap = new Map(
                    classes.map((item) => [item.classId, item.name])
                );
                const sectionMap = new Map(
                    sections.map((item) => [item.sectionId, item.name])
                );
                const subjectMap = new Map(
                    subjects.map((item) => [item.subjectId, item.name])
                );

                return {
                    entity: "routines",
                    label: "Routines",
                    items: rows.map((row) => ({
                        id: row.routineId,
                        label: `${
                            row.subjectName ||
                            subjectMap.get(row.subjectId) ||
                            row.subjectId
                        } — ${
                            row.className ||
                            classMap.get(row.classId) ||
                            row.classId
                        }`,
                        subtitle: [
                            row.sectionName ||
                                sectionMap.get(row.sectionId) ||
                                row.sectionId,
                            row.teacherName,
                            row.day,
                            row.startTime && row.endTime
                                ? `${row.startTime}-${row.endTime}`
                                : null,
                        ]
                            .filter(Boolean)
                            .join(" · "),
                        route: "/dashboard/routines",
                    })),
                };
            })
        );
    }

    const resolved = await Promise.all(tasks);
    for (const group of resolved) {
        if (group.items.length > 0) groups.push(group);
    }

    const totalResults = groups.reduce(
        (sum, group) => sum + group.items.length,
        0
    );

    const toolResult = {
        success: true,
        query,
        entity,
        totalResults,
        groups,
        message:
            totalResults === 0
                ? `No results found for "${query}".`
                : undefined,
    };

    const blocks =
        groups.length > 0
            ? [buildSearchResultsBlock(query, groups)]
            : [
                  buildTableBlock(
                      `Search Results — "${query}"`,
                      [{ key: "message", label: "Result" }],
                      [],
                      `No matching records found for "${query}".`
                  ),
              ];

    return { toolResult, blocks };
};

const handleGetSchoolInsights = async () => {
    const today = getDhakaToday();
    const last30From = addDays(today, -29);
    const currentMonth = today.slice(0, 7);

    const [
        studentRes,
        attendanceRes,
        trendRes,
        lowAttendanceRes,
        paymentRes,
        duesRes,
        academicRes,
        examOverviewRes,
        resultRes,
        noticesRes,
    ] = await Promise.all([
        handleGetStudentOverview({}),
        handleGetAttendanceOverview({ dateFrom: last30From, dateTo: today }),
        handleGetAttendanceTrend({ dateFrom: last30From, dateTo: today }),
        handleGetLowAttendanceStudents({
            dateFrom: last30From,
            dateTo: today,
            threshold: 75,
            minDays: 5,
            limit: 5,
        }),
        handleGetPaymentOverview({}),
        handleGetDueStudents({ limit: 5 }),
        handleGetAcademicOverview({}),
        handleGetExamOverview({ limit: 5 }),
        handleGetExamResultSummary({}),
        buildPublishedNoticesResult(),
    ]);

    const students = studentRes.toolResult;
    const attendance = attendanceRes.toolResult;
    const trends = trendRes.toolResult;
    const lowAttendance = lowAttendanceRes.toolResult;
    const payment = paymentRes.toolResult;
    const dues = duesRes.toolResult;
    const academics = academicRes.toolResult;
    const examOverview = examOverviewRes.toolResult;
    const resultSummary = resultRes.toolResult;
    const notices = noticesRes.toolResult;

    const insights = [];

    if (students.totalStudents > 0) {
        insights.push({
            title: "Student enrollment",
            description: `${students.totalStudents} students are registered (${students.activeStudents} active, ${students.inactiveStudents} inactive).`,
            severity: students.inactiveStudents > 0 ? "warning" : "success",
            link: "/dashboard/students",
            metric: `${students.totalStudents} students`,
        });
    } else {
        insights.push({
            title: "No student records",
            description: "No students are registered in the system yet.",
            severity: "info",
            link: "/dashboard/students",
            metric: "0 students",
        });
    }

    if (attendance.totalRecorded === 0) {
        insights.push({
            title: "Attendance data unavailable",
            description: `No attendance was recorded between ${last30From} and ${today}.`,
            severity: "info",
            link: "/dashboard/attendance",
            metric: "0 records",
        });
    } else {
        insights.push({
            title: "Attendance over the last 30 days",
            description: `${attendance.attendancePercentage}% attendance across ${attendance.totalRecorded} records (${attendance.presentCount} present, ${attendance.absentCount} absent).`,
            severity:
                attendance.attendancePercentage < 75
                    ? "danger"
                    : attendance.attendancePercentage < 85
                      ? "warning"
                      : "success",
            link: "/dashboard/attendance",
            metric: `${attendance.attendancePercentage}%`,
        });
    }

    const lowByClass = new Map();
    for (const row of attendance.breakdown) {
        if (!row.className || row.totalRecordedDays < 10) continue;
        if (row.attendancePercentage >= 85) continue;
        const key = row.className;
        const entry = lowByClass.get(key) || {
            className: key,
            totalRecordedDays: 0,
            presentDays: 0,
            absentDays: 0,
        };
        entry.totalRecordedDays += row.totalRecordedDays;
        entry.presentDays += row.presentDays;
        entry.absentDays += row.absentDays;
        lowByClass.set(key, entry);
    }

    const classConcerns = [...lowByClass.values()]
        .map((entry) => ({
            ...entry,
            attendancePercentage: roundPercent(
                entry.presentDays,
                entry.totalRecordedDays
            ),
        }))
        .sort((a, b) => a.attendancePercentage - b.attendancePercentage)
        .slice(0, 3);

    if (classConcerns.length > 0) {
        insights.push({
            title: "Classes with attendance concerns",
            description: classConcerns
                .map(
                    (entry) =>
                        `${entry.className} at ${entry.attendancePercentage}%`
                )
                .join("; "),
            severity: "warning",
            link: "/dashboard/attendance",
            metric: `${classConcerns.length} class(es) below 85%`,
        });
    }

    if (lowAttendance.students.length > 0) {
        insights.push({
            title: "Students with low attendance",
            description: `${lowAttendance.totalReturned} student(s) shown with attendance at or below 75% (minimum 5 recorded days).`,
            severity: "danger",
            link: "/dashboard/attendance",
            metric: `${lowAttendance.totalReturned} student(s)`,
        });
    }

    if (trends.totalDays > 0) {
        const sortedDays = [...trends.days].sort(
            (a, b) => b.attendancePercentage - a.attendancePercentage
        );
        insights.push({
            title: "Attendance trend",
            description: `${trends.totalDays} day(s) recorded. Highest: ${sortedDays[0].date} (${sortedDays[0].attendancePercentage}%). Lowest: ${sortedDays[sortedDays.length - 1].date} (${sortedDays[sortedDays.length - 1].attendancePercentage}%).`,
            severity: "info",
            link: "/dashboard/attendance",
            metric: `${trends.attendancePercentage}% average`,
        });
    }

    if (payment.totalExpectedFees > 0) {
        insights.push({
            title: "Fee collection status",
            description: `${payment.collectionPercentage}% of expected fees collected. ${payment.totalCollected} collected, ${payment.totalDue} outstanding.`,
            severity:
                payment.collectionPercentage < 50
                    ? "danger"
                    : payment.collectionPercentage < 75
                      ? "warning"
                      : "success",
            link: "/dashboard/payments",
            metric: `${payment.collectionPercentage}% collected`,
        });
    } else {
        insights.push({
            title: "Payment data unavailable",
            description: "No fee totals have been configured for students.",
            severity: "info",
            link: "/dashboard/payments",
            metric: "0 expected fees",
        });
    }

    if (dues.students.length > 0) {
        const topDue = dues.students[0];
        insights.push({
            title: "High outstanding dues",
            description: `${payment.unpaidStudentCount} unpaid and ${payment.partiallyPaidStudentCount} partially paid student(s). Highest due shown: ${topDue.studentName} (${topDue.dueAmount}).`,
            severity: payment.totalDue > 0 ? "warning" : "info",
            link: "/dashboard/payments",
            metric: `${payment.totalDue} outstanding`,
        });
    }

    const now = new Date();
    const upcomingExams = (examOverview.latestExams || [])
        .filter((exam) => {
            const end = exam.endDate ? new Date(`${exam.endDate}T23:59:59.999Z`) : null;
            return end ? end.getTime() >= now.getTime() : false;
        })
        .filter((exam) => exam.status !== "ARCHIVED")
        .slice(0, 3);

    if (upcomingExams.length > 0) {
        insights.push({
            title: "Upcoming exams",
            description: upcomingExams
                .map(
                    (exam) =>
                        `${exam.name} (${exam.startDate || "TBD"} to ${
                            exam.endDate || "TBD"
                        })`
                )
                .join("; "),
            severity: "info",
            link: "/dashboard/exams",
            metric: `${upcomingExams.length} upcoming`,
        });
    }

    const upcomingNotices = (notices.notices || []).slice(0, 3);
    if (upcomingNotices.length > 0) {
        insights.push({
            title: "Active published notices",
            description: `${notices.totalNotices} active notice(s): ${upcomingNotices
                .map((notice) => notice.title)
                .join("; ")}.`,
            severity: "info",
            link: "/dashboard/notices",
            metric: `${notices.totalNotices} notice(s)`,
        });
    } else {
        insights.push({
            title: "No active published notices",
            description: "There are currently no active published notices.",
            severity: "info",
            link: "/dashboard/notices",
            metric: "0 notices",
        });
    }

    if (resultSummary.available && resultSummary.subjectAverages.length > 0) {
        const lowest = resultSummary.subjectAverages
            .slice()
            .sort((a, b) => a.averagePercentage - b.averagePercentage)
            .slice(0, 3);

        insights.push({
            title: "Lowest subject averages",
            description: `From ${resultSummary.exam.name}: ${lowest
                .map(
                    (subject) =>
                        `${subject.subjectName} (${subject.averagePercentage}%)`
                )
                .join("; ")}.`,
            severity:
                lowest[0].averagePercentage < 50 ? "warning" : "info",
            link: `/dashboard/exams/${resultSummary.exam.examId}`,
            metric: `${lowest[0].subjectName}: ${lowest[0].averagePercentage}%`,
        });
    } else {
        insights.push({
            title: "Result data unavailable",
            description:
                "No complete exam results are available to analyze subject performance.",
            severity: "info",
            link: "/dashboard/results",
            metric: "No results",
        });
    }

    if (academics.totalClasses > 0) {
        insights.push({
            title: "Academic structure",
            description: `${academics.totalClasses} class(es), ${academics.totalSections} section(s), ${academics.totalSubjects} subject(s), and ${academics.teacherCount} teacher(s).`,
            severity: "info",
            link: "/dashboard/classes",
            metric: `${academics.totalClasses} classes`,
        });
    }

    const limitedInsights = insights.slice(0, 12);

    const toolResult = {
        success: true,
        generatedAt: new Date().toISOString(),
        filters: { dateFrom: last30From, dateTo: today },
        insights: limitedInsights,
        summary: {
            totalStudents: students.totalStudents,
            activeStudents: students.activeStudents,
            attendancePercentage: attendance.attendancePercentage,
            collectionPercentage: payment.collectionPercentage,
            totalDue: payment.totalDue,
            totalClasses: academics.totalClasses,
            totalTeachers: academics.teacherCount,
        },
    };

    return {
        toolResult,
        blocks: [
            buildInsightListBlock("School Insights", limitedInsights),
        ],
    };
};

// ---------------------------------------------------------------------------
// Report generator
// ---------------------------------------------------------------------------

const buildReportInsights = (items) =>
    items.filter(
        (item) =>
            item &&
            item.title &&
            item.description
    );

const handlerReport = async (args = {}) => {
    const reportType = args.reportType;
    const scope = {
        classId: args.classId || null,
        sectionId: args.sectionId || null,
    };

    if (scope.sectionId && !scope.classId) {
        throw new ToolValidationError(
            "classId is required when sectionId is provided."
        );
    }

    const today = getDhakaToday();
    const generatedAt = new Date().toISOString();
    let report = null;

    if (reportType === "student") {
        const overview = (
            await toolHandlers.get_student_overview({
                ...scope,
            })
        ).toolResult;

        const metrics = [
            { label: "Total Students", value: overview.totalStudents },
            { label: "Active Students", value: overview.activeStudents },
            { label: "Inactive Students", value: overview.inactiveStudents },
            {
                label: "Classes Represented",
                value: overview.classDistribution.length,
            },
        ];

        const tables = [
            {
                type: "table",
                title: "Class-wise Student Distribution",
                columns: [
                    { key: "className", label: "Class" },
                    { key: "totalStudents", label: "Students" },
                ],
                rows: overview.classDistribution.map((row) => ({
                    className: row.className || "Unassigned",
                    totalStudents: row.totalStudents || 0,
                })),
                emptyMessage: "No class distribution data available.",
            },
            {
                type: "table",
                title: "Section-wise Student Distribution",
                columns: [
                    { key: "className", label: "Class" },
                    { key: "sectionName", label: "Section" },
                    { key: "totalStudents", label: "Students" },
                ],
                rows: overview.sectionDistribution.map((row) => ({
                    className: row.className || "Unassigned",
                    sectionName: row.sectionName || "Unassigned",
                    totalStudents: row.totalStudents || 0,
                })),
                emptyMessage: "No section distribution data available.",
            },
            {
                type: "table",
                title: "Recent Admissions",
                columns: [
                    { key: "name", label: "Student" },
                    { key: "studentId", label: "Student ID" },
                    { key: "className", label: "Class" },
                    { key: "sectionName", label: "Section" },
                    { key: "admissionDate", label: "Admission Date" },
                ],
                rows: overview.recentAdmissions.map((student) => ({
                    ...student,
                    className: student.className || "N/A",
                    sectionName: student.sectionName || "N/A",
                    admissionDate: student.admissionDate || "N/A",
                })),
                emptyMessage: "No recent admissions found.",
            },
        ];

        const charts = [];
        if (overview.classDistribution.length > 0) {
            charts.push({
                chartType: "bar",
                title: "Class-wise Student Distribution",
                labels: overview.classDistribution.map(
                    (row) => row.className || "Unassigned"
                ),
                series: [
                    {
                        name: "Students",
                        values: overview.classDistribution.map(
                            (row) => row.totalStudents || 0
                        ),
                    },
                ],
            });
        }
        if (overview.genderBreakdown.length > 0) {
            charts.push({
                chartType: "donut",
                title: "Gender Breakdown",
                labels: overview.genderBreakdown.map((row) => row.gender),
                series: [
                    {
                        name: "Students",
                        values: overview.genderBreakdown.map(
                            (row) => row.count || 0
                        ),
                    },
                ],
            });
        }

        const insights = [];
        if (overview.totalStudents === 0) {
            insights.push({
                title: "No student data",
                description: "No student records were found for this selection.",
                severity: "info",
                link: "/dashboard/students",
            });
        } else {
            if (overview.inactiveStudents > 0) {
                insights.push({
                    title: "Inactive students",
                    description: `${overview.inactiveStudents} student(s) are marked inactive.`,
                    severity: "warning",
                    link: "/dashboard/students",
                });
            }
            const largestClass = overview.classDistribution
                .slice()
                .sort((a, b) => b.totalStudents - a.totalStudents)[0];
            if (largestClass) {
                insights.push({
                    title: "Largest class",
                    description: `${largestClass.className} has the highest enrollment with ${largestClass.totalStudents} student(s).`,
                    severity: "info",
                    link: "/dashboard/students",
                });
            }
        }

        report = {
            title: "Student Intelligence Report",
            reportType,
            generatedAt,
            filters: { ...scope },
            summary: `As of ${today}, there are ${overview.totalStudents} students (${overview.activeStudents} active, ${overview.inactiveStudents} inactive) across ${overview.classDistribution.length} class group(s).`,
            metrics,
            tables,
            charts,
            insights,
        };
    }

    if (reportType === "attendance") {
        const hasDateFilter = Boolean(args.dateFrom || args.dateTo);
        const dateFrom = hasDateFilter
            ? args.dateFrom || addDays(today, -29)
            : addDays(today, -29);
        const dateTo = hasDateFilter ? args.dateTo || today : today;

        const overview = (
            await toolHandlers.get_attendance_overview({
                ...scope,
                dateFrom,
                dateTo,
            })
        ).toolResult;

        const trend = (
            await toolHandlers.get_attendance_trend({
                ...scope,
                dateFrom,
                dateTo,
            })
        ).toolResult;

        const lowAttendance = (
            await toolHandlers.get_low_attendance_students({
                ...scope,
                dateFrom,
                dateTo,
                threshold: 75,
                minDays: 5,
                limit: 10,
            })
        ).toolResult;

        const metrics = [
            {
                label: "Date Range",
                value: `${dateFrom} to ${dateTo}`,
            },
            { label: "Total Recorded", value: overview.totalRecorded },
            { label: "Present", value: overview.presentCount },
            { label: "Absent", value: overview.absentCount },
            {
                label: "Attendance %",
                value: `${overview.attendancePercentage}%`,
            },
            {
                label: "Low Attendance Students (shown)",
                value: lowAttendance.totalReturned,
            },
        ];

        const tables = [
            {
                type: "table",
                title: "Class / Section Breakdown",
                columns: [
                    { key: "className", label: "Class" },
                    { key: "sectionName", label: "Section" },
                    { key: "totalRecordedDays", label: "Recorded" },
                    { key: "presentDays", label: "Present" },
                    { key: "absentDays", label: "Absent" },
                    { key: "attendancePercentage", label: "Attendance %" },
                ],
                rows: overview.breakdown.map((row) => ({
                    ...row,
                    attendancePercentage: `${row.attendancePercentage}%`,
                })),
                emptyMessage: "No attendance records found for this period.",
            },
            {
                type: "table",
                title: "Low Attendance Students (<= 75%)",
                columns: [
                    { key: "studentName", label: "Student" },
                    { key: "studentId", label: "Student ID" },
                    { key: "className", label: "Class" },
                    { key: "sectionName", label: "Section" },
                    { key: "totalRecordedDays", label: "Recorded" },
                    { key: "presentDays", label: "Present" },
                    { key: "attendancePercentage", label: "Attendance %" },
                ],
                rows: lowAttendance.students.map((student) => ({
                    ...student,
                    className: student.className || "N/A",
                    sectionName: student.sectionName || "N/A",
                    attendancePercentage: `${student.attendancePercentage}%`,
                })),
                emptyMessage:
                    "No students matched the low attendance criteria (<= 75%, minimum 5 recorded days).",
            },
        ];

        const charts = [];
        if (overview.totalRecorded > 0) {
            charts.push({
                chartType: "donut",
                title: "Present vs Absent",
                labels: ["Present", "Absent"],
                series: [
                    {
                        name: "Records",
                        values: [overview.presentCount, overview.absentCount],
                    },
                ],
            });
        }
        if (trend.days.length > 0) {
            charts.push({
                chartType: "line",
                title: "Daily Attendance Trend",
                description: `${dateFrom} to ${dateTo}`,
                labels: trend.days.map((day) => day.date),
                series: [
                    {
                        name: "Attendance %",
                        values: trend.days.map(
                            (day) => day.attendancePercentage
                        ),
                    },
                ],
                valueSuffix: "%",
            });
        }
        if (overview.breakdown.length > 0) {
            charts.push({
                chartType: "bar",
                title: "Attendance % by Class / Section",
                labels: overview.breakdown.map(
                    (row) => `${row.className} - ${row.sectionName}`
                ),
                series: [
                    {
                        name: "Attendance %",
                        values: overview.breakdown.map(
                            (row) => row.attendancePercentage
                        ),
                    },
                ],
                valueSuffix: "%",
            });
        }

        const insights = [];
        if (overview.totalRecorded === 0) {
            insights.push({
                title: "No attendance data",
                description: `No attendance was recorded between ${dateFrom} and ${dateTo} for this selection.`,
                severity: "info",
                link: "/dashboard/attendance",
            });
        } else {
            insights.push({
                title: "Overall attendance",
                description: `${overview.attendancePercentage}% attendance across ${overview.totalRecorded} records (${overview.presentCount} present, ${overview.absentCount} absent).`,
                severity:
                    overview.attendancePercentage < 75
                        ? "danger"
                        : overview.attendancePercentage < 85
                          ? "warning"
                          : "success",
                link: "/dashboard/attendance",
            });

            const weakest = overview.breakdown
                .filter((row) => row.totalRecordedDays >= 10)
                .slice()
                .sort(
                    (a, b) =>
                        a.attendancePercentage - b.attendancePercentage
                )[0];

            if (weakest && weakest.attendancePercentage < 85) {
                insights.push({
                    title: "Lowest attendance class / section",
                    description: `${weakest.className} - ${weakest.sectionName} recorded ${weakest.attendancePercentage}% attendance over ${weakest.totalRecordedDays} records.`,
                    severity: "warning",
                    link: "/dashboard/attendance",
                });
            }
        }
        if (lowAttendance.students.length > 0) {
            insights.push({
                title: "Low attendance students",
                description: `${lowAttendance.totalReturned} student(s) shown with attendance at or below 75% (minimum 5 recorded days).`,
                severity: "danger",
                link: "/dashboard/attendance",
            });
        }

        report = {
            title: "Attendance Report",
            reportType,
            generatedAt,
            filters: {
                ...scope,
                dateFrom,
                dateTo,
            },
            summary: `Attendance from ${dateFrom} to ${dateTo}: ${overview.totalRecorded} records, ${overview.presentCount} present, ${overview.absentCount} absent (${overview.attendancePercentage}%).`,
            metrics,
            tables,
            charts,
            insights,
        };
    }

    if (reportType === "payment") {
        const overview = (
            await toolHandlers.get_payment_overview({ ...scope })
        ).toolResult;

        const currentMonth = today.slice(0, 7);
        const trendFrom = args.dateFrom || `${addMonths(currentMonth, -11)}-01`;
        const trendTo = args.dateTo || today;

        const trend = (
            await toolHandlers.get_payment_trend({
                dateFrom: trendFrom,
                dateTo: trendTo,
            })
        ).toolResult;

        const dues = (
            await toolHandlers.get_due_students({
                ...scope,
                limit: 10,
            })
        ).toolResult;

        const metrics = [
            {
                label: "Total Expected Fees",
                value: overview.totalExpectedFees,
            },
            { label: "Total Collected", value: overview.totalCollected },
            { label: "Total Due", value: overview.totalDue },
            {
                label: "Collection %",
                value: `${overview.collectionPercentage}%`,
            },
            { label: "Paid Students", value: overview.paidStudentCount },
            {
                label: "Partially Paid",
                value: overview.partiallyPaidStudentCount,
            },
            { label: "Unpaid Students", value: overview.unpaidStudentCount },
        ];

        const tables = [
            {
                type: "table",
                title: "Students with Outstanding Dues",
                columns: [
                    { key: "studentName", label: "Student" },
                    { key: "studentId", label: "Student ID" },
                    { key: "className", label: "Class" },
                    { key: "sectionName", label: "Section" },
                    { key: "totalFee", label: "Total Fee" },
                    { key: "paidAmount", label: "Paid" },
                    { key: "dueAmount", label: "Due" },
                    { key: "paymentStatus", label: "Payment Status" },
                ],
                rows: dues.students.map((student) => ({
                    ...student,
                    className: student.className || "N/A",
                    sectionName: student.sectionName || "N/A",
                })),
                emptyMessage: "No outstanding dues found for this selection.",
            },
            {
                type: "table",
                title: "Monthly Fee Collection",
                columns: [
                    { key: "month", label: "Month" },
                    { key: "amount", label: "Collected" },
                    { key: "transactions", label: "Transactions" },
                ],
                rows: trend.monthlyTrend,
                emptyMessage: "No payment collections found for this period.",
            },
        ];

        const charts = [];
        if (overview.totalStudents > 0) {
            charts.push({
                chartType: "donut",
                title: "Payment Status Distribution",
                labels: ["Paid", "Partially Paid", "Unpaid"],
                series: [
                    {
                        name: "Students",
                        values: [
                            overview.paidStudentCount,
                            overview.partiallyPaidStudentCount,
                            overview.unpaidStudentCount,
                        ],
                    },
                ],
            });
        }
        if (trend.monthlyTrend.length > 0) {
            charts.push({
                chartType: "bar",
                title: "Monthly Fee Collection",
                description: `${trend.dateFrom} to ${trend.dateTo}`,
                labels: trend.monthlyTrend.map((row) => row.month),
                series: [
                    {
                        name: "Collected",
                        values: trend.monthlyTrend.map((row) => row.amount),
                    },
                ],
            });
        }

        const insights = [];
        if (overview.totalStudents === 0) {
            insights.push({
                title: "No payment data",
                description:
                    "No student payment records were found for this selection.",
                severity: "info",
                link: "/dashboard/payments",
            });
        } else {
            insights.push({
                title: "Fee collection",
                description: `${overview.collectionPercentage}% of expected fees were collected (${overview.totalCollected} collected, ${overview.totalDue} outstanding).`,
                severity:
                    overview.collectionPercentage < 50
                        ? "danger"
                        : overview.collectionPercentage < 75
                          ? "warning"
                          : "success",
                link: "/dashboard/payments",
            });

            if (overview.unpaidStudentCount > 0) {
                insights.push({
                    title: "Unpaid students",
                    description: `${overview.unpaidStudentCount} student(s) have made no payment and ${overview.partiallyPaidStudentCount} have partially paid.`,
                    severity:
                        overview.unpaidStudentCount > 0 ? "warning" : "info",
                    link: "/dashboard/payments",
                });
            }

            if (dues.students.length > 0) {
                const topDue = dues.students[0];
                insights.push({
                    title: "Highest outstanding due",
                    description: `${topDue.studentName} (${topDue.studentId}) has an outstanding due of ${topDue.dueAmount}.`,
                    severity: "warning",
                    link: "/dashboard/payments",
                });
            }
        }

        report = {
            title: "Payment Collection Report",
            reportType,
            generatedAt,
            filters: {
                ...scope,
                dateFrom: trend.dateFrom,
                dateTo: trend.dateTo,
            },
            summary: `Expected fees: ${overview.totalExpectedFees}; collected: ${overview.totalCollected} (${overview.collectionPercentage}%); outstanding: ${overview.totalDue}. ${overview.paidStudentCount} paid, ${overview.partiallyPaidStudentCount} partially paid, and ${overview.unpaidStudentCount} unpaid students.`,
            metrics,
            tables,
            charts,
            insights,
        };
    }

    if (reportType === "academic") {
        const [academic, teacherRes, examOverviewRes, resultRes] =
            await Promise.all([
                toolHandlers.get_academic_overview({}),
                toolHandlers.get_teacher_overview({}),
                toolHandlers.get_exam_overview({ limit: 10 }),
                toolHandlers.get_exam_result_summary({
                    examId: args.examId || undefined,
                    classId: args.classId || undefined,
                    sectionId: args.sectionId || undefined,
                }),
            ]);

        const academics = academic.toolResult;
        const teachers = teacherRes.toolResult;
        const examOverview = examOverviewRes.toolResult;
        const results = resultRes.toolResult;

        const metrics = [];
        if (results.available) {
            metrics.push(
                { label: "Total Students", value: results.totalStudents },
                {
                    label: "Evaluated Students",
                    value: results.evaluatedStudents,
                },
                { label: "Passed", value: results.passCount },
                { label: "Failed", value: results.failCount },
                { label: "Pass %", value: `${results.passPercentage}%` }
            );
        }
        metrics.push(
            { label: "Classes", value: academics.totalClasses },
            { label: "Sections", value: academics.totalSections },
            { label: "Subjects", value: academics.totalSubjects },
            { label: "Teachers", value: teachers.totalTeachers }
        );

        const tables = [];
        if (results.available) {
            tables.push(
                {
                    type: "table",
                    title: "Top Performers",
                    columns: [
                        { key: "name", label: "Student" },
                        { key: "className", label: "Class" },
                        { key: "sectionName", label: "Section" },
                        { key: "gpa", label: "GPA" },
                        { key: "grade", label: "Grade" },
                        { key: "percentage", label: "Percentage" },
                    ],
                    rows: results.topPerformers.map((student) => ({
                        ...student,
                        percentage: `${student.percentage}%`,
                    })),
                    emptyMessage: "No student results available.",
                },
                {
                    type: "table",
                    title: "Subject Performance",
                    columns: [
                        { key: "subjectName", label: "Subject" },
                        { key: "averagePercentage", label: "Average %" },
                        { key: "averageMarks", label: "Average Marks" },
                        { key: "studentCount", label: "Students" },
                        { key: "passPercentage", label: "Pass %" },
                    ],
                    rows: results.subjectAverages.map((subject) => ({
                        ...subject,
                        averagePercentage: `${subject.averagePercentage}%`,
                        passPercentage: `${subject.passPercentage}%`,
                    })),
                    emptyMessage: "No subject performance data available.",
                }
            );
        }
        tables.push({
            type: "table",
            title: "Latest Exams",
            columns: [
                { key: "name", label: "Exam" },
                { key: "examTypeName", label: "Type" },
                { key: "academicYearName", label: "Academic Year" },
                { key: "status", label: "Status" },
                { key: "startDate", label: "Start Date" },
                { key: "endDate", label: "End Date" },
            ],
            rows: examOverview.latestExams.map((exam) => ({
                ...exam,
                examTypeName: exam.examTypeName || "N/A",
                academicYearName: exam.academicYearName || "N/A",
                startDate: exam.startDate || "N/A",
                endDate: exam.endDate || "N/A",
            })),
            emptyMessage: "No exams have been created yet.",
        });

        const charts = [];
        if (results.available) {
            if (results.gradeDistribution.length > 0) {
                charts.push({
                    chartType: "donut",
                    title: "Grade Distribution",
                    labels: results.gradeDistribution.map((row) => row.grade),
                    series: [
                        {
                            name: "Students",
                            values: results.gradeDistribution.map(
                                (row) => row.count
                            ),
                        },
                    ],
                });
            }
            if (results.subjectAverages.length > 0) {
                charts.push({
                    chartType: "bar",
                    title: "Subject Average Performance",
                    labels: results.subjectAverages.map(
                        (subject) => subject.subjectName
                    ),
                    series: [
                        {
                            name: "Average %",
                            values: results.subjectAverages.map(
                                (subject) => subject.averagePercentage
                            ),
                        },
                    ],
                    valueSuffix: "%",
                });
            }
        }

        const insights = [];
        if (results.available) {
            insights.push({
                title: "Exam performance",
                description: `${results.exam.name}: ${results.evaluatedStudents} evaluated student(s), ${results.passCount} passed, ${results.failCount} failed (${results.passPercentage}% pass rate).`,
                severity:
                    results.passPercentage < 50
                        ? "danger"
                        : results.passPercentage < 75
                          ? "warning"
                          : "success",
                link: `/dashboard/exams/${results.exam.examId}`,
            });

            if (results.subjectAverages.length > 0) {
                const lowest = results.subjectAverages[0];
                insights.push({
                    title: "Lowest subject average",
                    description: `${lowest.subjectName} has the lowest average performance at ${lowest.averagePercentage}% across ${lowest.studentCount} student result(s).`,
                    severity:
                        lowest.averagePercentage < 50 ? "warning" : "info",
                    link: `/dashboard/exams/${results.exam.examId}`,
                });
            }

            if (results.incompleteStudents > 0) {
                insights.push({
                    title: "Incomplete marks",
                    description: `${results.incompleteStudents} student(s) had missing marks and were excluded from the calculated summary.`,
                    severity: "warning",
                    link: "/dashboard/results",
                });
            }
        } else {
            insights.push({
                title: "Result data unavailable",
                description:
                    results.message ||
                    "No complete exam results are available for this selection.",
                severity: "info",
                link: "/dashboard/results",
            });
        }

        insights.push({
            title: "Academic structure",
            description: `${academics.totalClasses} class(es), ${academics.totalSections} section(es), ${academics.totalSubjects} subject(s), ${academics.totalClassSubjectAssignments} class-subject assignment(s), and ${teachers.totalTeachers} teacher(s).`,
            severity: "info",
            link: "/dashboard/classes",
        });

        report = {
            title: "Academic Performance Report",
            reportType,
            generatedAt,
            filters: {
                classId: args.classId || null,
                sectionId: args.sectionId || null,
                examId: args.examId || results.exam?.examId || null,
            },
            summary: results.available
                ? `${results.exam.name}: ${results.evaluatedStudents} evaluated student(s), ${results.passCount} passed, ${results.failCount} failed (${results.passPercentage}% pass rate). ${academics.totalClasses} class(es), ${academics.totalSubjects} subject(s), and ${teachers.totalTeachers} teacher(s).`
                : `${results.message || "No complete exam results are available."} ${academics.totalClasses} class(es), ${academics.totalSubjects} subject(s), and ${teachers.totalTeachers} teacher(s).`,
            metrics,
            tables,
            charts,
            insights,
        };
    }

    if (reportType === "school_overview") {
        const [
            studentRes,
            attendanceRes,
            paymentRes,
            duesRes,
            academicRes,
            teacherRes,
            insightRes,
        ] = await Promise.all([
            toolHandlers.get_student_overview({ ...scope }),
            toolHandlers.get_attendance_overview({
                ...scope,
                dateFrom: addDays(today, -29),
                dateTo: today,
            }),
            toolHandlers.get_payment_overview({ ...scope }),
            toolHandlers.get_due_students({ ...scope, limit: 10 }),
            toolHandlers.get_academic_overview({}),
            toolHandlers.get_teacher_overview({}),
            toolHandlers.get_school_insights({}),
        ]);

        const students = studentRes.toolResult;
        const attendance = attendanceRes.toolResult;
        const payment = paymentRes.toolResult;
        const dues = duesRes.toolResult;
        const academics = academicRes.toolResult;
        const teachers = teacherRes.toolResult;
        const insights = insightRes.toolResult.insights || [];

        const metrics = [
            { label: "Total Students", value: students.totalStudents },
            { label: "Active Students", value: students.activeStudents },
            {
                label: "Attendance % (30 days)",
                value: `${attendance.attendancePercentage}%`,
            },
            { label: "Total Collected", value: payment.totalCollected },
            {
                label: "Collection %",
                value: `${payment.collectionPercentage}%`,
            },
            { label: "Total Due", value: payment.totalDue },
            { label: "Classes", value: academics.totalClasses },
            { label: "Sections", value: academics.totalSections },
            { label: "Subjects", value: academics.totalSubjects },
            { label: "Teachers", value: teachers.totalTeachers },
        ];

        const tables = [
            {
                type: "table",
                title: "Class-wise Student Distribution",
                columns: [
                    { key: "className", label: "Class" },
                    { key: "totalStudents", label: "Students" },
                ],
                rows: students.classDistribution.map((row) => ({
                    className: row.className || "Unassigned",
                    totalStudents: row.totalStudents || 0,
                })),
                emptyMessage: "No student distribution data available.",
            },
            {
                type: "table",
                title: "Attendance Breakdown (Last 30 Days)",
                columns: [
                    { key: "className", label: "Class" },
                    { key: "sectionName", label: "Section" },
                    { key: "totalRecordedDays", label: "Recorded" },
                    { key: "presentDays", label: "Present" },
                    { key: "absentDays", label: "Absent" },
                    { key: "attendancePercentage", label: "Attendance %" },
                ],
                rows: attendance.breakdown.map((row) => ({
                    ...row,
                    attendancePercentage: `${row.attendancePercentage}%`,
                })),
                emptyMessage: "No attendance records found in the last 30 days.",
            },
            {
                type: "table",
                title: "Students with Outstanding Dues",
                columns: [
                    { key: "studentName", label: "Student" },
                    { key: "studentId", label: "Student ID" },
                    { key: "className", label: "Class" },
                    { key: "dueAmount", label: "Due" },
                ],
                rows: dues.students.map((student) => ({
                    studentName: student.studentName,
                    studentId: student.studentId,
                    className: student.className || "N/A",
                    dueAmount: student.dueAmount,
                })),
                emptyMessage: "No outstanding dues found.",
            },
            {
                type: "table",
                title: "Teacher Designation Distribution",
                columns: [
                    { key: "designation", label: "Designation" },
                    { key: "count", label: "Teachers" },
                ],
                rows: teachers.designationDistribution,
                emptyMessage: "No teacher designation data available.",
            },
        ];

        const charts = [];
        if (students.classDistribution.length > 0) {
            charts.push({
                chartType: "bar",
                title: "Class-wise Student Distribution",
                labels: students.classDistribution.map(
                    (row) => row.className || "Unassigned"
                ),
                series: [
                    {
                        name: "Students",
                        values: students.classDistribution.map(
                            (row) => row.totalStudents || 0
                        ),
                    },
                ],
            });
        }
        if (attendance.totalRecorded > 0) {
            charts.push({
                chartType: "donut",
                title: "Attendance (Last 30 Days)",
                labels: ["Present", "Absent"],
                series: [
                    {
                        name: "Records",
                        values: [attendance.presentCount, attendance.absentCount],
                    },
                ],
            });
        }
        if (payment.totalStudents > 0) {
            charts.push({
                chartType: "donut",
                title: "Payment Status Distribution",
                labels: ["Paid", "Partially Paid", "Unpaid"],
                series: [
                    {
                        name: "Students",
                        values: [
                            payment.paidStudentCount,
                            payment.partiallyPaidStudentCount,
                            payment.unpaidStudentCount,
                        ],
                    },
                ],
            });
        }

        report = {
            title: "School Overview Report",
            reportType,
            generatedAt,
            filters: {
                ...scope,
                attendanceDateFrom: addDays(today, -29),
                attendanceDateTo: today,
            },
            summary: `As of ${today}: ${students.totalStudents} students (${students.activeStudents} active), ${attendance.attendancePercentage}% attendance over the last 30 days, ${payment.collectionPercentage}% fee collection (${payment.totalDue} outstanding), ${academics.totalClasses} classes, ${academics.totalSections} sections, ${academics.totalSubjects} subjects, and ${teachers.totalTeachers} teachers.`,
            metrics,
            tables,
            charts,
            insights: insights.slice(0, 10),
        };
    }

    if (!report) {
        throw new ToolValidationError("Unsupported report type.");
    }

    const safeReport = sanitizeReport(report);

    const toolResult = {
        success: true,
        reportType: safeReport.reportType,
        title: safeReport.title,
        generatedAt: safeReport.generatedAt,
        filters: safeReport.filters,
        summary: safeReport.summary,
        metrics: safeReport.metrics,
        insightCount: safeReport.insights.length,
        tableCount: safeReport.tables.length,
        chartCount: safeReport.charts.length,
        insights: safeReport.insights,
        tables: safeReport.tables.map((table) => ({
            title: table.title,
            rows: table.rows.length,
            columns: table.columns.map((column) => column.label),
        })),
        charts: safeReport.charts.map((chart) => ({
            title: chart.title,
            chartType: chart.chartType,
        })),
    };

    return {
        toolResult,
        blocks: [buildReportBlock(safeReport)],
    };
};

// ---------------------------------------------------------------------------
// Tool schemas
// ---------------------------------------------------------------------------

const optionalString = (description, maxLength = 120) => ({
    type: "string",
    description,
    maxLength,
});

const optionalScopeProps = {
    classId: optionalString("Class ID filter (e.g. CLS-001)."),
    className: optionalString("Class name filter (e.g. Class 5)."),
    sectionId: optionalString("Section ID filter (e.g. SEC-001)."),
    sectionName: optionalString("Section name filter (e.g. A)."),
};

const optionalDateProps = {
    dateFrom: {
        type: "string",
        description: "Start date in YYYY-MM-DD format.",
        maxLength: 10,
    },
    dateTo: {
        type: "string",
        description: "End date in YYYY-MM-DD format.",
        maxLength: 10,
    },
};

const buildFunctionTool = (name, description, properties = {}, required = []) => ({
    type: "function",
    function: {
        name,
        description,
        parameters: {
            type: "object",
            properties,
            required,
            additionalProperties: false,
        },
    },
});

export const AI_TOOLS = [
    buildFunctionTool(
        "get_total_student_count",
        "Get the actual total number of registered students."
    ),
    buildFunctionTool(
        "get_student_count_by_class",
        "Get the number of registered students in each class."
    ),
    buildFunctionTool(
        "get_published_notices",
        "Get currently active published school notices."
    ),
    buildFunctionTool(
        "prepare_notice_draft",
        "Prepare a complete school notice draft for Admin preview. This never saves or publishes the notice. Report an expiry date only when explicitly requested.",
        {
            title: { type: "string", maxLength: 200 },
            description: { type: "string", maxLength: 4000 },
            category: {
                type: "string",
                enum: ["GENERAL", "ACADEMIC", "EXAM", "EVENT"],
            },
            priority: { type: "string", enum: ["NORMAL", "IMPORTANT"] },
            expiryDate: {
                type: ["string", "null"],
                description:
                    "Only the notice expiry date in YYYY-MM-DD format, or null if not explicitly requested.",
            },
        },
        ["title", "description", "category", "priority", "expiryDate"]
    ),
    buildFunctionTool(
        "get_student_overview",
        "Get total, active and inactive student counts, class/section distribution, recent admissions, and gender breakdown.",
        {
            ...optionalScopeProps,
        }
    ),
    buildFunctionTool(
        "search_students",
        "Search students by student name or student ID. Returns limited safe fields.",
        {
            query: {
                type: "string",
                minLength: 1,
                maxLength: 100,
                description: "Student name or student ID search text.",
            },
            limit: { type: "integer", minimum: 1, maximum: 15 },
        },
        ["query"]
    ),
    buildFunctionTool(
        "get_student_insights",
        "Get a detailed read-only summary for one student: profile, payment summary and attendance summary. Include guardian details only when the administrator explicitly asks for guardian information.",
        {
            studentId: {
                type: "string",
                minLength: 1,
                maxLength: 60,
                description: "Student ID such as STU-2026-001.",
            },
            includeGuardian: {
                type: "boolean",
                description:
                    "Set true only when the administrator explicitly requests guardian information.",
            },
        },
        ["studentId"]
    ),
    buildFunctionTool(
        "get_attendance_overview",
        "Get attendance totals (recorded, present, absent, percentage) and class/section breakdown. Use date for a single day or dateFrom/dateTo for a range. Defaults to today when no date is given.",
        {
            date: {
                type: "string",
                maxLength: 10,
                description: "Single date in YYYY-MM-DD format.",
            },
            ...optionalDateProps,
            ...optionalScopeProps,
        }
    ),
    buildFunctionTool(
        "get_attendance_trend",
        "Get the daily attendance trend over a date range (defaults to the last 30 days, maximum 60 daily points and 366-day range).",
        {
            ...optionalDateProps,
            ...optionalScopeProps,
            maxDays: { type: "integer", minimum: 7, maximum: 60 },
        }
    ),
    buildFunctionTool(
        "get_low_attendance_students",
        "Get students whose attendance percentage is at or below a threshold, with a minimum number of recorded days. Supports class/section and date range filters.",
        {
            threshold: { type: "number", minimum: 0, maximum: 100 },
            minDays: { type: "integer", minimum: 1, maximum: 365 },
            limit: { type: "integer", minimum: 1, maximum: 25 },
            ...optionalDateProps,
            ...optionalScopeProps,
        }
    ),
    buildFunctionTool(
        "get_payment_overview",
        "Get total expected fees, total collected, total due, collection percentage, and counts of paid, partially paid, and unpaid students.",
        {
            ...optionalScopeProps,
        }
    ),
    buildFunctionTool(
        "get_payment_trend",
        "Get monthly fee collection totals from verified payments and student payment history. Defaults to the last 12 months.",
        {
            ...optionalDateProps,
        }
    ),
    buildFunctionTool(
        "get_due_students",
        "Get students with outstanding dues, sorted by highest due amount. Supports class/section filters and a result cap.",
        {
            ...optionalScopeProps,
            limit: { type: "integer", minimum: 1, maximum: 50 },
        }
    ),
    buildFunctionTool(
        "get_recent_payments",
        "Get recent verified payment records with safe display fields only.",
        {
            limit: { type: "integer", minimum: 1, maximum: 50 },
        }
    ),
    buildFunctionTool(
        "get_academic_overview",
        "Get academic years, total classes, sections, subjects, class-subject assignments, and teacher count."
    ),
    buildFunctionTool(
        "get_exam_overview",
        "Get the exam list, exam types, status breakdown, and latest exams.",
        {
            limit: { type: "integer", minimum: 1, maximum: 25 },
        }
    ),
    buildFunctionTool(
        "get_exam_result_summary",
        "Get an exam result summary: totals, pass/fail counts, pass percentage, grade distribution, GPA distribution, top performers, and subject averages. Uses finalized result snapshots or the existing grading configuration. Defaults to the latest exam.",
        {
            examId: optionalString("Exam ID such as EXM-001.", 60),
            classId: optionalString("Class ID filter. Requires sectionId.", 60),
            sectionId: optionalString(
                "Section ID filter. Requires classId.",
                60
            ),
        }
    ),
    buildFunctionTool(
        "get_routine_summary",
        "Get the class routine (subject, teacher, start/end time, class, section) for a weekday. School days are Saturday to Thursday.",
        {
            day: {
                type: "string",
                enum: [...ROUTINE_WEEKDAYS],
                description: "Weekday name, Saturday to Thursday.",
            },
            ...optionalScopeProps,
        }
    ),
    buildFunctionTool(
        "get_teacher_overview",
        "Get total, active and inactive teacher counts, designation distribution, and assignment summary."
    ),
    buildFunctionTool(
        "smart_search",
        "Search across school records by entity type. Returns compact grouped results with labels, subtitles, and frontend routes.",
        {
            query: {
                type: "string",
                minLength: 1,
                maxLength: 100,
                description: "Search text (1-100 characters).",
            },
            entity: {
                type: "string",
                enum: [
                    "all",
                    "students",
                    "teachers",
                    "notices",
                    "classes",
                    "subjects",
                    "exams",
                    "routines",
                ],
                description: "Entity type to search. Defaults to all.",
            },
        },
        ["query"]
    ),
    buildFunctionTool(
        "get_school_insights",
        "Get factual school insights calculated from current data: low attendance, classes with attendance concerns, outstanding dues, upcoming exams, active notices, lowest subject averages, and general statistics."
    ),
    buildFunctionTool(
        "generate_school_report",
        "Generate a structured report using validated read-only school data. Supported report types: student, attendance, payment, academic, school_overview. Optional filters are applied where relevant.",
        {
            reportType: {
                type: "string",
                enum: [
                    "student",
                    "attendance",
                    "payment",
                    "academic",
                    "school_overview",
                ],
            },
            classId: optionalString("Class ID filter.", 60),
            sectionId: optionalString(
                "Section ID filter (requires classId).",
                60
            ),
            dateFrom: {
                type: "string",
                maxLength: 10,
                description: "Start date in YYYY-MM-DD format.",
            },
            dateTo: {
                type: "string",
                maxLength: 10,
                description: "End date in YYYY-MM-DD format.",
            },
            examId: optionalString(
                "Exam ID filter for academic reports.",
                60
            ),
        },
        ["reportType"]
    ),
];

const TOOL_SCHEMA_MAP = new Map(
    AI_TOOLS.map((tool) => [tool.function.name, tool.function.parameters])
);

// ---------------------------------------------------------------------------
// Handlers map
// ---------------------------------------------------------------------------

const toolHandlers = {
    get_total_student_count: async () => {
        const totalStudents = await getTotalStudentCount();
        return {
            toolResult: { success: true, totalStudents },
            blocks: [
                buildMetricsBlock("Student Count", [
                    { label: "Total Students", value: totalStudents },
                ]),
            ],
        };
    },
    get_student_count_by_class: async () => {
        const rows = await getStudentCountByClass();
        const classCounts = rows.map((row) => ({
            className: row.className || "Unassigned",
            totalStudents: row.totalStudents || 0,
        }));
        return {
            toolResult: { success: true, classCounts },
            blocks: [
                buildChartBlock({
                    chartType: "bar",
                    title: "Students by Class",
                    labels: classCounts.map((row) => row.className),
                    series: [
                        {
                            name: "Students",
                            values: classCounts.map((row) => row.totalStudents),
                        },
                    ],
                }),
                buildTableBlock(
                    "Students by Class",
                    [
                        { key: "className", label: "Class" },
                        { key: "totalStudents", label: "Students" },
                    ],
                    classCounts,
                    "No class-wise student data found."
                ),
            ],
        };
    },
    get_published_notices: buildPublishedNoticesResult,
    get_student_overview: handleGetStudentOverview,
    search_students: handleSearchStudents,
    get_student_insights: handleGetStudentInsights,
    get_attendance_overview: handleGetAttendanceOverview,
    get_attendance_trend: handleGetAttendanceTrend,
    get_low_attendance_students: handleGetLowAttendanceStudents,
    get_payment_overview: handleGetPaymentOverview,
    get_payment_trend: handleGetPaymentTrend,
    get_due_students: handleGetDueStudents,
    get_recent_payments: handleGetRecentPayments,
    get_academic_overview: handleGetAcademicOverview,
    get_exam_overview: handleGetExamOverview,
    get_exam_result_summary: handleGetExamResultSummary,
    get_routine_summary: handleGetRoutineSummary,
    get_teacher_overview: handleGetTeacherOverview,
    smart_search: handleSmartSearch,
    get_school_insights: handleGetSchoolInsights,
    generate_school_report: handlerReport,
};

// ---------------------------------------------------------------------------
// Argument validation
// ---------------------------------------------------------------------------

const matchesType = (value, type) => {
    if (type === "null") return value === null;
    if (type === "string") return typeof value === "string";
    if (type === "boolean") return typeof value === "boolean";
    if (type === "number")
        return typeof value === "number" && Number.isFinite(value);
    if (type === "integer")
        return typeof value === "number" && Number.isInteger(value);
    if (type === "array") return Array.isArray(value);
    if (type === "object")
        return value !== null && typeof value === "object" && !Array.isArray(value);
    return false;
};

export const validateToolArguments = (toolName, rawArgs) => {
    const schema = TOOL_SCHEMA_MAP.get(toolName);

    if (!schema) {
        throw new ToolValidationError("This tool is not authorized.");
    }

    const args = rawArgs === undefined || rawArgs === null ? {} : rawArgs;

    if (
        typeof args !== "object" ||
        Array.isArray(args)
    ) {
        throw new ToolValidationError("Tool arguments must be an object.");
    }

    const properties = schema.properties || {};

    for (const key of Object.keys(args)) {
        if (!Object.prototype.hasOwnProperty.call(properties, key)) {
            throw new ToolValidationError(`Unknown argument: ${key}.`);
        }
    }

    for (const requiredKey of schema.required || []) {
        if (args[requiredKey] === undefined) {
            throw new ToolValidationError(`${requiredKey} is required.`);
        }
    }

    for (const [key, definition] of Object.entries(properties)) {
        const value = args[key];

        if (value === undefined) continue;

        const allowedTypes = Array.isArray(definition.type)
            ? definition.type
            : [definition.type];

        if (!allowedTypes.some((type) => matchesType(value, type))) {
            throw new ToolValidationError(`Invalid value for ${key}.`);
        }

        if (value === null) continue;

        if (typeof value === "string") {
            if (
                definition.minLength !== undefined &&
                value.length < definition.minLength
            ) {
                throw new ToolValidationError(
                    `${key} must be at least ${definition.minLength} character(s).`
                );
            }
            if (
                definition.maxLength !== undefined &&
                value.length > definition.maxLength
            ) {
                throw new ToolValidationError(
                    `${key} cannot exceed ${definition.maxLength} characters.`
                );
            }
            if (value.trim() === "" && definition.minLength) {
                throw new ToolValidationError(`${key} cannot be empty.`);
            }
        }

        if (typeof value === "number") {
            if (
                definition.minimum !== undefined &&
                value < definition.minimum
            ) {
                throw new ToolValidationError(
                    `${key} must be at least ${definition.minimum}.`
                );
            }
            if (
                definition.maximum !== undefined &&
                value > definition.maximum
            ) {
                throw new ToolValidationError(
                    `${key} cannot exceed ${definition.maximum}.`
                );
            }
        }

        if (definition.enum && !definition.enum.includes(value)) {
            throw new ToolValidationError(
                `${key} must be one of: ${definition.enum.join(", ")}.`
            );
        }
    }

    return args;
};

// Execute one authorized read-only tool call.
export const executeTool = async (toolCall) => {
    const toolName = toolCall?.function?.name;

    if (typeof toolName !== "string" || !toolName) {
        return {
            toolResult: {
                success: false,
                error: "Invalid tool call.",
            },
            blocks: [],
        };
    }

    if (!TOOL_SCHEMA_MAP.has(toolName)) {
        return {
            toolResult: {
                success: false,
                error: "This tool is not authorized.",
            },
            blocks: [],
        };
    }

    if (toolName === "prepare_notice_draft") {
        return {
            toolResult: {
                success: false,
                error: "Notice drafts are handled separately.",
            },
            blocks: [],
        };
    }

    const handler = toolHandlers[toolName];

    if (!handler) {
        return {
            toolResult: {
                success: false,
                error: "This tool is not authorized.",
            },
            blocks: [],
        };
    }

    let rawArgs;

    try {
        const argumentsValue = toolCall?.function?.arguments;

        if (argumentsValue === undefined || argumentsValue === null || argumentsValue === "") {
            rawArgs = {};
        } else if (typeof argumentsValue === "string") {
            rawArgs = JSON.parse(argumentsValue);
        } else if (
            typeof argumentsValue === "object" &&
            !Array.isArray(argumentsValue)
        ) {
            rawArgs = argumentsValue;
        } else {
            throw new ToolValidationError("Tool arguments must be a JSON object.");
        }
    } catch (error) {
        return {
            toolResult: {
                success: false,
                error:
                    error instanceof ToolValidationError
                        ? error.message
                        : "Tool arguments are not valid JSON.",
            },
            blocks: [],
        };
    }

    try {
        const args = validateToolArguments(toolName, rawArgs);
        const result = await handler(args);

        return {
            toolResult: result?.toolResult || {
                success: false,
                error: "Tool returned no result.",
            },
            blocks: Array.isArray(result?.blocks) ? result.blocks : [],
        };
    } catch (error) {
        if (error instanceof ToolValidationError) {
            return {
                toolResult: { success: false, error: error.message },
                blocks: [],
            };
        }

        console.error(`AI tool "${toolName}" failed:`, error.message);

        return {
            toolResult: {
                success: false,
                error: "Unable to retrieve this information right now.",
            },
            blocks: [],
        };
    }
};

// Strip any non-JSON fields and guarantee a bounded serialized size for model
// tool messages so oversized results can never blow up the model context.
export const serializeToolResultForModel = (
    toolResult,
    maxCharacters = 12000
) => {
    let serialized;

    try {
        serialized = JSON.stringify(toolResult ?? {});
    } catch {
        serialized = JSON.stringify({
            success: false,
            error: "Tool result could not be serialized.",
        });
    }

    if (serialized.length <= maxCharacters) return serialized;

    const compact = {
        ...(toolResult || {}),
        truncated: true,
        note: "Result truncated to fit context limits.",
    };

    // Drop the largest array fields first until it fits.
    const arrayKeys = Object.keys(compact)
        .filter((key) => Array.isArray(compact[key]))
        .sort((a, b) => compact[b].length - compact[a].length);

    for (const key of arrayKeys) {
        const list = compact[key];
        const reduced = [];
        let running = JSON.stringify(compact).length;

        for (const item of list) {
            const addition = JSON.stringify(item).length;
            if (running + addition > maxCharacters - 200) break;
            reduced.push(item);
            running += addition;
        }

        compact[key] = reduced;
        if (JSON.stringify(compact).length <= maxCharacters) break;
    }

    serialized = JSON.stringify(compact).slice(0, maxCharacters);
    return serialized;
};
