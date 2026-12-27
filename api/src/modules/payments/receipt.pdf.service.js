
import PDFDocument from "pdfkit";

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
    });
};

export const generateReceiptPDF = (receipt, res) => {
    const doc = new PDFDocument({
        size: "A4",
        margin: 50,
        bufferPages: true,
    });

    const student = receipt.student || {};
    const payment = receipt.payment || {};

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
        "Content-Disposition",
        `inline; filename="${receipt.receiptNumber || "receipt"}.pdf"`
    );

    doc.pipe(res);

    // School Header
    doc
        .fontSize(20)
        .font("Helvetica-Bold")
        .text(process.env.SCHOOL_NAME || "School Diary", {
            align: "center",
        });

    doc.moveDown(0.3);

    doc
        .fontSize(10)
        .font("Helvetica")
        .text(process.env.SCHOOL_ADDRESS || "", {
            align: "center",
        });

    doc.moveDown(1);

    doc
        .fontSize(17)
        .font("Helvetica-Bold")
        .text("PAYMENT RECEIPT", {
            align: "center",
        });

    doc.moveDown(1);

    // Receipt Information
    doc.fontSize(11).font("Helvetica-Bold");
    doc.text(`Receipt No: ${receipt.receiptNumber || "N/A"}`);
    doc.moveDown(0.3);

    doc.font("Helvetica");
    doc.text(`Payment Date: ${formatDate(payment.paymentDate)}`);
    doc.text(`Payment Method: ${payment.paymentMethod || "N/A"}`);
    doc.text(`Transaction ID: ${payment.transactionId || "N/A"}`);

    doc.moveDown(1);

    // Student Information
    doc.fontSize(13).font("Helvetica-Bold").text("Student Information");
    doc.moveDown(0.4);

    doc.fontSize(11).font("Helvetica");
    doc.text(`Student Name: ${student.name || "N/A"}`);
    doc.text(`Student ID: ${student.studentId || "N/A"}`);
    doc.text(`Class: ${student.className || "N/A"}`);
    doc.text(`Section: ${student.sectionName || "N/A"}`);
    doc.text(`Roll Number: ${student.rollNumber || "N/A"}`);

    doc.moveDown(1);

    // Payment Information
    doc.fontSize(13).font("Helvetica-Bold").text("Payment Information");
    doc.moveDown(0.4);

    doc.fontSize(11).font("Helvetica");
    doc.text(`Fee Type: ${payment.feeType || "School Fee"}`);
    doc.text(`Payment Amount: ${formatAmount(payment.amount)}`);
    doc.text(`Previous Paid: ${formatAmount(payment.previousPaid)}`);
    doc.text(`Total Paid: ${formatAmount(payment.currentPaid)}`);
    doc.text(`Current Due: ${formatAmount(payment.currentDue)}`);
    doc.text(`Payment Status: ${payment.paymentStatus || "N/A"}`);

    doc.moveDown(2);

    doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .text("Thank you for your payment!", {
            align: "center",
        });

    doc.moveDown(2);

    doc
        .fontSize(9)
        .font("Helvetica")
        .text("This is a computer-generated payment receipt.", {
            align: "center",
        });

    doc.end();
};
