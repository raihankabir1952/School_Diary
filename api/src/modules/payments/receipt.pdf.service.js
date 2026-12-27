
import PDFDocument from "pdfkit";

const COLORS = {
    primary: "#3730A3",
    primaryLight: "#EEF2FF",
    background: "#F8FAFC",
    text: "#1E293B",
    secondary: "#64748B",
    border: "#E2E8F0",
    white: "#FFFFFF",
    success: "#15803D",
    successLight: "#DCFCE7",
    warning: "#B45309",
    warningLight: "#FEF3C7",
    danger: "#DC2626",
    dangerLight: "#FEE2E2",
};

const formatAmount = (amount) =>
    `BDT ${Number(amount || 0).toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Dhaka",
    });
};

const formatGeneratedDateTime = () => {
    return (
        new Date().toLocaleString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
            timeZone: "Asia/Dhaka",
        }) + " (BST)"
    );
};

const getStatusStyle = (status) => {
    const normalized = String(status || "").toUpperCase();

    if (normalized === "PAID") {
        return {
            color: COLORS.success,
            background: COLORS.successLight,
            label: "PAID",
        };
    }

    if (normalized === "PARTIAL") {
        return {
            color: COLORS.warning,
            background: COLORS.warningLight,
            label: "PARTIAL PAYMENT",
        };
    }

    return {
        color: COLORS.danger,
        background: COLORS.dangerLight,
        label: normalized || "UNPAID",
    };
};

export const generateReceiptPDF = (receipt, res) => {
    const doc = new PDFDocument({
        size: "A4",
        margin: 0,
        bufferPages: true,
    });

    const student = receipt.student || {};
    const payment = receipt.payment || {};

    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;
    const margin = 42;
    const contentWidth = pageWidth - margin * 2;

    const statusStyle = getStatusStyle(payment.paymentStatus);

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
        "Content-Disposition",
        `inline; filename="${receipt.receiptNumber || "receipt"}.pdf"`
    );

    doc.pipe(res);

    // Background
    doc.rect(0, 0, pageWidth, pageHeight)
        .fill(COLORS.white);

    // Header
    doc.rect(0, 0, pageWidth, 125)
        .fill(COLORS.primary);

    doc
        .fillColor(COLORS.white)
        .font("Helvetica-Bold")
        .fontSize(23)
        .text(
            process.env.SCHOOL_NAME || "SCHOOL DIARY",
            margin,
            30,
            { width: contentWidth }
        );

    doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor("#E0E7FF")
        .text("School Student Digital Diary", margin, 61);

    const schoolAddress = process.env.SCHOOL_ADDRESS || "";

    if (schoolAddress) {
        doc
            .fontSize(9)
            .fillColor("#E0E7FF")
            .text(schoolAddress, margin, 82, {
                width: contentWidth,
                lineBreak: false,
            });
    }

    // Receipt Title
    let y = 151;

    doc
        .fillColor(COLORS.primary)
        .font("Helvetica-Bold")
        .fontSize(21)
        .text("PAYMENT RECEIPT", margin, y);

    doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor(COLORS.secondary)
        .text("OFFICIAL PAYMENT DOCUMENT", margin, y + 29);

    // Payment Status Badge
    const badgeWidth = 112;
    const badgeX = pageWidth - margin - badgeWidth;

    doc
        .roundedRect(badgeX, y + 2, badgeWidth, 27, 7)
        .fill(statusStyle.background);

    doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(statusStyle.color)
        .text(statusStyle.label, badgeX, y + 11, {
            width: badgeWidth,
            align: "center",
        });

    y += 62;

    // Section Header
    const drawSectionHeader = (title, top) => {
        doc
            .font("Helvetica-Bold")
            .fontSize(11)
            .fillColor(COLORS.primary)
            .text(title.toUpperCase(), margin, top);

        doc
            .moveTo(margin, top + 20)
            .lineTo(pageWidth - margin, top + 20)
            .lineWidth(1)
            .strokeColor(COLORS.border)
            .stroke();
    };

    // Receipt Details
    const cardHeight = 105;

    doc
        .roundedRect(margin, y, contentWidth, cardHeight, 9)
        .fill(COLORS.background);

    const receiptDetails = [
        ["RECEIPT NUMBER", receipt.receiptNumber || "N/A"],
        ["PAYMENT DATE", formatDate(payment.paymentDate)],
        ["PAYMENT METHOD", payment.paymentMethod || "N/A"],
    ];

    receiptDetails.forEach((item, index) => {
        const rowY = y + 17 + index * 28;

        doc
            .font("Helvetica")
            .fontSize(8)
            .fillColor(COLORS.secondary)
            .text(item[0], margin + 15, rowY);

        doc
            .font("Helvetica-Bold")
            .fontSize(9)
            .fillColor(COLORS.text)
            .text(item[1], margin + 165, rowY, {
                width: contentWidth - 180,
            });
    });

    y += cardHeight + 25;

    // Student Information
    drawSectionHeader("Student Information", y);

    y += 36;

    const columnGap = 24;
    const columnWidth = (contentWidth - columnGap) / 2;

    const drawField = (label, value, x, top, width) => {
        doc
            .font("Helvetica")
            .fontSize(8)
            .fillColor(COLORS.secondary)
            .text(label.toUpperCase(), x, top, { width });

        doc
            .font("Helvetica-Bold")
            .fontSize(10)
            .fillColor(COLORS.text)
            .text(String(value ?? "N/A"), x, top + 14, {
                width,
                height: 25,
                ellipsis: true,
            });
    };

    const leftX = margin;
    const rightX = margin + columnWidth + columnGap;

    drawField("Student Name", student.name || "N/A", leftX, y, columnWidth);
    drawField("Student ID", student.studentId || "N/A", rightX, y, columnWidth);

    y += 49;

    drawField("Class", student.className || "N/A", leftX, y, columnWidth);
    drawField("Section", student.sectionName || "N/A", rightX, y, columnWidth);

    y += 49;

    drawField("Roll Number", student.rollNumber || "N/A", leftX, y, columnWidth);
    drawField("Fee Type", payment.feeType || "School Fee", rightX, y, columnWidth);

    y += 55;

    // Payment Summary
    drawSectionHeader("Payment Summary", y);

    y += 34;

    // Transaction ID
    doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.secondary)
        .text("TRANSACTION ID", margin, y);

    doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor(COLORS.text)
        .text(payment.transactionId || "N/A", margin, y + 14, {
            width: contentWidth,
        });

    y += 43;

    // Payment Amount Card
    doc
        .roundedRect(margin, y, contentWidth, 68, 9)
        .fill(COLORS.primaryLight);

    doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(COLORS.primary)
        .text("PAYMENT AMOUNT", margin + 16, y + 14);

    doc
        .font("Helvetica-Bold")
        .fontSize(20)
        .fillColor(COLORS.primary)
        .text(formatAmount(payment.amount), margin + 16, y + 31);

    y += 88;

    // Payment Breakdown
    const drawAmountRow = (label, value, top, bold = false) => {
        doc
            .font(bold ? "Helvetica-Bold" : "Helvetica")
            .fontSize(bold ? 10 : 9)
            .fillColor(bold ? COLORS.text : COLORS.secondary)
            .text(label, margin + 4, top);

        doc
            .font(bold ? "Helvetica-Bold" : "Helvetica")
            .fontSize(bold ? 10 : 9)
            .fillColor(COLORS.text)
            .text(value, margin, top, {
                width: contentWidth - 4,
                align: "right",
            });
    };

    drawAmountRow("Previous Paid", formatAmount(payment.previousPaid), y);

    y += 27;

    drawAmountRow("Total Paid", formatAmount(payment.currentPaid), y, true);

    y += 27;

    drawAmountRow("Remaining Due", formatAmount(payment.currentDue), y, true);

    y += 23;

    doc
        .moveTo(margin, y)
        .lineTo(pageWidth - margin, y)
        .lineWidth(1)
        .strokeColor(COLORS.border)
        .stroke();

    y += 28;

    // Thank You
    doc
        .font("Helvetica-Bold")
        .fontSize(12)
        .fillColor(COLORS.primary)
        .text("Thank you for your payment!", margin, y, {
            width: contentWidth,
            align: "center",
        });

    y += 23;

    doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.secondary)
        .text(
            "This is a computer-generated payment receipt.",
            margin,
            y,
            {
                width: contentWidth,
                align: "center",
            }
        );

    // Footer
    const footerY = pageHeight - 48;

    doc
        .moveTo(margin, footerY - 12)
        .lineTo(pageWidth - margin, footerY - 12)
        .lineWidth(1)
        .strokeColor(COLORS.border)
        .stroke();

    doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.secondary)
        .text(
            process.env.SCHOOL_NAME || "School Diary",
            margin,
            footerY,
            {
                width: contentWidth,
                align: "center",
            }
        );

    // Generated Date & Time - Bottom Right
    doc
        .font("Helvetica")
        .fontSize(7)
        .fillColor(COLORS.secondary)
        .text(
            `Generated: ${formatGeneratedDateTime()}`,
            margin,
            pageHeight - 24,
            {
                width: contentWidth,
                align: "right",
                lineBreak: false,
            }
        );

    doc.end();
};
