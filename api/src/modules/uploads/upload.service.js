const IMGBB_API_KEY = process.env.IMGBB_API_KEY;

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
        }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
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