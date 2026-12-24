
"use client";

import { useEffect, useState } from "react";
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
} from "lucide-react";
import { toast } from "sonner";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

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

    // Update Profile
    const handleUpdateProfile = async (e) => {
        e.preventDefault();

        if (!name.trim()) {
            return toast.error("Name is required.");
        }

        try {
            setSaving(true);

            const response = await fetch(`${API_URL}/api/users/profile`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                    name: name.trim(),
                    phone: phone.trim(),
                    gender,
                    dateOfBirth: dateOfBirth || null,
                    address: address.trim(),
                }),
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
            <div className="flex min-h-[60vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-red-700" />
            </div>
        );
    }

    // Error State
    if (!user) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
                <User className="h-14 w-14 text-gray-400" />
                <h2 className="text-xl font-semibold text-gray-800">
                    Profile Not Available
                </h2>
                <p className="text-sm text-gray-500">
                    Please login to view your profile.
                </p>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-5xl space-y-6 pt-28 pb-10">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">
                    My Profile
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                    Manage your personal and account information.
                </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {/* Profile Header */}
                <div className="bg-gradient-to-r from-red-950 to-red-800 px-6 py-8 sm:px-8">
                    <div className="flex flex-col items-center gap-5 sm:flex-row">
                        {/* Profile Image */}
                        <div className="relative">
                            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white/20 bg-white text-red-900">
                                {user.image ? (
                                    <img
                                        src={user.image}
                                        alt={user.name}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <User className="h-12 w-12" />
                                )}
                            </div>

                            <div
                                title="Profile photo upload coming soon"
                                className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-red-900 bg-white text-gray-500"
                            >
                                <Camera className="h-4 w-4" />
                            </div>
                        </div>

                        {/* User Information */}
                        <div className="text-center sm:text-left">
                            <h2 className="text-2xl font-bold text-white">
                                {user.name}
                            </h2>

                            <p className="mt-1 text-sm text-red-100">
                                {user.email}
                            </p>

                            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                                <ShieldCheck className="h-4 w-4" />
                                Administrator
                            </div>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-8 p-6 sm:p-8">
                    {/* Personal Information */}
                    <section>
                        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">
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
                                    className="flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-800 transition hover:bg-red-50"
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
                                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-100"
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
                                        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-100"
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
                                        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-red-700 focus:ring-2 focus:ring-red-100"
                                    />
                                ) : (
                                    <DisplayValue value={address || "Not provided"} />
                                )}
                            </div>
                        </div>

                        {isEditing && (
                            <>
                                <div className="mt-6 flex justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={handleCancel}
                                        disabled={saving}
                                        className="flex items-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                                    >
                                        <X className="h-4 w-4" />
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="flex items-center gap-2 rounded-lg bg-red-800 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-900 disabled:opacity-60"
                                    >
                                        {saving ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Save className="h-4 w-4" />
                                        )}
                                        {saving ? "Saving..." : "Save Changes"}
                                    </button>
                                </div>
                            </>
                        )}
                    </section>

                    <div className="border-t border-gray-100" />

                    {/* Account Information */}
                    <section>
                        <div className="mb-5">
                            <h3 className="text-lg font-semibold text-gray-900">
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

                                <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                                    <span className="h-2 w-2 rounded-full bg-green-500" />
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

// Display Value
function DisplayValue({ value }) {
    return (
        <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500">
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
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100"
                />
            ) : (
                <DisplayValue value={value} />
            )}
        </div>
    );
}
