// Professional A4 portrait marksheet PDF (generated with pdfkit).
//
// Renders the PUBLISHED grading snapshot exactly as stored by the Result
// Management system — no grades or totals are recalculated here. Layout:
//   header (logo + school + title/exam/year) → student info box →
//   subject-wise table (header repeats on page breaks) → summary →
//   footer (publication date, signatures, seal, system-generated note).
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";

const SCHOOL_NAME = "School Diary";

// School Diary Indigo palette.
const INDIGO = "#3730A3";
const TEXT = "#1F2937";
const MUTED = "#6B7280";
const BORDER = "#E5E7EB";
const LIGHT = "#F8F7FF";
const WHITE = "#FFFFFF";

// Existing project logo (web/public/images/logo.png).
const LOGO_PATH = fileURLToPath(
    new URL("../../../../web/public/images/logo.png", import.meta.url)
);

// A4 portrait (points).
const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 40;
const CONTENT_W = PAGE_W - MARGIN * 2;
// Keep the signature/footer area on the same page when possible.
const BOTTOM_LIMIT = PAGE_H - 46;

const TABLE_W = 515;
const TABLE_PAD = 6;
const ROW_MIN_H = 22;

const COLUMNS = [
    { label: "Subject", align: "left", w: 155 },
    { label: "Full Marks", align: "right", w: 58 },
    { label: "Obtained Marks", align: "right", w: 70 },
    { label: "Percentage", align: "right", w: 64 },
    { label: "Grade", align: "center", w: 44 },
    { label: "Grade Point", align: "right", w: 62 },
    { label: "Result", align: "center", w: 62 },
];

// Filename: StudentName_ExamName_AcademicYear_Marksheet.pdf (sanitized).
const sanitizeSegment = (value) =>
    String(value ?? "")
        .replace(/[^A-Za-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 60);

const buildFilename = (studentName, examName, academicYearName) => {
    const parts = [studentName, examName, academicYearName]
        .map(sanitizeSegment)
        .filter(Boolean);

    if (parts.length === 0) return "Marksheet.pdf";

    return `${parts.join("_")}_Marksheet.pdf`;
};

const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    });
};

const formatExamPeriod = (startDate, endDate) => {
    const start = formatDate(startDate);
    const end = formatDate(endDate);

    if (start === end) return start;
    return `${start} — ${end}`;
};

/**
 * Generate the marksheet PDF buffer for a published result.
 *
 * @param {{ published: object, student: object }} data
 *   `published` is the PUBLISHED result payload built by result.service.js
 *   (exam + classSection + student row with the grading snapshot values).
 * @returns {Promise<{ buffer: Buffer, filename: string }>}
 */
