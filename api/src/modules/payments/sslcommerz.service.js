
import { sslcommerzConfig, validateSSLCommerzConfig } from "../../config/sslcommerz.js";

export const createSSLCommerzSession = async ({
    amount,
    transactionId,
    customer,
    callbackUrls,
}) => {
    validateSSLCommerzConfig();

    const paymentAmount = Number(amount);

    if (
        !Number.isFinite(paymentAmount) ||
        paymentAmount < 10 ||
        paymentAmount > 500000
    ) {
        throw new Error(
            "Payment amount must be between 10 and 500000 BDT."
        );
    }

    if (!transactionId || transactionId.length > 30) {
        throw new Error("Invalid transaction ID.");
    }

    if (
        !customer?.name ||
        !customer?.email ||
        !customer?.phone
    ) {
        throw new Error(
            "Customer name, email and phone are required."
        );
    }

    if (
        !callbackUrls?.success ||
        !callbackUrls?.fail ||
        !callbackUrls?.cancel ||
        !callbackUrls?.ipn
    ) {
        throw new Error("Payment callback URLs are required.");
    }

    const formData = new URLSearchParams({
        store_id: sslcommerzConfig.storeId,
        store_passwd: sslcommerzConfig.storePassword,

        total_amount: paymentAmount.toFixed(2),
        currency: "BDT",
        tran_id: transactionId,

        success_url: callbackUrls.success,
        fail_url: callbackUrls.fail,
        cancel_url: callbackUrls.cancel,
        ipn_url: callbackUrls.ipn,

        cus_name: String(customer.name).slice(0, 50),
        cus_email: String(customer.email).slice(0, 50),
        cus_phone: String(customer.phone).slice(0, 20),

        cus_add1: String(customer.address || "Dhaka").slice(0, 50),
        cus_city: String(customer.city || "Dhaka").slice(0, 50),
        cus_postcode: String(customer.postcode || "1000").slice(0, 30),
        cus_country: "Bangladesh",

        shipping_method: "NO",
        num_of_item: "1",

        product_name: "School Fee Payment",
        product_category: "Education",
        product_profile: "non-physical-goods",
    });

    let response;

    try {
        response = await fetch(sslcommerzConfig.sessionApiUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: formData,
        });
    } catch (error) {
        throw new Error(
            `SSLCommerz connection failed: ${error.message}`
        );
    }

    if (!response.ok) {
        throw new Error(
            `SSLCommerz API request failed with status ${response.status}.`
        );
    }

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error("Invalid response received from SSLCommerz.");
    }

    if (
        result.status !== "SUCCESS" ||
        !result.GatewayPageURL
    ) {
        console.error("SSLCommerz session creation failed:", {
            status: result.status,
            reason: result.failedreason,
        });

        throw new Error(
            result.failedreason || "Unable to create payment session."
        );
    }

    return {
        transactionId,
        gatewayUrl: result.GatewayPageURL,
        sessionKey: result.sessionkey,
    };
};

export const validateSSLCommerzTransaction = async ({
    validationId,
    expectedTransactionId,
    expectedAmount,
}) => {
    if (!validationId || !expectedTransactionId) {
        throw new Error("Missing transaction validation information.");
    }

    const validationUrl = new URL(
        sslcommerzConfig.validationApiUrl
    );

    validationUrl.searchParams.set("val_id", validationId);
    validationUrl.searchParams.set("store_id", sslcommerzConfig.storeId);
    validationUrl.searchParams.set(
        "store_passwd",
        sslcommerzConfig.storePassword
    );
    validationUrl.searchParams.set("format", "json");

    const response = await fetch(validationUrl, {
        method: "GET",
        signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
        throw new Error("SSLCommerz validation request failed.");
    }

    const result = await response.json();

    const receivedAmount = Math.round(Number(result.amount) * 100);
    const requiredAmount = Math.round(Number(expectedAmount) * 100);

    if (!["VALID", "VALIDATED"].includes(result.status)) {
        throw new Error("SSLCommerz transaction is not valid.");
    }

    if (result.tran_id !== expectedTransactionId) {
        throw new Error("Transaction ID verification failed.");
    }

    if (
        !Number.isFinite(receivedAmount) ||
        receivedAmount !== requiredAmount
    ) {
        throw new Error("Payment amount verification failed.");
    }

    if (
        result.currency !== "BDT" &&
        result.currency_type !== "BDT"
    ) {
        throw new Error("Payment currency verification failed.");
    }

    if (result.val_id !== validationId) {
        throw new Error("Validation ID verification failed.");
    }

    return {
        validationId: result.val_id,
        transactionId: result.tran_id,
        amount: Number(result.amount),
        currency: result.currency || result.currency_type,
        bankTransactionId: result.bank_tran_id || "",
        cardType: result.card_type || "",
        validatedAt: new Date(),
    };
};

