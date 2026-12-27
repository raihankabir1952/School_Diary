
const storeId = process.env.SSLCOMMERZ_STORE_ID;
const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

const isLive = process.env.SSLCOMMERZ_STORE_IS_LIVE === "true";

const baseUrl = isLive
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";

export const sslcommerzConfig = {
    storeId,
    storePassword,
    isLive,

    sessionApiUrl: `${baseUrl}/gwprocess/v4/api.php`,

    validationApiUrl: `${baseUrl}/validator/api/validationserverAPI.php`,

    apiBaseUrl: process.env.API_BASE_URL || "http://localhost:5000",

    clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
};

export const validateSSLCommerzConfig = () => {
    if (!storeId || !storePassword) {
        throw new Error(
            "SSLCommerz Store ID and Store Password are required."
        );
    }

    return true;
};
