"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  CalendarDays,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  SectionCard,
  WelcomeSection,
} from "@/components/dashboard/widgets";
import { authClient } from "@/lib/auth-client";
import { uploadImage } from "@/lib/uploadImage";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const EMPTY_PROFILE_FORM = {
  name: "",
  phone: "",
  gender: "",
  dateOfBirth: "",
  address: "",
};

const inputClassName =
  "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-70";

const labelClassName = "mb-2 block text-sm font-medium text-gray-700";

const formatRole = (role) => {
  if (!role) return "Not provided";

  if (role === "PARENT") return "Parent";

  return role
    .split("_")
    .filter(Boolean)
    .map(
      (part) =>
        part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
    )
    .join(" ");
};

const toDateInputValue = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toISOString().slice(0, 10);
};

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

const buildProfileForm = (data = {}) => ({
  name: data.name || "",
  phone: data.phone || "",
  gender: data.gender || "",
  dateOfBirth: toDateInputValue(data.dateOfBirth),
  address: data.address || "",
});

function InfoTile({ label, value }) {
  return (
    <div className="rounded-xl border border-indigo-50 bg-[#F8F7FF] px-4 py-3">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-[#1F2937]">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function AccountRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[#3730A3]">
        <Icon size={17} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <div className="mt-0.5 break-words text-sm font-semibold text-gray-800">
          {children || "Not provided"}
        </div>
      </div>
    </div>
  );
}

export default function ParentAccountSettings({
  title = "Settings",
  subtitle = "Manage your profile photo, personal information, and account security.",
  showPasswordChange = false,
}) {
  const imageInputRef = useRef(null);

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [profileForm, setProfileForm] = useState(EMPTY_PROFILE_FORM);
  const [isEditing, setIsEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");

  const [selectedImage, setSelectedImage] = useState(null);
  const [previewImage, setPreviewImage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [removingImage, setRemovingImage] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const response = await fetch(`${API_URL}/api/users/profile`, {
          credentials: "include",
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to load profile.");
        }

        if (cancelled) return;

        setUser(result.data);
        setProfileForm(buildProfileForm(result.data));
        setError("");
      } catch (err) {
        if (cancelled) return;
        setUser(null);
        setError(err.message || "Failed to load profile.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const clearSelectedImage = () => {
    if (previewImage) {
      URL.revokeObjectURL(previewImage);
    }

    setSelectedImage(null);
    setPreviewImage("");

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  const retry = () => {
    clearSelectedImage();
    setIsEditing(false);
    setProfileError("");
    setError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Only JPG, PNG, and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size cannot exceed 5 MB.");
      event.target.value = "";
      return;
    }

    if (previewImage) {
      URL.revokeObjectURL(previewImage);
    }

    setSelectedImage(file);
    setPreviewImage(URL.createObjectURL(file));
  };

  const handleUploadImage = async () => {
    if (!selectedImage) {
      toast.error("Please select an image.");
      return;
    }

    setUploadingImage(true);

    try {
      const imageUrl = await uploadImage(selectedImage);

      const response = await fetch(`${API_URL}/api/users/profile`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ image: imageUrl }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update profile image.");
      }

      setUser((previous) => ({
        ...(previous || {}),
        ...(result.data || {}),
        image: result.data?.image ?? imageUrl,
      }));

      clearSelectedImage();
      toast.success("Profile photo updated successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to update profile image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveImage = async () => {
    if (!user?.image) return;

    setRemovingImage(true);

    try {
      const response = await fetch(`${API_URL}/api/users/profile-image`, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to remove profile image.");
      }

      setUser((previous) => ({
        ...(previous || {}),
        ...(result.data || {}),
        image: result.data?.image ?? null,
      }));

      clearSelectedImage();
      toast.success("Profile photo removed successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to remove profile image.");
    } finally {
      setRemovingImage(false);
    }
  };

  const handleEditStart = () => {
    setProfileForm(buildProfileForm(user || {}));
    setProfileError("");
    setIsEditing(true);
  };

  const handleEditCancel = () => {
    setProfileForm(buildProfileForm(user || {}));
    setProfileError("");
    setIsEditing(false);
  };

  const handleProfileChange = (field, value) => {
    setProfileForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();

    const trimmedName = profileForm.name.trim();

    if (!trimmedName) {
      const message = "Full name is required.";
      setProfileError(message);
      toast.error(message);
      return;
    }

    const payload = {
      name: trimmedName,
      phone: profileForm.phone.trim(),
      address: profileForm.address.trim(),
    };

    // Only include gender when it has a value; the backend rejects "".
    if (profileForm.gender) {
      payload.gender = profileForm.gender;
    }

    if (profileForm.dateOfBirth) {
      payload.dateOfBirth = profileForm.dateOfBirth;
    }

    setSavingProfile(true);
    setProfileError("");

    try {
      const response = await fetch(`${API_URL}/api/users/profile`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Profile update failed.");
      }

      const updatedUser = result.data || { ...user, ...payload };

      setUser(updatedUser);
      setProfileForm(buildProfileForm(updatedUser));
      setIsEditing(false);
      toast.success("Profile updated successfully.");
    } catch (err) {
      const message = err.message || "Profile update failed.";
      setProfileError(message);
      toast.error(message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      const message = "Please fill in all password fields.";
      setPasswordError(message);
      toast.error(message);
      return;
    }

    if (newPassword.length < 8) {
      const message = "New password must be at least 8 characters.";
      setPasswordError(message);
      toast.error(message);
      return;
    }

    if (newPassword !== confirmPassword) {
      const message = "New password and confirm password do not match.";
      setPasswordError(message);
      toast.error(message);
      return;
    }

    if (currentPassword === newPassword) {
      const message = "New password must be different from current password.";
      setPasswordError(message);
      toast.error(message);
      return;
    }

    setChangingPassword(true);
    setPasswordError("");

    try {
      const { error: changeError } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (changeError) {
        const message =
          typeof changeError === "string"
            ? changeError
            : changeError.message || "Password change failed.";
        throw new Error(message);
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password changed successfully.");
    } catch (err) {
      const message = err.message || "Password change failed.";
      setPasswordError(message);
      toast.error(message);
    } finally {
      setChangingPassword(false);
    }
  };

  const displayImage = previewImage || user?.image || "";
  const displayName = user?.name || "Parent";
  const initial = displayName.trim().charAt(0).toUpperCase() || "P";
  const roleLabel = formatRole(user?.userRole);

  return (
    <div className="space-y-6">
      <WelcomeSection title={title} subtitle={subtitle}>
        <button
          type="button"
          onClick={retry}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-medium text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </WelcomeSection>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center rounded-2xl border border-indigo-50 bg-white shadow-sm">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
            <p className="text-sm text-gray-500">Loading your account...</p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle className="mx-auto text-red-500" size={34} />
          <h2 className="mt-3 font-semibold text-red-700">
            Failed to load your account
          </h2>
          <p className="mt-1 text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-4 rounded-xl bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800"
          >
            Try Again
          </button>
        </div>
      ) : !user ? (
        <div className="rounded-2xl border border-dashed border-indigo-200 bg-white px-5 py-16 text-center">
          <User className="mx-auto text-indigo-300" size={44} />
          <h2 className="mt-4 text-lg font-bold text-gray-800">
            Account Not Available
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Please login with your parent account to view your details.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <SectionCard
              title="Profile Photo"
              subtitle="Choose a clear photo to personalise your account."
            >
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-indigo-50 bg-indigo-100 text-2xl font-bold text-[#3730A3]">
                  {displayImage ? (
                    <Image
                      src={displayImage}
                      alt={displayName}
                      width={112}
                      height={112}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{initial}</span>
                  )}
                </div>

                <div className="space-y-3">
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageSelect}
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      disabled={uploadingImage || removingImage}
                      className="flex items-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Upload size={16} />
                      {user.image ? "Change Photo" : "Choose Photo"}
                    </button>

                    {user.image && !selectedImage && (
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        disabled={uploadingImage || removingImage}
                        className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Trash2 size={16} />
                        {removingImage ? "Removing..." : "Remove"}
                      </button>
                    )}
                  </div>

                  {selectedImage && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleUploadImage}
                        disabled={uploadingImage}
                        className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {uploadingImage ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Save size={16} />
                        )}
                        {uploadingImage ? "Uploading..." : "Save Photo"}
                      </button>

                      <button
                        type="button"
                        onClick={clearSelectedImage}
                        disabled={uploadingImage}
                        className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  <p className="text-xs text-gray-500">
                    JPG, PNG or WEBP. Maximum 5 MB.
                  </p>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title="Personal Information"
              subtitle="Update the basic information connected to your account."
            >
              {!isEditing ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <InfoTile label="Full Name" value={user.name} />
                    <InfoTile label="Email Address" value={user.email} />
                    <InfoTile label="Phone Number" value={user.phone} />
                    <InfoTile label="Gender" value={user.gender} />
                    <InfoTile
                      label="Date of Birth"
                      value={
                        user.dateOfBirth
                          ? formatDateForDisplay(user.dateOfBirth)
                          : "Not provided"
                      }
                    />
                    <InfoTile label="Address" value={user.address} />
                  </div>

                  <div className="mt-5 flex justify-end">
                    <button
                      type="button"
                      onClick={handleEditStart}
                      className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50"
                    >
                      <Pencil size={16} />
                      Edit Profile
                    </button>
                  </div>
                </>
              ) : (
                <form onSubmit={handleSaveProfile} className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="parent-profile-name"
                        className={labelClassName}
                      >
                        Full Name
                      </label>
                      <input
                        id="parent-profile-name"
                        type="text"
                        value={profileForm.name}
                        onChange={(event) =>
                          handleProfileChange("name", event.target.value)
                        }
                        placeholder="Enter your full name"
                        autoComplete="name"
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="parent-profile-email"
                        className={labelClassName}
                      >
                        Email Address
                      </label>
                      <input
                        id="parent-profile-email"
                        type="email"
                        value={user.email || ""}
                        disabled
                        className={inputClassName}
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        Email is managed by the school office.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="parent-profile-phone"
                        className={labelClassName}
                      >
                        Phone Number
                      </label>
                      <input
                        id="parent-profile-phone"
                        type="tel"
                        value={profileForm.phone}
                        onChange={(event) =>
                          handleProfileChange("phone", event.target.value)
                        }
                        placeholder="Enter phone number"
                        autoComplete="tel"
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="parent-profile-gender"
                        className={labelClassName}
                      >
                        Gender
                      </label>
                      <select
                        id="parent-profile-gender"
                        value={profileForm.gender}
                        onChange={(event) =>
                          handleProfileChange("gender", event.target.value)
                        }
                        className={inputClassName}
                      >
                        <option value="">Not specified</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="parent-profile-dob"
                        className={labelClassName}
                      >
                        Date of Birth
                      </label>
                      <input
                        id="parent-profile-dob"
                        type="date"
                        value={profileForm.dateOfBirth}
                        onChange={(event) =>
                          handleProfileChange(
                            "dateOfBirth",
                            event.target.value
                          )
                        }
                        className={inputClassName}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="parent-profile-address"
                        className={labelClassName}
                      >
                        Address
                      </label>
                      <textarea
                        id="parent-profile-address"
                        rows={3}
                        value={profileForm.address}
                        onChange={(event) =>
                          handleProfileChange("address", event.target.value)
                        }
                        placeholder="Enter your address"
                        autoComplete="street-address"
                        className={`${inputClassName} resize-none`}
                      />
                    </div>
                  </div>

                  {profileError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                      {profileError}
                    </div>
                  )}

                  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={handleEditCancel}
                      disabled={savingProfile}
                      className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <X size={16} />
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingProfile ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Save size={16} />
                      )}
                      {savingProfile ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}
            </SectionCard>
          </div>

          <div className="space-y-6">
            <SectionCard
              title="Account Information"
              subtitle="Your parent account details."
            >
              <div className="space-y-5">
                <AccountRow icon={User} label="Full Name">
                  {user.name}
                </AccountRow>

                <AccountRow icon={Mail} label="Email Address">
                  {user.email}
                </AccountRow>

                <AccountRow icon={ShieldCheck} label="Role">
                  <Badge className="bg-indigo-50 text-[#3730A3]">
                    {roleLabel}
                  </Badge>
                </AccountRow>

                <AccountRow icon={Phone} label="Phone Number">
                  {user.phone}
                </AccountRow>

                <AccountRow icon={MapPin} label="Address">
                  {user.address}
                </AccountRow>

                <AccountRow icon={CalendarDays} label="Account Created">
                  {user.createdAt
                    ? formatDateForDisplay(user.createdAt)
                    : null}
                </AccountRow>
              </div>
            </SectionCard>

            {showPasswordChange && (
              <SectionCard
                title="Change Password"
                subtitle="Use a strong password you do not use elsewhere."
              >
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <label
                      htmlFor="parent-current-password"
                      className={labelClassName}
                    >
                      Current Password
                    </label>
                    <div className="relative">
                      <LockKeyhole
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        id="parent-current-password"
                        type={showPasswords ? "text" : "password"}
                        value={currentPassword}
                        onChange={(event) => {
                          setCurrentPassword(event.target.value);
                          setPasswordError("");
                        }}
                        placeholder="Enter current password"
                        autoComplete="current-password"
                        className={`${inputClassName} pl-10 pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords((value) => !value)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-500 transition hover:bg-gray-100 hover:text-[#3730A3]"
                        aria-label={
                          showPasswords ? "Hide passwords" : "Show passwords"
                        }
                      >
                        {showPasswords ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="parent-new-password"
                      className={labelClassName}
                    >
                      New Password
                    </label>
                    <input
                      id="parent-new-password"
                      type={showPasswords ? "text" : "password"}
                      value={newPassword}
                      onChange={(event) => {
                        setNewPassword(event.target.value);
                        setPasswordError("");
                      }}
                      placeholder="Enter new password"
                      autoComplete="new-password"
                      className={inputClassName}
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Password must be at least 8 characters.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="parent-confirm-password"
                      className={labelClassName}
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="parent-confirm-password"
                      type={showPasswords ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        setPasswordError("");
                      }}
                      placeholder="Confirm your new password"
                      autoComplete="new-password"
                      className={inputClassName}
                    />
                  </div>

                  {passwordError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                      {passwordError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {changingPassword ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <LockKeyhole size={16} />
                    )}
                    {changingPassword ? "Updating..." : "Change Password"}
                  </button>
                </form>
              </SectionCard>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
