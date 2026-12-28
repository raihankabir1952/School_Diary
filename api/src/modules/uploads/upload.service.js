
const IMGBB_API_KEY = process.env.IMGBB_API_KEY;
const POLLINATIONS_API_KEY = process.env.POLLINATIONS_API_KEY;

// Upload Image to ImgBB
export const uploadImageToImgBB = async (file) => {
    if (!IMGBB_API_KEY) {
        throw new Error("ImgBB API key is not configured.");
    }

    const formData = new FormData();

    formData.append(
        "image",
        new Blob([file.buffer], {
            type: file.mimetype,
        }),
        file.originalname
    );

    const response = await fetch(
        `https://api.imgbb.com/1/upload?key=${encodeURIComponent(IMGBB_API_KEY)}`,
        {
            method: "POST",
            body: formData,
            signal: AbortSignal.timeout(60000),
        }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
        console.error("ImgBB API Error:", result);

        throw new Error(
            result.error?.message || "Image upload to ImgBB failed."
        );
    }

    return {
        imageUrl: result.data.url,
        displayUrl: result.data.display_url,
        thumbnailUrl: result.data.thumb?.url || null,
    };
};

// Generate Activity Image using Pollinations AI
export const generateActivityImage = async ({
    title,
    category,
    description,
}) => {
    if (!POLLINATIONS_API_KEY) {
        throw new Error("Pollinations API key is not configured.");
    }

    const prompt = `
Create a beautiful, realistic, high-quality school event photograph.

Activity: ${title}
Category: ${category}
Description: ${description}

Visual requirements:
- Suitable for a school website activity banner.
- Professional event photography.
- Bright, attractive and natural lighting.
- Clean and well-composed scene.
- Show a realistic school environment.
- No text, no watermark, no logos.
- Landscape composition.
`;

    const encodedPrompt = encodeURIComponent(prompt);
    const seed = Math.floor(Math.random() * 1000000000);

    const imageUrl =
        `https://gen.pollinations.ai/image/${encodedPrompt}` +
        `?width=768&height=512&seed=${seed}&model=flux&nologo=true`;

    let response;

    // Retry when Pollinations is temporarily unavailable
    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            response = await fetch(imageUrl, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${POLLINATIONS_API_KEY}`,
                    Accept: "image/*",
                },
                signal: AbortSignal.timeout(120000),
            });
        } catch (error) {
            console.error(
                `Pollinations Request Error (Attempt ${attempt}):`,
                error
            );

            throw new Error(
                error.name === "TimeoutError" || error.name === "AbortError"
                    ? "AI image generation timed out. Please try again."
                    : "Could not connect to Pollinations AI."
            );
        }

        if (response.ok) {
            break;
        }

        const errorText = await response.text().catch(() => "");

        console.error("Pollinations API Error:", {
            status: response.status,
            statusText: response.statusText,
            response: errorText.slice(0, 500),
            attempt,
        });

        if (
            (response.status === 503 || response.status === 429) &&
            attempt < 3
        ) {
            const retryAfter = Number(
                response.headers.get("Retry-After")
            );

            const delay =
                Number.isFinite(retryAfter) && retryAfter > 0
                    ? retryAfter * 1000
                    : 10000;

            console.log(
                `Pollinations busy. Retrying in ${delay / 1000} seconds...`
            );

            await new Promise((resolve) => setTimeout(resolve, delay));

            continue;
        }

        if (response.status === 401 || response.status === 403) {
            throw new Error(
                "Pollinations API key is invalid or does not have permission."
            );
        }

        throw new Error(
            `AI image generation failed (${response.status}).`
        );
    }

    // Validate generated image
    const contentType = response.headers.get("content-type") || "";

    if (!contentType.startsWith("image/")) {
        const responseText = await response.text().catch(() => "");

        console.error("Invalid Pollinations Response:", {
            contentType,
            response: responseText.slice(0, 500),
        });

        throw new Error("AI did not return a valid image.");
    }

    // Convert image response to Buffer
    const imageBuffer = Buffer.from(
        await response.arrayBuffer()
    );

    if (!imageBuffer.length) {
        throw new Error("Generated image is empty.");
    }

    if (imageBuffer.length > 5 * 1024 * 1024) {
        throw new Error("Generated image exceeds 5 MB.");
    }

    const extension = contentType.includes("png")
        ? "png"
        : contentType.includes("webp")
            ? "webp"
            : "jpg";

    const file = {
        buffer: imageBuffer,
        mimetype: contentType,
        originalname: `activity-${Date.now()}.${extension}`,
    };

    // Upload generated image to ImgBB
    try {
        return await uploadImageToImgBB(file);
    } catch (error) {
        console.error("ImgBB Upload Error:", error);

        throw new Error(
            "Generated image could not be uploaded to ImgBB."
        );
    }
};
