
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
    User,
    Mail,
    Phone,
    CalendarDays,
    MapPin,
    ShieldCheck,
    Pencil,
    Save,
    X,
    Loader2,
    Camera,
    CircleCheck,
    Upload,
    Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { uploadImage } from "@/lib/uploadImage";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

// Format Date For Input
const formatDateForInput = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toISOString().split("T")[0];
};

// Format Date For Display
const formatDateForDisplay = (date) => {
    if (!date) return "Not provided";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "Not provided";

    return parsedDate.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    });
};

export default function ProfilePage() {
    const [user, setUser] = useState(null);

    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [gender, setGender] = useState("");
    const [dateOfBirth, setDateOfBirth] = useState("");
    const [address, setAddress] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isEditing, setIsEditing] = useState(false);

    // Profile Image States
    const imageInputRef = useRef(null);
    const [previewImage, setPreviewImage] = useState("");
    const [selectedImage, setSelectedImage] = useState(null);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [removingImage, setRemovingImage] = useState(false);

    // Preview URL Cleanup
    useEffect(() => {
        if (!previewImage) return;

        return () => {
            URL.revokeObjectURL(previewImage);
        };
    }, [previewImage]);

    // Set Profile Data
    const setProfileData = (profile) => {
        setUser(profile);
        setName(profile.name || "");
        setPhone(profile.phone || "");
        setGender(profile.gender || "");
        setDateOfBirth(formatDateForInput(profile.dateOfBirth));
        setAddress(profile.address || "");
    };

    // Fetch Profile
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await fetch(`${API_URL}/api/users/profile`, {
                    credentials: "include",
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(result.message || "Failed to fetch profile.");
                }

                setProfileData(result.data);
            } catch (error) {
                toast.error(error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, []);

    // Select Profile Image
    const handleImageSelect = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

        if (!allowedTypes.includes(file.type)) {
            toast.error("Only JPG, PNG, and WEBP images are allowed.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error("Image size cannot exceed 5 MB.");
            e.target.value = "";
            return;
        }

        setSelectedImage(file);
        setPreviewImage(URL.createObjectURL(file));
    };

    // Cancel Image Preview
    const handleCancelImage = () => {
        setSelectedImage(null);
        setPreviewImage("");

        if (imageInputRef.current) {
            imageInputRef.current.value = "";
        }
    };

    // Upload And Save Profile Image
    const handleUploadImage = async () => {
        if (!selectedImage) {
            return toast.error("Please select an image first.");
        }

        try {
            setUploadingImage(true);

            // Upload Image To ImgBB
            const imageUrl = await uploadImage(selectedImage);

            // Save Image URL To User Profile
            const response = await fetch(`${API_URL}/api/users/profile`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                    image: imageUrl,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Profile image update failed.");
            }

            setProfileData(result.data);
            setSelectedImage(null);
            setPreviewImage("");

            if (imageInputRef.current) {
                imageInputRef.current.value = "";
            }

            toast.success("Profile image updated successfully.");
        } catch (error) {
            toast.error(error.message);
        } finally {
            setUploadingImage(false);
        }
    };

    // Remove Profile Image
    const handleRemoveImage = async () => {
        try {
            setRemovingImage(true);

            const response = await fetch(
                `${API_URL}/api/users/profile-image`,
                {
                    method: "DELETE",
                    credentials: "include",
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to remove profile image.");
            }

            setProfileData(result.data);
            handleCancelImage();

            toast.success("Profile image removed successfully.");
        } catch (error) {
            toast.error(error.message);
        } finally {
            setRemovingImage(false);
        }
    };

    // Update Profile
    const handleUpdateProfile = async (e) => {
        e.preventDefault();

        if (!name.trim()) {
            return toast.error("Name is required.");
        }

        try {
            setSaving(true);

            const profileData = {
                name: name.trim(),
                phone: phone.trim(),
                gender,
                address: address.trim(),
            };

            if (dateOfBirth) {
                profileData.dateOfBirth = dateOfBirth;
            }

            const response = await fetch(`${API_URL}/api/users/profile`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify(profileData),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Profile update failed.");
            }

            setProfileData(result.data);
            setIsEditing(false);

            toast.success("Profile updated successfully.");
        } catch (error) {
            toast.error(error.message);
        } finally {
            setSaving(false);
        }
    };

    // Cancel Editing
    const handleCancel = () => {
        if (user) {
            setProfileData(user);
        }

        setIsEditing(false);
    };

    // Loading State
    if (loading) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center px-4 pt-28 lg:pt-36">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
                    <p className="text-sm text-gray-500">Loading profile...</p>
                </div>
            </div>
        );
    }

    // Error State
    if (!user) {
        return (
            <section className="min-h-screen bg-[#F8F7FF] px-4 pb-16 pt-28 sm:px-6 lg:px-8 lg:pt-36">
                <div className="mx-auto w-full max-w-5xl">
                    <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#3730A3]">
                            <User className="h-7 w-7" />
                        </div>
                        <h2 className="mt-4 text-lg font-semibold text-[#1F2937]">
                            Profile Not Available
                        </h2>
                        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
                            Please login to view your profile.
                        </p>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="min-h-screen bg-[#F8F7FF] px-4 pb-16 pt-28 sm:px-6 lg:px-8 lg:pt-36">
            <div className="mx-auto w-full max-w-5xl space-y-6">
                <header>
                    <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                        My Profile
                    </h1>
                    <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
                        Manage your personal and account information.
                    </p>
                </header>

                <div className="overflow-hidden rounded-2xl border border-indigo-100/70 bg-white shadow-sm">
                    {/* Profile Header */}
                    <div className="bg-gradient-to-r from-[#312E81] via-[#3730A3] to-[#4F46E5] px-5 py-6 sm:px-8 sm:py-8">
                        <div className="flex flex-col items-center gap-5 sm:flex-row">
                            {/* Profile Image */}
                            <div className="relative shrink-0">
                                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white/25 bg-white text-[#3730A3]">
                                    {previewImage || user.image ? (
                                        <Image
                                            src={previewImage || user.image}
                                            alt={user.name || "Profile"}
                                            width={96}
                                            height={96}
                                            unoptimized
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <User className="h-12 w-12" />
                                    )}
                                </div>

                                {/* Camera Button */}
                                <button
                                    type="button"
                                    onClick={() => imageInputRef.current?.click()}
                                    disabled={uploadingImage || removingImage}
                                    title="Change profile photo"
                                    aria-label="Change profile photo"
                                    className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#3730A3] bg-white text-[#3730A3] shadow-sm transition hover:bg-indigo-50 disabled:opacity-50"
                                >
                                    <Camera className="h-4 w-4" />
                                </button>

                                <input
                                    ref={imageInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleImageSelect}
                                    className="hidden"
                                />
                            </div>

                            {/* User Information */}
                            <div className="min-w-0 text-center sm:text-left">
                                <h2 className="break-words text-xl font-bold text-white sm:text-2xl">
                                    {user.name}
                                </h2>

                                <p className="mt-1 break-all text-sm text-indigo-100">
                                    {user.email}
                                </p>

                                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                    Administrator
                                </div>

                                {/* Image Actions */}
                                {previewImage && (
                                    <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                                        <button
                                            type="button"
                                            onClick={handleUploadImage}
                                            disabled={uploadingImage}
                                            className="inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {uploadingImage ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <Upload className="h-4 w-4" />
                                            )}
                                            {uploadingImage ? "Uploading..." : "Save Photo"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleCancelImage}
                                            disabled={uploadingImage}
                                            className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            <X className="h-4 w-4" />
                                            Cancel
                                        </button>
                                    </div>
                                )}

                                {/* Remove Image */}
                                {!previewImage && user.image && (
                                    <button
                                        type="button"
                                        onClick={handleRemoveImage}
                                        disabled={removingImage || uploadingImage}
                                        className="mt-3 inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-medium text-indigo-50 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {removingImage ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Trash2 className="h-4 w-4" />
                                        )}
                                        {removingImage ? "Removing..." : "Remove Photo"}
                                    </button>
                                )}

                                <p className="mt-2 text-xs text-indigo-200">
                                    JPG, PNG or WEBP. Maximum 5 MB.
                                </p>
                            </div>
                        </div>
                    </div>

                    <form onSubmit={handleUpdateProfile} className="space-y-8 p-5 sm:p-8">
                        {/* Personal Information */}
                        <section>
                            <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                    <h3 className="text-base font-semibold tracking-tight text-[#1F2937] sm:text-lg">
                                        Personal Information
                                    </h3>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Manage your personal details.
                                    </p>
                                </div>

                                {!isEditing && (
                                    <button
                                        type="button"
                                        onClick={() => setIsEditing(true)}
                                        className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 sm:self-auto"
                                    >
                                        <Pencil className="h-4 w-4" />
                                        Edit Profile
                                    </button>
                                )}
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">
                                {/* Full Name */}
                                <FormField
                                    icon={User}
                                    label="Full Name"
                                    editing={isEditing}
                                    value={name}
                                    onChange={setName}
                                    placeholder="Enter your full name"
                                />

                                {/* Email */}
                                <InfoField
                                    icon={Mail}
                                    label="Email Address"
                                    value={user.email}
                                />

                                {/* Phone */}
                                <FormField
                                    icon={Phone}
                                    label="Phone Number"
                                    editing={isEditing}
                                    value={phone}
                                    onChange={setPhone}
                                    placeholder="Enter phone number"
                                    type="tel"
                                />

                                {/* Gender */}
                                <div>
                                    <FieldLabel icon={User} label="Gender" />

                                    {isEditing ? (
                                        <select
                                            value={gender}
                                            onChange={(e) => setGender(e.target.value)}
                                            className={inputClassName}
                                        >
                                            <option value="">Select gender</option>
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    ) : (
                                        <DisplayValue value={gender || "Not provided"} />
                                    )}
                                </div>

                                {/* Date of Birth */}
                                <div>
                                    <FieldLabel icon={CalendarDays} label="Date of Birth" />

                                    {isEditing ? (
                                        <input
                                            type="date"
                                            value={dateOfBirth}
                                            onChange={(e) => setDateOfBirth(e.target.value)}
                                            className={inputClassName}
                                        />
                                    ) : (
                                        <DisplayValue value={formatDateForDisplay(user.dateOfBirth)} />
                                    )}
                                </div>

                                {/* Address */}
                                <div>
                                    <FieldLabel icon={MapPin} label="Address" />

                                    {isEditing ? (
                                        <input
                                            type="text"
                                            value={address}
                                            onChange={(e) => setAddress(e.target.value)}
                                            placeholder="Enter your address"
                                            className={inputClassName}
                                        />
                                    ) : (
                                        <DisplayValue value={address || "Not provided"} />
                                    )}
                                </div>
                            </div>

                            {isEditing && (
                                <div className="mt-6 flex flex-col-reverse gap-3 border-t border-indigo-50 pt-5 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={handleCancel}
                                        disabled={saving}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <X className="h-4 w-4" />
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {saving ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Save className="h-4 w-4" />
                                        )}
                                        {saving ? "Saving..." : "Save Changes"}
                                    </button>
                                </div>
                            )}
                        </section>

                        <div className="border-t border-indigo-50" />

                        {/* Account Information */}
                        <section>
                            <div className="mb-5">
                                <h3 className="text-base font-semibold tracking-tight text-[#1F2937] sm:text-lg">
                                    Account Information
                                </h3>
                                <p className="mt-1 text-sm text-gray-500">
                                    Your account details and status.
                                </p>
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <InfoField
                                    icon={ShieldCheck}
                                    label="Account Role"
                                    value="Administrator"
                                />

                                <div>
                                    <FieldLabel icon={CircleCheck} label="Account Status" />

                                    <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-2.5 text-sm font-medium text-emerald-700">
                                        <span className="h-2 w-2 shrink-0 rounded-full bg-green-500" />
                                        Active
                                    </div>
                                </div>

                                <InfoField
                                    icon={CalendarDays}
                                    label="Account Created Date"
                                    value={formatDateForDisplay(user.createdAt)}
                                />
                            </div>
                        </section>
                    </form>
                </div>
            </div>
        </section>
    );
}

// Field Label
function FieldLabel({ icon: Icon, label }) {
    return (
        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
            <Icon className="h-4 w-4 text-[#3730A3]" />
            {label}
        </label>
    );
}

// Display Value
function DisplayValue({ value }) {
    return (
        <div className="break-words rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-2.5 text-sm text-gray-700">
            {value || "Not provided"}
        </div>
    );
}

// Read Only Field
function InfoField({ icon, label, value }) {
    return (
        <div>
            <FieldLabel icon={icon} label={label} />
            <DisplayValue value={value} />
        </div>
    );
}

// Editable Field
function FormField({
    icon,
    label,
    editing,
    value,
    onChange,
    placeholder,
    type = "text",
}) {
    return (
        <div>
            <FieldLabel icon={icon} label={label} />

            {editing ? (
                <input
                    type={type}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className={inputClassName}
                />
            ) : (
                <DisplayValue value={value} />
            )}
        </div>
    );
}
