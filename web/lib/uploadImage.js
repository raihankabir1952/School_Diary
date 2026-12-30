
const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";
  
export const uploadImage = async (file) => {
    if (!file) {
        throw new Error("Please select an image.");
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
        throw new Error("Only JPG, PNG, and WEBP images are allowed.");
    }

    if (file.size > 5 * 1024 * 1024) {
        throw new Error("Image size cannot exceed 5 MB.");
    }

    const formData = new FormData();
    formData.append("image", file);

    const response = await fetch(`${API_URL}/api/uploads/image`, {
        method: "POST",
        credentials: "include",
        body: formData,
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Image upload failed.");
    }

    return result.data.imageUrl;
};