export const generateMarksheetPdf = async ({ published, student }) => {
    const row = published.result;
    const classSection = published.classSection;

    const filename = buildFilename(
        row.name || student.name,
        published.examName,
        published.academicYearName
    );

    const doc = new PDFDocument({
        size: "A4",
        margin: MARGIN,
        // Uncompressed streams keep the text extractable/searchable and
        // let the integration tests assert the rendered content.
        compress: false,
        info: {
            Title: filename,
            Author: SCHOOL_NAME,
            Subject: "Academic Marksheet",
            Creator: SCHOOL_NAME,
        },
    });

    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    const finished = new Promise((resolve) => doc.on("end", resolve));

    let y = MARGIN;

    const ensureSpace = (needed) => {
        if (y + needed > BOTTOM_LIMIT) {
            doc.addPage();
            y = MARGIN;
        }
    };

    // ---------------------------------------------------------------------
    // Header: logo + school identity, document title, exam + academic year
    // ---------------------------------------------------------------------
    if (fs.existsSync(LOGO_PATH)) {
        doc.image(LOGO_PATH, MARGIN, y, { width: 46, height: 46 });
    }

    const identityX = MARGIN + 58;

    doc.font("Helvetica-Bold").fontSize(17).fillColor(INDIGO);
    doc.text(SCHOOL_NAME, identityX, y + 2, { width: 250 });

    doc.font("Helvetica").fontSize(8.5).fillColor(MUTED);
    doc.text("Official Academic Record", identityX, y + 25, { width: 250 });

    const titleX = MARGIN + CONTENT_W - 280;

    doc.font("Helvetica-Bold").fontSize(13).fillColor(INDIGO);
    doc.text("ACADEMIC MARKSHEET", titleX, y + 1, {
        width: 280,
        align: "right",
    });

    doc.font("Helvetica").fontSize(9).fillColor(TEXT);
    doc.text(`Exam: ${published.examName}`, titleX, y + 21, {
        width: 280,
        align: "right",
    });

    doc.font("Helvetica").fontSize(9).fillColor(MUTED);
    doc.text(`Academic Year: ${published.academicYearName}`, titleX, y + 35, {
        width: 280,
        align: "right",
    });

    y += 58;
    doc.rect(MARGIN, y, CONTENT_W, 2).fill(INDIGO);
    y += 16;

    // ---------------------------------------------------------------------
    // Student information box (2 columns × 4 rows)
    // ---------------------------------------------------------------------
    const infoFields = [
        ["Student Name", row.name || student.name || "—"],
        ["Student ID", row.studentId || student.studentId || "—"],
        ["Class", classSection.className || "—"],
        ["Section", classSection.sectionName || "—"],
        ["Roll Number", row.rollNumber || student.rollNumber || "—"],
        ["Exam Name", published.examName || "—"],
        ["Academic Year", published.academicYearName || "—"],
        [
            "Exam Period",
            formatExamPeriod(published.startDate, published.endDate),
        ],
    ];

    const infoCellH = 30;
    const infoBoxH = infoCellH * 4;
    const infoColW = CONTENT_W / 2;

    ensureSpace(infoBoxH + 40);

    doc.rect(MARGIN, y, CONTENT_W, infoBoxH).fillAndStroke(WHITE, BORDER);

    infoFields.forEach((field, index) => {
        const col = index % 2;
        const rowIndex = Math.floor(index / 2);
        const cellX = MARGIN + col * infoColW;
        const cellY = y + rowIndex * infoCellH;

        doc.font("Helvetica-Bold").fontSize(7).fillColor(MUTED);
        doc.text(String(field[0]).toUpperCase(), cellX + 10, cellY + 6, {
            width: infoColW - 20,
        });

        doc.font("Helvetica-Bold").fontSize(9.5).fillColor(TEXT);
        doc.text(String(field[1]), cellX + 10, cellY + 16, {
            width: infoColW - 20,
            height: 12,
            ellipsis: true,
        });
    });

    // Info box grid lines.
    doc.moveTo(MARGIN + infoColW, y)
        .lineTo(MARGIN + infoColW, y + infoBoxH)
        .lineWidth(0.5)
        .stroke(BORDER);

    for (let rowIndex = 1; rowIndex < 4; rowIndex++) {
        doc.moveTo(MARGIN, y + rowIndex * infoCellH)
            .lineTo(MARGIN + CONTENT_W, y + rowIndex * infoCellH)
            .lineWidth(0.5)
            .stroke(BORDER);
    }

    y += infoBoxH + 20;

    // ---------------------------------------------------------------------
    // Section heading helper (label + short indigo rule)
    // ---------------------------------------------------------------------
    const sectionHeading = (label) => {
        ensureSpace(34);

        doc.font("Helvetica-Bold").fontSize(10.5).fillColor(INDIGO);
        doc.text(label, MARGIN, y);

        const labelWidth = doc.widthOfString(label);
        doc.rect(MARGIN, y + 15, labelWidth, 1.5).fill(INDIGO);

        y += 27;
    };

    // ---------------------------------------------------------------------
    // Subject-wise result table
    // ---------------------------------------------------------------------
    sectionHeading("Subject-wise Results");

    const drawTableHeader = () => {
        doc.rect(MARGIN, y, TABLE_W, 24).fill(INDIGO);

        let cellX = MARGIN;
        doc.font("Helvetica-Bold").fontSize(8).fillColor(WHITE);

        COLUMNS.forEach((column) => {
            doc.text(column.label, cellX + TABLE_PAD, y + 8, {
                width: column.w - TABLE_PAD * 2,
                align: column.align,
            });
            cellX += column.w;
        });

        y += 24;
    };

    const drawRow = (values, { bold = false, background = null } = {}) => {
        doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(9);

        // Measure every cell so long subject names can wrap without clipping.
        const cellHeights = values.map((value, index) =>
            doc.heightOfString(String(value), {
                width: COLUMNS[index].w - TABLE_PAD * 2,
                align: COLUMNS[index].align,
            })
        );
        const rowH = Math.max(ROW_MIN_H, Math.max(...cellHeights) + 10);

        // Repeat the table header on subsequent pages.
        if (y + rowH > BOTTOM_LIMIT) {
            doc.addPage();
            y = MARGIN;
            drawTableHeader();
        }

        if (background) {
            doc.rect(MARGIN, y, TABLE_W, rowH).fill(background);
        }

        let cellX = MARGIN;

        values.forEach((value, index) => {
            const column = COLUMNS[index];
            const textWidth = column.w - TABLE_PAD * 2;
            const textHeight = cellHeights[index];

            doc.font(bold ? "Helvetica-Bold" : "Helvetica")
                .fontSize(9)
                .fillColor(bold ? TEXT : TEXT);

            doc.text(String(value), cellX + TABLE_PAD, y + (rowH - textHeight) / 2, {
                width: textWidth,
                align: column.align,
                lineBreak: true,
            });

            cellX += column.w;
        });

        // Subtle row border + column separators.
        doc.rect(MARGIN, y, TABLE_W, rowH).lineWidth(0.5).stroke(BORDER);

        cellX = MARGIN;
        COLUMNS.slice(0, -1).forEach((column) => {
            cellX += column.w;
            doc.moveTo(cellX, y)
                .lineTo(cellX, y + rowH)
                .lineWidth(0.5)
                .stroke(BORDER);
        });

        y += rowH;
    };

    drawTableHeader();

    (row.subjects || []).forEach((subject) => {
        drawRow([
            subject.subjectName,
            String(subject.fullMarks),
            String(subject.obtainedMarks),
            `${subject.percentage}%`,
            subject.grade,
            Number(subject.gradePoint).toFixed(2),
            subject.status,
        ]);
    });

    drawRow(
        [
            "Total",
            String(row.totalFullMarks),
            String(row.totalObtainedMarks),
            `${row.overallPercentage}%`,
            row.overallGrade,
            Number(row.gpa).toFixed(2),
            row.status,
        ],
        { bold: true, background: LIGHT }
    );

    // ---------------------------------------------------------------------
    // Summary
    // ---------------------------------------------------------------------
    y += 18;
    sectionHeading("Summary");

    const summaryFields = [
        ["Total Full Marks", String(row.totalFullMarks)],
        ["Total Obtained Marks", String(row.totalObtainedMarks)],
        ["Overall Percentage", `${row.overallPercentage}%`],
        ["GPA", Number(row.gpa).toFixed(2)],
        ["Overall Grade", row.overallGrade],
        ["Overall Result", row.status],
    ];

    const summaryCellH = 30;
    const summaryBoxH = summaryCellH * 2;
    const summaryColW = CONTENT_W / 3;

    ensureSpace(summaryBoxH + 30);

    doc.rect(MARGIN, y, CONTENT_W, summaryBoxH).fillAndStroke(WHITE, BORDER);

    summaryFields.forEach((field, index) => {
        const col = index % 3;
        const rowIndex = Math.floor(index / 3);
        const cellX = MARGIN + col * summaryColW;
        const cellY = y + rowIndex * summaryCellH;

        doc.font("Helvetica-Bold").fontSize(7).fillColor(MUTED);
        doc.text(String(field[0]).toUpperCase(), cellX + 10, cellY + 6, {
            width: summaryColW - 20,
        });

        doc.font("Helvetica-Bold").fontSize(12).fillColor(INDIGO);
        doc.text(String(field[1]), cellX + 10, cellY + 16, {
            width: summaryColW - 20,
            height: 13,
            ellipsis: true,
        });
    });

    for (let rowIndex = 1; rowIndex < 2; rowIndex++) {
        doc.moveTo(MARGIN, y + rowIndex * summaryCellH)
            .lineTo(MARGIN + CONTENT_W, y + rowIndex * summaryCellH)
            .lineWidth(0.5)
            .stroke(BORDER);
    }

    for (let col = 1; col < 3; col++) {
        doc.moveTo(MARGIN + col * summaryColW, y)
            .lineTo(MARGIN + col * summaryColW, y + summaryBoxH)
            .lineWidth(0.5)
            .stroke(BORDER);
    }

    y += summaryBoxH;

    // ---------------------------------------------------------------------
    // Footer: publication date, signatures, seal, system-generated note
    // ---------------------------------------------------------------------
    ensureSpace(120);

    y += 20;

    doc.font("Helvetica").fontSize(8.5).fillColor(MUTED);
    doc.text(`Publication Date: ${formatDate(published.publishedAt)}`, MARGIN, y);

    // Room above the signature line for the seal circle.
    y += 66;

    const leftLineW = 150;
    const midLineX = MARGIN + 182;
    const midLineW = 150;
    const sealCenterX = MARGIN + CONTENT_W - 34;
    const sealCenterY = y - 32;
    const sealRadius = 26;

    // Authorized signature line.
    doc.moveTo(MARGIN, y)
        .lineTo(MARGIN + leftLineW, y)
        .lineWidth(0.75)
        .stroke(TEXT);

    // Principal / Head Teacher line.
    doc.moveTo(midLineX, y)
        .lineTo(midLineX + midLineW, y)
        .lineWidth(0.75)
        .stroke(TEXT);

    // Official school seal area.
    doc.circle(sealCenterX, sealCenterY, sealRadius)
        .lineWidth(0.75)
        .dash(4, { space: 3 })
        .stroke(MUTED)
        .undash();

    doc.font("Helvetica-Bold").fontSize(8).fillColor(TEXT);
    doc.text("Authorized Signature", MARGIN, y + 6, {
        width: leftLineW,
        align: "center",
    });
    doc.text("Principal / Head Teacher", midLineX, y + 6, {
        width: midLineW,
        align: "center",
    });
    doc.text("School Seal", sealCenterX - 50, y + 6, {
        width: 100,
        align: "center",
    });

    y += 32;

    doc.font("Helvetica-Oblique").fontSize(7.5).fillColor(MUTED);
    doc.text(
        "This is a system-generated marksheet.",
        MARGIN,
        y,
        { width: CONTENT_W, align: "center" }
    );

    doc.end();
    await finished;

    return { buffer: Buffer.concat(chunks), filename };
};
