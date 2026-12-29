import { createHash } from "node:crypto";

import {
    createManyNotifications,
    getNotificationUserIdsByDedupeKey,
} from "./notification.model.js";

import {
    getActiveUserIdsByRole,
    getActiveUserIdsByRoles,
    getStudentAndParentRecipientMap,
    getStudentAndParentRecipients,
    getStudentAndParentRecipientsByClassSection,
    getExamResultRecipients,
} from "./notification.recipients.js";

const uniqueStrings = (values = []) => [
    ...new Set(
        values
            .filter((value) => typeof value === "string" && value.trim())
            .map((value) => value.trim())
    ),
];

const cleanText = (value) =>
    value === undefined || value === null ? "" : String(value).trim();

const oneLine = (value) => cleanText(value).replace(/\s+/g, " ");

const truncate = (value, maxLength) => {
    const text = oneLine(value);

    if (text.length <= maxLength) {
        return text;
    }

    return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
};

const formatLabel = (value) =>
    cleanText(value).replace(/_/g, " ").toLowerCase();

const formatAmount = (value) => {
    const amount = Number(value);

    return Number.isFinite(amount) ? amount.toFixed(2) : "0.00";
};

const formatDueDate = (value) => {
    if (!value) return "";

    const date = value instanceof Date ? value : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return cleanText(value);
    }

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const toIsoString = (value) => {
    if (!value) return null;

    const date = value instanceof Date ? value : new Date(value);

    return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const buildDocs = (userIds = [], payload) =>
    uniqueStrings(userIds).map((userId) => ({
        ...payload,
        userId,
    }));

const logEventError = (eventName, error) => {
    console.error(
        `Notification (${eventName}) failed:`,
        error?.message || error
    );
};

// ---------------------------------------------------------------------------
// Notice
// ---------------------------------------------------------------------------
export const notifyNoticePublished = async (notice) => {
    try {
        if (
            !notice ||
            notice.status !== "PUBLISHED" ||
            !cleanText(notice.noticeId)
        ) {
            return;
        }

        const recipients = await getActiveUserIdsByRoles([
            "STUDENT",
            "TEACHER",
            "PARENT",
        ]);

        if (recipients.length === 0) {
            return;
        }

        const heading = truncate(notice.title, 110);
        const excerpt = truncate(notice.description, 280);
        const title =
            notice.priority === "IMPORTANT"
                ? "Important notice published"
                : "New notice published";
        const message = truncate(
            excerpt ? `${heading}: ${excerpt}` : heading || "A new notice has been published.",
            1000
        );

        await createManyNotifications(
            buildDocs(recipients, {
                type: "NOTICE",
                title,
                message,
                link: "/notices",
                metadata: {
                    noticeId: cleanText(notice.noticeId),
                    category: cleanText(notice.category),
                    priority: cleanText(notice.priority) || "NORMAL",
                },
                dedupeKey: `notice:${cleanText(notice.noticeId)}:published`,
            })
        );
    } catch (error) {
        logEventError("notice published", error);
    }
};

// ---------------------------------------------------------------------------
// Activity
// ---------------------------------------------------------------------------
const getActivityId = (activity) => {
    if (!activity) return "";
    if (activity._id) return activity._id.toString();
    return cleanText(activity.activityId);
};

export const notifyActivityPublished = async (activity) => {
    try {
        const activityId = getActivityId(activity);

        if (!activityId || activity.status !== "PUBLISHED") {
            return;
        }

        const recipients = await getActiveUserIdsByRoles([
            "STUDENT",
            "TEACHER",
            "PARENT",
        ]);

        if (recipients.length === 0) {
            return;
        }

        const activityName = truncate(activity.title, 110) || "A new school activity";
        const when = [cleanText(activity.activityDate), cleanText(activity.startTime)]
            .filter(Boolean)
            .join(" ");
        const venue = cleanText(activity.venue);
        const details = [
            when ? `on ${when}` : "",
            venue ? `at ${venue}` : "",
        ]
            .filter(Boolean)
            .join(" ");
        const message = truncate(
            `${activityName}${details ? ` ${details}` : ""}.`,
            1000
        );

        await createManyNotifications(
            buildDocs(recipients, {
                type: "ACTIVITY",
                title: "New activity published",
                message,
                link: "/activities",
                metadata: {
                    activityId,
                    category: cleanText(activity.category),
                    activityDate: cleanText(activity.activityDate),
                },
                dedupeKey: `activity:${activityId}:published`,
            })
        );
    } catch (error) {
        logEventError("activity published", error);
    }
};

export const notifyActivityCancelled = async (activity) => {
    try {
        const activityId = getActivityId(activity);

        if (!activityId) {
            return;
        }

        // Only notify users who received the original publication notice.
        const audience = await getNotificationUserIdsByDedupeKey(
            `activity:${activityId}:published`
        );

        if (audience.length === 0) {
            return;
        }

        const activityName = truncate(activity.title, 110) || "The activity";

        await createManyNotifications(
            buildDocs(audience, {
                type: "ACTIVITY",
                title: "Activity cancelled",
                message: truncate(`${activityName} has been cancelled.`, 1000),
                link: "/activities",
                metadata: {
                    activityId,
                    category: cleanText(activity.category),
                    activityDate: cleanText(activity.activityDate),
                    status: "CANCELLED",
                },
                dedupeKey: `activity:${activityId}:cancelled`,
            })
        );
    } catch (error) {
        logEventError("activity cancelled", error);
    }
};

// ---------------------------------------------------------------------------
// Homework
// ---------------------------------------------------------------------------
const buildHomeworkDocs = (recipients, payload) => [
    ...buildDocs(recipients.studentUserIds, {
        ...payload,
        link: "/student-dashboard/homework",
    }),
    ...buildDocs(recipients.parentUserIds, {
        ...payload,
        link: "/parent-dashboard/homework",
    }),
];

export const notifyHomeworkCreated = async (homework) => {
    try {
        const homeworkId = cleanText(homework?.homeworkId);

        if (!homeworkId || homework?.status !== "PUBLISHED") {
            return;
        }

        const recipients = await getStudentAndParentRecipientsByClassSection(
            homework.classId,
            homework.sectionId
        );

        if (
            recipients.studentUserIds.length === 0 &&
            recipients.parentUserIds.length === 0
        ) {
            return;
        }

        const title = truncate(homework.title, 110) || "New homework";
        const dueDate = formatDueDate(homework.dueDate);
        const description = truncate(homework.description, 240);
        const message = truncate(
            `${title}.${dueDate ? ` Due ${dueDate}.` : ""}${
                description ? ` ${description}` : ""
            }`,
            1000
        );

        const docs = buildHomeworkDocs(recipients, {
            type: "HOMEWORK",
            title: "New homework assigned",
            message,
            metadata: {
                homeworkId,
                classId: cleanText(homework.classId),
                sectionId: cleanText(homework.sectionId),
                subjectId: cleanText(homework.subjectId),
                dueDate: toIsoString(homework.dueDate),
            },
            dedupeKey: `homework:${homeworkId}:published`,
        });

        await createManyNotifications(docs);
    } catch (error) {
        logEventError("homework created", error);
    }
};

export const notifyHomeworkUpdated = async (homework) => {
    try {
        const homeworkId = cleanText(homework?.homeworkId);

        if (!homeworkId || homework?.status !== "PUBLISHED") {
            return;
        }

        const recipients = await getStudentAndParentRecipientsByClassSection(
            homework.classId,
            homework.sectionId
        );

        if (
            recipients.studentUserIds.length === 0 &&
            recipients.parentUserIds.length === 0
        ) {
            return;
        }

        const dueIso = toIsoString(homework.dueDate);
        const signature = createHash("sha1")
            .update(`${cleanText(homework.description)}\u0000${dueIso || ""}`)
            .digest("hex")
            .slice(0, 16);
        const dueDate = formatDueDate(homework.dueDate);
        const title = truncate(homework.title, 110) || "Homework";
        const message = truncate(
            `${title}: instructions or deadline were updated.${
                dueDate ? ` Due ${dueDate}.` : ""
            }`,
            1000
        );

        const docs = buildHomeworkDocs(recipients, {
            type: "HOMEWORK",
            title: "Homework updated",
            message,
            metadata: {
                homeworkId,
                classId: cleanText(homework.classId),
                sectionId: cleanText(homework.sectionId),
                subjectId: cleanText(homework.subjectId),
                dueDate: dueIso,
                event: "UPDATED",
            },
            dedupeKey: `homework:${homeworkId}:updated:${signature}`,
        });

        await createManyNotifications(docs);
    } catch (error) {
        logEventError("homework updated", error);
    }
};

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------
const appendAttendanceDocs = (docs, { recipientInfo, record, event, title, studentMessage, parentMessage, previousStatus }) => {
    const attendanceId = cleanText(record?.attendanceId);
    const studentId = cleanText(record?.studentId);
    const status = cleanText(record?.status).toUpperCase();
    const date = cleanText(record?.date) || "the selected date";
    const studentName =
        cleanText(recipientInfo?.studentName) ||
        cleanText(record?.studentName) ||
        "Student";

    if (!attendanceId || !studentId || !status) {
        return;
    }

    let dedupeKey;

    if (event === "CORRECTION") {
        const versionValue =
            record?.correctedAt || record?.updatedAt || new Date();
        const versionDate =
            versionValue instanceof Date ? versionValue : new Date(versionValue);
        const version = Number.isNaN(versionDate.getTime())
            ? Date.now()
            : versionDate.getTime();
        const previous = cleanText(previousStatus || record?.previousStatus).toUpperCase();

        dedupeKey = `attendance:${attendanceId}:correction:${version}:${previous || "UNKNOWN"}:${status}`;
    } else {
        dedupeKey = `attendance:${attendanceId}:submitted:${status}`;
    }

    const metadata = {
        attendanceId,
        studentId,
        date,
        status,
        event,
    };

    if (event === "CORRECTION") {
        metadata.previousStatus =
            cleanText(previousStatus || record?.previousStatus).toUpperCase() ||
            null;
    }

    const shared = {
        type: "ATTENDANCE",
        title,
        metadata,
        dedupeKey,
    };

    for (const userId of uniqueStrings(recipientInfo?.studentUserIds || [])) {
        docs.push({
            ...shared,
            userId,
            message: truncate(studentMessage(studentName, date), 1000),
            link: "/student-dashboard/attendance",
        });
    }

    for (const userId of uniqueStrings(recipientInfo?.parentUserIds || [])) {
        docs.push({
            ...shared,
            userId,
            message: truncate(parentMessage(studentName, date), 1000),
            link: "/parent-dashboard/attendance",
        });
    }
};

export const notifyAttendanceSubmitted = async (records) => {
    try {
        const absentRecords = (Array.isArray(records) ? records : []).filter(
            (record) =>
                record &&
                cleanText(record.attendanceId) &&
                cleanText(record.studentId) &&
                cleanText(record.status).toUpperCase() === "ABSENT"
        );

        if (absentRecords.length === 0) {
            return;
        }

        const recipientMap = await getStudentAndParentRecipientMap(
            absentRecords.map((record) => record.studentId)
        );
        const docs = [];

        for (const record of absentRecords) {
            appendAttendanceDocs(docs, {
                recipientInfo: recipientMap.get(record.studentId),
                record,
                event: "SUBMITTED",
                title: "Attendance marked absent",
                studentMessage: (studentName, date) =>
                    `You were marked absent on ${date}.`,
                parentMessage: (studentName, date) =>
                    `${studentName} was marked absent on ${date}.`,
            });
        }

        if (docs.length > 0) {
            await createManyNotifications(docs);
        }
    } catch (error) {
        logEventError("attendance submitted", error);
    }
};

export const notifyAttendanceCorrection = async (
    updatedRecord,
    previousStatusParam
) => {
    try {
        if (!updatedRecord) {
            return;
        }

        const status = cleanText(updatedRecord.status).toUpperCase();
        const previousStatus = cleanText(
            previousStatusParam ?? updatedRecord.previousStatus
        ).toUpperCase();

        // Only meaningful status changes are notified.
        if (
            !["PRESENT", "ABSENT"].includes(status) ||
            !previousStatus ||
            previousStatus === status
        ) {
            return;
        }

        const studentId = cleanText(updatedRecord.studentId);

        if (!studentId || !cleanText(updatedRecord.attendanceId)) {
            return;
        }

        const recipientMap = await getStudentAndParentRecipientMap([studentId]);
        const recipientInfo = recipientMap.get(studentId);
        const docs = [];
        const title =
            status === "ABSENT"
                ? "Attendance marked absent"
                : "Attendance corrected to present";

        appendAttendanceDocs(docs, {
            recipientInfo,
            record: updatedRecord,
            event: "CORRECTION",
            title,
            previousStatus,
            studentMessage: (studentName, date) =>
                `Your attendance for ${date} was corrected from ${previousStatus} to ${status}.`,
            parentMessage: (studentName, date) =>
                `${studentName}'s attendance for ${date} was corrected from ${previousStatus} to ${status}.`,
        });

        if (docs.length > 0) {
            await createManyNotifications(docs);
        }
    } catch (error) {
        logEventError("attendance correction", error);
    }
};

// ---------------------------------------------------------------------------
// Leave
// ---------------------------------------------------------------------------
export const notifyLeaveSubmitted = async (leave) => {
    try {
        const leaveId = cleanText(leave?.leaveId);

        if (!leaveId) {
            return;
        }

        const recipients = await getActiveUserIdsByRole("ADMIN");

        if (recipients.length === 0) {
            return;
        }

        const applicantName = truncate(leave.applicantName, 100) || "An applicant";
        const applicantRole = formatLabel(leave.applicantRole) || "user";
        const leaveType = formatLabel(leave.leaveType) || "leave";
        const childName = truncate(leave.childName, 100);
        const reason = truncate(leave.reason, 240);
        const subject = childName
            ? `${applicantName} (${applicantRole}) applied for ${childName}'s ${leaveType} leave`
            : `${applicantName} (${applicantRole}) applied for ${leaveType} leave`;
        const message = truncate(
            `${subject} from ${cleanText(leave.startDate)} to ${cleanText(
                leave.endDate
            )}.${reason ? ` Reason: ${reason}` : ""}`,
            1000
        );

        await createManyNotifications(
            buildDocs(recipients, {
                type: "LEAVE",
                title: "New leave application",
                message,
                link: "/dashboard/leaves",
                metadata: {
                    leaveId,
                    applicantId: cleanText(leave.applicantId),
                    applicantRole: cleanText(leave.applicantRole),
                    childStudentId: cleanText(leave.childStudentId) || null,
                    leaveType: cleanText(leave.leaveType),
                    startDate: cleanText(leave.startDate),
                    endDate: cleanText(leave.endDate),
                    status: "PENDING",
                },
                dedupeKey: `leave:${leaveId}:submitted`,
            })
        );
    } catch (error) {
        logEventError("leave submitted", error);
    }
};

export const notifyLeaveReviewed = async (leave) => {
    try {
        const leaveId = cleanText(leave?.leaveId);
        const applicantId = cleanText(leave?.applicantId);
        const status = cleanText(leave?.status).toUpperCase();

        if (
            !leaveId ||
            !applicantId ||
            !["APPROVED", "REJECTED"].includes(status)
        ) {
            return;
        }

        const role = cleanText(leave.applicantRole).toUpperCase();
        const link =
            role === "PARENT"
                ? "/parent-dashboard/leaves"
                : role === "TEACHER"
                  ? "/teacher-dashboard/leaves"
                  : "/dashboard/leaves";
        const leaveType = formatLabel(leave.leaveType) || "leave";
        const childName = truncate(leave.childName, 100);
        const statusLabel = status.toLowerCase();
        const rejectionReason = truncate(leave.rejectionReason, 300);
        const subject = childName
            ? `Your leave application for ${childName} (${leaveType} leave, ${cleanText(
                  leave.startDate
              )} to ${cleanText(leave.endDate)})`
            : `Your ${leaveType} leave application from ${cleanText(
                  leave.startDate
              )} to ${cleanText(leave.endDate)}`;
        const message = truncate(
            `${subject} was ${statusLabel}.${
                status === "REJECTED" && rejectionReason
                    ? ` Reason: ${rejectionReason}`
                    : ""
            }`,
            1000
        );

        await createManyNotifications(
            buildDocs([applicantId], {
                type: "LEAVE",
                title:
                    status === "APPROVED"
                        ? "Leave application approved"
                        : "Leave application rejected",
                message,
                link,
                metadata: {
                    leaveId,
                    status,
                    rejectionReason: cleanText(leave.rejectionReason) || "",
                    childStudentId: cleanText(leave.childStudentId) || null,
                },
                dedupeKey: `leave:${leaveId}:reviewed:${status}`,
            })
        );
    } catch (error) {
        logEventError("leave reviewed", error);
    }
};

// ---------------------------------------------------------------------------
// Payment
// ---------------------------------------------------------------------------
const buildPaymentDocs = (recipients, payload) => [
    ...buildDocs(recipients.studentUserIds, {
        ...payload,
        link: "/student-dashboard/payments",
    }),
    ...buildDocs(recipients.parentUserIds, {
        ...payload,
        link: "/parent-dashboard",
    }),
];

export const notifyAdminPaymentSuccess = async ({
    student,
    paymentEntry,
    paymentStatus,
} = {}) => {
    try {
        const paymentId = cleanText(
            paymentEntry?.paymentId || paymentEntry?.transactionId
        );
        const studentId = cleanText(student?.studentId);

        if (!paymentId || !studentId) {
            return;
        }

        const recipients = await getStudentAndParentRecipients(studentId);

        if (
            recipients.studentUserIds.length === 0 &&
            recipients.parentUserIds.length === 0
        ) {
            return;
        }

        const studentName =
            cleanText(student?.name) || recipients.studentName || "Student";
        const amount = formatAmount(paymentEntry?.amount);
        const feeType = cleanText(paymentEntry?.feeType) || "School Fee";
        const receiptNumber = cleanText(paymentEntry?.receiptNumber);
        const message = truncate(
            `Payment of BDT ${amount} for ${feeType} was recorded for ${studentName}.${
                receiptNumber ? ` Receipt: ${receiptNumber}.` : ""
            }`,
            1000
        );

        await createManyNotifications(
            buildPaymentDocs(recipients, {
                type: "PAYMENT",
                title: "Payment received",
                message,
                metadata: {
                    paymentId,
                    transactionId: cleanText(paymentEntry?.transactionId) || paymentId,
                    studentId,
                    amount: Number.isFinite(Number(paymentEntry?.amount))
                        ? Number(paymentEntry.amount)
                        : null,
                    feeType,
                    receiptNumber: receiptNumber || null,
                    paymentStatus: cleanText(paymentStatus) || null,
                    source: "ADMIN",
                },
                dedupeKey: `payment:${paymentId}:success`,
            })
        );
    } catch (error) {
        logEventError("admin payment", error);
    }
};

export const notifyOnlinePaymentSuccess = async (payment) => {
    try {
        if (cleanText(payment?.status).toUpperCase() !== "SUCCESS") {
            return;
        }

        const transactionId = cleanText(
            payment?.transactionId || payment?.paymentId
        );
        const studentId = cleanText(payment?.studentId);

        if (!transactionId || !studentId) {
            return;
        }

        const recipients = await getStudentAndParentRecipients(studentId);

        if (
            recipients.studentUserIds.length === 0 &&
            recipients.parentUserIds.length === 0
        ) {
            return;
        }

        const studentName =
            recipients.studentName ||
            cleanText(payment?.studentName) ||
            cleanText(payment?.paymentSnapshot?.studentName) ||
            "Student";
        const amount = formatAmount(payment?.amount);
        const feeType = cleanText(payment?.feeType) || "School Fee";
        const receiptNumber = cleanText(payment?.receiptNumber);
        const message = truncate(
            `Payment of BDT ${amount} for ${feeType} was successful for ${studentName}.${
                receiptNumber ? ` Receipt: ${receiptNumber}.` : ""
            }`,
            1000
        );

        await createManyNotifications(
            buildPaymentDocs(recipients, {
                type: "PAYMENT",
                title: "Payment successful",
                message,
                metadata: {
                    paymentId: transactionId,
                    transactionId,
                    studentId,
                    amount: Number.isFinite(Number(payment?.amount))
                        ? Number(payment.amount)
                        : null,
                    feeType,
                    receiptNumber: receiptNumber || null,
                    paymentStatus: "SUCCESS",
                    source: "ONLINE",
                },
                dedupeKey: `payment:${transactionId}:success`,
            })
        );
    } catch (error) {
        logEventError("online payment", error);
    }
};

// ---------------------------------------------------------------------------
// Exam / Results
// ---------------------------------------------------------------------------
export const notifyResultsPublished = async ({
    exam,
    combination,
    summary,
} = {}) => {
    try {
        const examId = cleanText(exam?.examId);
        const classId = cleanText(combination?.classId || summary?.classId);
        const sectionId = cleanText(combination?.sectionId || summary?.sectionId);

        if (
            !examId ||
            !classId ||
            !sectionId ||
            cleanText(summary?.status).toUpperCase() !== "PUBLISHED"
        ) {
            return;
        }

        const recipients = await getExamResultRecipients({
            summary,
            combination,
        });

        if (
            recipients.studentUserIds.length === 0 &&
            recipients.parentUserIds.length === 0
        ) {
            return;
        }

        const examName = truncate(exam?.name, 110) || "Exam";
        const className = cleanText(combination?.className || summary?.className);
        const sectionName = cleanText(
            combination?.sectionName || summary?.sectionName
        );
        const classLabel = [className, sectionName].filter(Boolean).join(" - ");
        const message = truncate(
            `${examName} results${classLabel ? ` for ${classLabel}` : ""} have been published.`,
            1000
        );
        const metadata = {
            examId,
            classId,
            sectionId,
            className,
            sectionName,
        };
        const dedupeKey = `exam:${examId}:result:${classId}:${sectionId}:published`;
        const docs = [
            ...buildDocs(recipients.studentUserIds, {
                type: "EXAM",
                title: "Exam results published",
                message,
                link: "/student-dashboard/results",
                metadata,
                dedupeKey,
            }),
            ...buildDocs(recipients.parentUserIds, {
                type: "EXAM",
                title: "Exam results published",
                message,
                link: "/parent-dashboard/results",
                metadata,
                dedupeKey,
            }),
        ];

        if (docs.length > 0) {
            await createManyNotifications(docs);
        }
    } catch (error) {
        logEventError("results published", error);
    }
};

export const notifyEditRequestCreated = async ({
    request,
    examName,
    subjectName,
} = {}) => {
    try {
        const requestId = cleanText(request?.requestId);

        if (!requestId) {
            return;
        }

        const recipients = await getActiveUserIdsByRole("ADMIN");

        if (recipients.length === 0) {
            return;
        }

        const teacherName = truncate(request?.teacherName, 100) || "A teacher";
        const examLabel = truncate(examName || request?.examName, 100) || "an exam";
        const classLabel = [
            cleanText(request?.className),
            cleanText(request?.sectionName),
        ]
            .filter(Boolean)
            .join(" - ");
        const subjectLabel =
            truncate(subjectName, 80) || cleanText(request?.subjectId) || "a subject";
        const reason = truncate(request?.reason, 240);
        const message = truncate(
            `${teacherName} requested a marks edit for ${examLabel}${
                classLabel ? ` (${classLabel})` : ""
            }, ${subjectLabel}.${reason ? ` Reason: ${reason}` : ""}`,
            1000
        );

        await createManyNotifications(
            buildDocs(recipients, {
                type: "EXAM",
                title: "New marks edit request",
                message,
                link: "/dashboard/results/edit-requests",
                metadata: {
                    requestId,
                    examId: cleanText(request?.examId),
                    classId: cleanText(request?.classId),
                    sectionId: cleanText(request?.sectionId),
                    subjectId: cleanText(request?.subjectId),
                    teacherUserId: cleanText(request?.teacherUserId),
                },
                dedupeKey: `exam:edit-request:${requestId}:created`,
            })
        );
    } catch (error) {
        logEventError("edit request created", error);
    }
};

export const notifyEditRequestReviewed = async ({
    request,
    action,
    reviewNote,
    subjectName,
} = {}) => {
    try {
        const requestId = cleanText(request?.requestId);
        const teacherUserId = cleanText(request?.teacherUserId);
        const cleanAction = cleanText(action).toUpperCase();

        if (
            !requestId ||
            !teacherUserId ||
            !["APPROVED", "REJECTED"].includes(cleanAction)
        ) {
            return;
        }

        const examLabel =
            truncate(request?.examName, 100) || "Exam";
        const classLabel = [
            cleanText(request?.className),
            cleanText(request?.sectionName),
        ]
            .filter(Boolean)
            .join(" - ");
        const subjectLabel =
            truncate(subjectName, 80) ||
            cleanText(request?.subjectId) ||
            "a subject";
        const note =
            cleanText(reviewNote) || cleanText(request?.reviewNote);
        const message = truncate(
            `${examLabel}${classLabel ? ` (${classLabel})` : ""} marks edit request for ${subjectLabel} was ${cleanAction.toLowerCase()}.${
                note ? ` Note: ${truncate(note, 300)}` : ""
            }`,
            1000
        );

        await createManyNotifications(
            buildDocs([teacherUserId], {
                type: "EXAM",
                title:
                    cleanAction === "APPROVED"
                        ? "Edit request approved"
                        : "Edit request rejected",
                message,
                link: "/teacher-dashboard/results/edit-requests",
                metadata: {
                    requestId,
                    examId: cleanText(request?.examId),
                    classId: cleanText(request?.classId),
                    sectionId: cleanText(request?.sectionId),
                    subjectId: cleanText(request?.subjectId),
                    status: cleanAction,
                },
                dedupeKey: `exam:edit-request:${requestId}:reviewed:${cleanAction}`,
            })
        );
    } catch (error) {
        logEventError("edit request reviewed", error);
    }
};
