
"use client";

import { useEffect, useRef, useState } from "react";
import {
    User,
    Mail,
    Phone,
    CalendarDays,
    MapPin,
    ShieldCheck,
    GraduationCap,
    Droplets,
    Users,
    CircleCheck,
    Loader2,
    BookOpen,
    Hash,
    LockKeyhole,
    Eye,
    EyeOff,
    Pencil,
    Save,
    X,
    Upload,
    Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { uploadImage } from "@/lib/uploadImage";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Format Date For Display
const formatDate = (date) => {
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

// Display Value
function DisplayValue({ value }) {
    return (
        <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
            {value || "Not provided"}
        </div>
    );
}

// Field Label
function FieldLabel({ icon: Icon, label }) {
    return (
        <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
            <Icon className="h-4 w-4 text-red-700" />
            {label}
        </label>
    );
}

// Information Field
function InfoField({ icon, label, value }) {
    return (
        <div>
            <FieldLabel icon={icon} label={label} />
            <DisplayValue value={value} />
        </div>
    );
}

// Editable Field
function EditField({
    icon,
    label,
    value,
    onChange,
    placeholder,
    multiline = false,
}) {
    return (
        <div>
            <FieldLabel icon={icon} label={label} />

            {multiline ? (
                <textarea
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    rows={3}
                    className="w-full resize-none rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100"
                />
            ) : (
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100"
                />
            )}
        </div>
    );
}

export default function StudentProfilePage() {
    const [student, setStudent] = useState(null);
    const [loading, setLoading] = useState(true);

    // Profile Image States
    const imageInputRef = useRef(null);
    const [profileImage, setProfileImage] = useState("");
    const [previewImage, setPreviewImage] = useState("");
    const [selectedImage, setSelectedImage] = useState(null);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [removingImage, setRemovingImage] = useState(false);

    // Edit Profile States
    const [isEditing, setIsEditing] = useState(false);
    const [savingProfile, setSavingProfile] = useState(false);

    const [profileForm, setProfileForm] = useState({
        bloodGroup: "",
        phone: "",
        address: "",
        guardianName: "",
        guardianRelationship: "",
        guardianPhone: "",
        guardianAddress: "",
    });

    // Change Password States
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPasswords, setShowPasswords] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);

    // Fetch Student Profile
    useEffect(() => {
        const fetchStudentProfile = async () => {
            try {
                const response = await fetch(
                    `${API_URL}/api/students/my-profile`,
                    {
                        credentials: "include",
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Failed to fetch student profile."
                    );
                }

                setStudent(result.data);

                // Fetch Better Auth User Profile
                const userResponse = await fetch(
                    `${API_URL}/api/users/profile`,
                    {
                        credentials: "include",
                    }
                );

                const userResult = await userResponse.json();

                if (!userResponse.ok) {
                    throw new Error(
                        userResult.message || "Failed to fetch user profile."
                    );
                }

                const image = userResult.data?.image || "";

                setProfileImage(image);

                setStudent((prev) => ({
                    ...prev,
                    image,
                }));
            } catch (error) {
                toast.error(error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchStudentProfile();
    }, []);

    // Select Profile Image
    const handleImageSelect = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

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

    // Upload Profile Image
    const handleUploadProfileImage = async () => {
        if (!selectedImage) {
            return toast.error("Please select an image.");
        }

        try {
            setUploadingImage(true);

            const imageUrl = await uploadImage(selectedImage);

            const response = await fetch(
                `${API_URL}/api/users/profile`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        image: imageUrl,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to update profile image."
                );
            }

            setProfileImage(imageUrl);

            setStudent((prev) => ({
                ...prev,
                image: imageUrl,
            }));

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

    // Cancel Selected Image
    const handleCancelImage = () => {
        if (previewImage) {
            URL.revokeObjectURL(previewImage);
        }

        setSelectedImage(null);
        setPreviewImage("");

        if (imageInputRef.current) {
            imageInputRef.current.value = "";
        }
    };

    // Remove Profile Image
    const handleRemoveProfileImage = async () => {
        if (!profileImage) return;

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

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to remove profile image."
                );
            }

            setProfileImage("");
            setPreviewImage("");
            setSelectedImage(null);

            setStudent((prev) => ({
                ...prev,
                image: "",
            }));

            toast.success("Profile image removed successfully.");
        } catch (error) {
            toast.error(error.message);
        } finally {
            setRemovingImage(false);
        }
    };

    // Set Edit Form Data
    const handleEditProfile = () => {
        setProfileForm({
            bloodGroup: student.bloodGroup || "",
            phone: student.phone || "",
            address: student.address || "",
            guardianName: student.guardian?.name || "",
            guardianRelationship: student.guardian?.relationship || "",
            guardianPhone: student.guardian?.phone || "",
            guardianAddress: student.guardian?.address || "",
        });

        setIsEditing(true);
    };

    // Cancel Profile Editing
    const handleCancelEdit = () => {
        setIsEditing(false);

        setProfileForm({
            bloodGroup: "",
            phone: "",
            address: "",
            guardianName: "",
            guardianRelationship: "",
            guardianPhone: "",
            guardianAddress: "",
        });
    };

    // Handle Form Input Changes
    const handleProfileChange = (field, value) => {
        setProfileForm((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    // Save Student Profile
    const handleSaveProfile = async (e) => {
        e.preventDefault();

        if (!profileForm.address.trim()) {
            return toast.error("Address is required.");
        }

        if (!profileForm.guardianName.trim()) {
            return toast.error("Guardian name is required.");
        }

        if (!profileForm.guardianRelationship.trim()) {
            return toast.error("Guardian relationship is required.");
        }

        if (!profileForm.guardianPhone.trim()) {
            return toast.error("Guardian phone is required.");
        }

        try {
            setSavingProfile(true);

            const response = await fetch(
                `${API_URL}/api/students/my-profile`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        bloodGroup: profileForm.bloodGroup,
                        phone: profileForm.phone,
                        address: profileForm.address,
                        guardian: {
                            name: profileForm.guardianName,
                            relationship: profileForm.guardianRelationship,
                            phone: profileForm.guardianPhone,
                            address: profileForm.guardianAddress,
                        },
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Failed to update profile."
                );
            }

            setStudent((prev) => ({
                ...prev,
                ...result.data,
                image: profileImage,
            }));

            setIsEditing(false);

            toast.success("Profile updated successfully.");
        } catch (error) {
            toast.error(error.message);
        } finally {
            setSavingProfile(false);
        }
    };

    // Change Password
    const handleChangePassword = async (e) => {
        e.preventDefault();

        if (!currentPassword || !newPassword || !confirmPassword) {
            return toast.error("Please fill in all password fields.");
        }

        if (newPassword.length < 8) {
            return toast.error(
                "New password must be at least 8 characters."
            );
        }

        if (newPassword !== confirmPassword) {
            return toast.error(
                "New password and confirm password do not match."
            );
        }

        if (currentPassword === newPassword) {
            return toast.error(
                "New password must be different from current password."
            );
        }

        try {
            setChangingPassword(true);

            const { error } = await authClient.changePassword({
                currentPassword,
                newPassword,
                revokeOtherSessions: true,
            });

            if (error) {
                throw new Error(
                    error.message || "Password change failed."
                );
            }

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

            toast.success("Password changed successfully.");
        } catch (error) {
            toast.error(error.message);
        } finally {
            setChangingPassword(false);
        }
    };

    // Loading State
    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-red-700" />
            </div>
        );
    }

    // Error State
    if (!student) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
                <User className="h-14 w-14 text-gray-400" />

                <h2 className="text-xl font-semibold text-gray-800">
                    Profile Not Available
                </h2>

                <p className="text-sm text-gray-500">
                    Please login with your student account.
                </p>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-5xl space-y-6 pt-28 pb-10">
            {/* Page Header */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">
                    My Profile
                </h1>

                <p className="mt-1 text-sm text-gray-500">
                    View and manage your personal and account information.
                </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {/* Profile Header */}
                <div className="bg-gradient-to-r from-red-950 to-red-800 px-6 py-8 sm:px-8">
                    <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
                        <div className="flex flex-col items-center gap-5 sm:flex-row">

                            {/* Profile Image */}
                            <div className="flex flex-col items-center gap-3">
                                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white/20 bg-white text-red-900">
                                    {previewImage || profileImage ? (
                                        <img
                                            src={previewImage || profileImage}
                                            alt={student.name}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <User className="h-12 w-12" />
                                    )}
                                </div>

                                <input
                                    ref={imageInputRef}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleImageSelect}
                                    className="hidden"
                                />

                                <div className="flex flex-wrap items-center justify-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            imageInputRef.current?.click()
                                        }
                                        disabled={
                                            uploadingImage || removingImage
                                        }
                                        className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-medium text-red-900 transition hover:bg-red-50 disabled:opacity-60"
                                    >
                                        <Upload className="h-3.5 w-3.5" />
                                        Change Photo
                                    </button>

                                    {profileImage && !selectedImage && (
                                        <button
                                            type="button"
                                            onClick={handleRemoveProfileImage}
                                            disabled={
                                                uploadingImage || removingImage
                                            }
                                            className="flex items-center gap-1.5 rounded-lg border border-white/40 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/10 disabled:opacity-60"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            {removingImage
                                                ? "Removing..."
                                                : "Remove"}
                                        </button>
                                    )}
                                </div>

                                {selectedImage && (
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={handleUploadProfileImage}
                                            disabled={uploadingImage}
                                            className="rounded-lg bg-green-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-green-700 disabled:opacity-60"
                                        >
                                            {uploadingImage
                                                ? "Uploading..."
                                                : "Save Photo"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleCancelImage}
                                            disabled={uploadingImage}
                                            className="rounded-lg bg-white/15 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/25 disabled:opacity-60"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                )}

                                <p className="text-xs text-red-100">
                                    JPG, PNG or WEBP. Maximum 5 MB.
                                </p>
                            </div>

                            {/* Student Information */}
                            <div className="text-center sm:text-left">
                                <h2 className="text-2xl font-bold text-white">
                                    {student.name}
                                </h2>

                                <p className="mt-1 text-sm text-red-100">
                                    {student.loginEmail}
                                </p>

                                <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                                    <GraduationCap className="h-4 w-4" />
                                    Student
                                </div>
                            </div>
                        </div>

                        {/* Edit Profile Button */}
                        {!isEditing && (
                            <button
                                type="button"
                                onClick={handleEditProfile}
                                className="flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-red-900 transition hover:bg-red-50"
                            >
                                <Pencil className="h-4 w-4" />
                                Edit Profile
                            </button>
                        )}
                    </div>
                </div>

                <div className="space-y-8 p-6 sm:p-8">

                    {/* Personal Information */}
                    <section>
                        <div className="mb-5">
                            <h3 className="text-lg font-semibold text-gray-900">
                                Personal Information
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                Your personal details.
                            </p>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <InfoField
                                icon={User}
                                label="Full Name"
                                value={student.name}
                            />

                            <InfoField
                                icon={Mail}
                                label="Email Address"
                                value={student.loginEmail}
                            />

                            {isEditing ? (
                                <EditField
                                    icon={Phone}
                                    label="Phone Number"
                                    value={profileForm.phone}
                                    onChange={(value) =>
                                        handleProfileChange("phone", value)
                                    }
                                    placeholder="Enter phone number"
                                />
                            ) : (
                                <InfoField
                                    icon={Phone}
                                    label="Phone Number"
                                    value={student.phone}
                                />
                            )}

                            <InfoField
                                icon={User}
                                label="Gender"
                                value={student.gender}
                            />

                            <InfoField
                                icon={CalendarDays}
                                label="Date of Birth"
                                value={formatDate(student.dateOfBirth)}
                            />

                            {isEditing ? (
                                <EditField
                                    icon={Droplets}
                                    label="Blood Group"
                                    value={profileForm.bloodGroup}
                                    onChange={(value) =>
                                        handleProfileChange("bloodGroup", value)
                                    }
                                    placeholder="Example: A+, B+, AB+"
                                />
                            ) : (
                                <InfoField
                                    icon={Droplets}
                                    label="Blood Group"
                                    value={student.bloodGroup}
                                />
                            )}

                            {isEditing ? (
                                <EditField
                                    icon={MapPin}
                                    label="Address"
                                    value={profileForm.address}
                                    onChange={(value) =>
                                        handleProfileChange("address", value)
                                    }
                                    placeholder="Enter your address"
                                    multiline
                                />
                            ) : (
                                <InfoField
                                    icon={MapPin}
                                    label="Address"
                                    value={student.address}
                                />
                            )}
                        </div>
                    </section>

                    <div className="border-t border-gray-100" />

                    {/* Academic Information */}
                    <section>
                        <div className="mb-5">
                            <h3 className="text-lg font-semibold text-gray-900">
                                Academic Information
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                Your admission and academic details.
                            </p>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <InfoField
                                icon={Hash}
                                label="Student ID"
                                value={student.studentId}
                            />

                            <InfoField
                                icon={CalendarDays}
                                label="Admission Date"
                                value={formatDate(student.admissionDate)}
                            />

                            <InfoField
                                icon={BookOpen}
                                label="Academic Year"
                                value={student.academicYear}
                            />

                            <InfoField
                                icon={GraduationCap}
                                label="Class"
                                value={student.className}
                            />

                            <InfoField
                                icon={BookOpen}
                                label="Section"
                                value={student.sectionName}
                            />

                            <InfoField
                                icon={Hash}
                                label="Roll Number"
                                value={student.rollNumber}
                            />
                        </div>
                    </section>

                    <div className="border-t border-gray-100" />

                    {/* Guardian Information */}
                    <section>
                        <div className="mb-5">
                            <h3 className="text-lg font-semibold text-gray-900">
                                Guardian Information
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                Your guardian's contact information.
                            </p>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            {isEditing ? (
                                <EditField
                                    icon={Users}
                                    label="Guardian Name"
                                    value={profileForm.guardianName}
                                    onChange={(value) =>
                                        handleProfileChange("guardianName", value)
                                    }
                                    placeholder="Enter guardian name"
                                />
                            ) : (
                                <InfoField
                                    icon={Users}
                                    label="Guardian Name"
                                    value={student.guardian?.name}
                                />
                            )}

                            {isEditing ? (
                                <EditField
                                    icon={User}
                                    label="Relationship"
                                    value={profileForm.guardianRelationship}
                                    onChange={(value) =>
                                        handleProfileChange(
                                            "guardianRelationship",
                                            value
                                        )
                                    }
                                    placeholder="Example: Father, Mother"
                                />
                            ) : (
                                <InfoField
                                    icon={User}
                                    label="Relationship"
                                    value={student.guardian?.relationship}
                                />
                            )}

                            {isEditing ? (
                                <EditField
                                    icon={Phone}
                                    label="Guardian Phone"
                                    value={profileForm.guardianPhone}
                                    onChange={(value) =>
                                        handleProfileChange("guardianPhone", value)
                                    }
                                    placeholder="Enter guardian phone"
                                />
                            ) : (
                                <InfoField
                                    icon={Phone}
                                    label="Guardian Phone"
                                    value={student.guardian?.phone}
                                />
                            )}

                            {isEditing ? (
                                <EditField
                                    icon={MapPin}
                                    label="Guardian Address"
                                    value={profileForm.guardianAddress}
                                    onChange={(value) =>
                                        handleProfileChange(
                                            "guardianAddress",
                                            value
                                        )
                                    }
                                    placeholder="Enter guardian address"
                                    multiline
                                />
                            ) : (
                                <InfoField
                                    icon={MapPin}
                                    label="Guardian Address"
                                    value={student.guardian?.address}
                                />
                            )}
                        </div>
                    </section>

                    {/* Edit Profile Actions */}
                    {isEditing && (
                        <>
                            <div className="border-t border-gray-100" />

                            <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={handleCancelEdit}
                                    disabled={savingProfile}
                                    className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
                                >
                                    <X className="h-4 w-4" />
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    onClick={handleSaveProfile}
                                    disabled={savingProfile}
                                    className="flex items-center justify-center gap-2 rounded-lg bg-red-800 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {savingProfile ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Save className="h-4 w-4" />
                                    )}

                                    {savingProfile
                                        ? "Saving..."
                                        : "Save Changes"}
                                </button>
                            </div>
                        </>
                    )}

                    <div className="border-t border-gray-100" />

                    {/* Account Information */}
                    <section>
                        <div className="mb-5">
                            <h3 className="text-lg font-semibold text-gray-900">
                                Account Information
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                Your student account details and status.
                            </p>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <InfoField
                                icon={ShieldCheck}
                                label="Account Role"
                                value="Student"
                            />

                            <div>
                                <FieldLabel
                                    icon={CircleCheck}
                                    label="Account Status"
                                />

                                <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                                    <span
                                        className={`h-2 w-2 rounded-full ${
                                            student.accountStatus === "ACTIVE"
                                                ? "bg-green-500"
                                                : "bg-red-500"
                                        }`}
                                    />

                                    {student.accountStatus || "Not provided"}
                                </div>
                            </div>

                            <InfoField
                                icon={CalendarDays}
                                label="Account Created Date"
                                value={formatDate(student.createdAt)}
                            />
                        </div>
                    </section>

                    <div className="border-t border-gray-100" />

                    {/* Security / Change Password */}
                    <section>
                        <div className="mb-5">
                            <h3 className="text-lg font-semibold text-gray-900">
                                Security
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                Change your password to keep your account secure.
                            </p>
                        </div>

                        <form
                            onSubmit={handleChangePassword}
                            className="max-w-xl space-y-5"
                        >
                            {/* Current Password */}
                            <div>
                                <FieldLabel
                                    icon={LockKeyhole}
                                    label="Current Password"
                                />

                                <div className="relative">
                                    <input
                                        type={showPasswords ? "text" : "password"}
                                        value={currentPassword}
                                        onChange={(e) =>
                                            setCurrentPassword(e.target.value)
                                        }
                                        placeholder="Enter current password"
                                        autoComplete="current-password"
                                        className="w-full rounded-lg border border-gray-300 px-4 py-3 pr-12 text-sm outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100"
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPasswords(!showPasswords)
                                        }
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-red-700"
                                        aria-label={
                                            showPasswords
                                                ? "Hide passwords"
                                                : "Show passwords"
                                        }
                                    >
                                        {showPasswords ? (
                                            <EyeOff className="h-5 w-5" />
                                        ) : (
                                            <Eye className="h-5 w-5" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* New Password */}
                            <div>
                                <FieldLabel
                                    icon={LockKeyhole}
                                    label="New Password"
                                />

                                <input
                                    type={showPasswords ? "text" : "password"}
                                    value={newPassword}
                                    onChange={(e) =>
                                        setNewPassword(e.target.value)
                                    }
                                    placeholder="Enter new password"
                                    autoComplete="new-password"
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100"
                                />

                                <p className="mt-1 text-xs text-gray-500">
                                    Password must be at least 8 characters.
                                </p>
                            </div>

                            {/* Confirm Password */}
                            <div>
                                <FieldLabel
                                    icon={LockKeyhole}
                                    label="Confirm New Password"
                                />

                                <input
                                    type={showPasswords ? "text" : "password"}
                                    value={confirmPassword}
                                    onChange={(e) =>
                                        setConfirmPassword(e.target.value)
                                    }
                                    placeholder="Confirm your new password"
                                    autoComplete="new-password"
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100"
                                />
                            </div>

                            {/* Change Password Button */}
                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    disabled={changingPassword}
                                    className="flex items-center gap-2 rounded-lg bg-red-800 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {changingPassword ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <LockKeyhole className="h-4 w-4" />
                                    )}

                                    {changingPassword
                                        ? "Updating..."
                                        : "Change Password"}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            </div>
        </div>
    );
}
