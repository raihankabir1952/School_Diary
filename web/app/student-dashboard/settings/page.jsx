"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CircleCheck,
  Eye,
  EyeOff,
  GraduationCap,
  Hash,
  Loader2,
  LockKeyhole,
  Mail,
  MapPin,
  Pencil,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard, Badge, WelcomeSection } from "@/components/dashboard/widgets";
import { authClient } from "@/lib/auth-client";
import { uploadImage } from "@/lib/uploadImage";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const inputClassName =
  "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 px-4 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60";

const labelClassName = "mb-2 block text-sm font-medium text-gray-700";

const formatDate = (date) => {
  if (!date) return "Not provided";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not provided";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};

const toDateInputValue = (date) => {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  return parsed.toISOString().slice(0, 10);
};

const buildProfileForm = (data) => ({
  name: data?.name || "",
  phone: data?.phone || "",
  gender: data?.gender || "",
  dateOfBirth: toDateInputValue(data?.dateOfBirth),
  address: data?.address || "",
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

export default function StudentSettingsPage() {
  const [user, setUser] = useState(null);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const imageInputRef = useRef(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewImage, setPreviewImage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [removingImage, setRemovingImage] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    gender: "",
    dateOfBirth: "",
    address: "",
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadProfiles = async () => {
      setLoading(true);
      setError("");

      try {
        const [userResponse, studentResponse] = await Promise.all([
          fetch(`${API_URL}/api/users/profile`, {
            credentials: "include",
            cache: "no-store",
          }),
          fetch(`${API_URL}/api/students/my-profile`, {
            credentials: "include",
            cache: "no-store",
          }),
        ]);

        const [userResult, studentResult] = await Promise.all([
          userResponse.json(),
          studentResponse.json(),
        ]);

        if (!userResponse.ok || !userResult.success) {
          throw new Error(
            userResult.message || "Failed to load your account information."
          );
        }

        if (!studentResponse.ok || !studentResult.success) {
          throw new Error(
            studentResult.message || "Failed to load your student profile."
          );
        }

        if (cancelled) return;

        setUser(userResult.data);
        setStudent(studentResult.data);
        setProfileForm(buildProfileForm(userResult.data));
      } catch (err) {
        if (cancelled) return;
        setError(err.message || "Failed to load settings.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProfiles();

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

  const handleUploadProfileImage = async () => {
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
        ...previous,
        ...(result.data || {}),
        image: imageUrl,
      }));

      clearSelectedImage();
      toast.success("Profile image updated successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to update profile image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveProfileImage = async () => {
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
        ...previous,
        ...(result.data || {}),
        image: "",
      }));

      clearSelectedImage();
      toast.success("Profile image removed successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to remove profile image.");
    } finally {
      setRemovingImage(false);
    }
  };

  const handleEditStart = () => {
    setProfileForm(buildProfileForm(user));
    setIsEditing(true);
  };

  const handleEditCancel = () => {
    setProfileForm(buildProfileForm(user));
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

    if (!profileForm.name.trim()) {
      toast.error("Full name is required.");
      return;
    }

    const payload = {
      name: profileForm.name.trim(),
      phone: profileForm.phone.trim(),
      address: profileForm.address.trim(),
    };

    if (profileForm.gender) {
      payload.gender = profileForm.gender;
    }

    if (profileForm.dateOfBirth) {
      payload.dateOfBirth = profileForm.dateOfBirth;
    }

    setSavingProfile(true);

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
        throw new Error(result.message || "Failed to update profile.");
      }

      const nextUser = {
        ...user,
        ...(result.data || {}),
        image: result.data?.image ?? user?.image ?? "",
      };

      setUser(nextUser);
      setProfileForm(buildProfileForm(nextUser));
      setIsEditing(false);
      toast.success("Profile updated successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New password and confirm password do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      toast.error("New password must be different from current password.");
      return;
    }

    setChangingPassword(true);

    try {
      const { error: changeError } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (changeError) {
        throw new Error(changeError.message || "Password change failed.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password changed successfully.");
    } catch (err) {
      toast.error(err.message || "Password change failed.");
    } finally {
      setChangingPassword(false);
    }
  };

  const retry = () => setReloadKey((key) => key + 1);

  const classAndSection = [student?.className, student?.sectionName]
    .filter(Boolean)
    .join(" / ");

  const displayImage = previewImage || user?.image || "";
  const displayName = user?.name || student?.name || "Student";
  const displayEmail = user?.email || student?.loginEmail || "";
  const initial = displayName.trim().charAt(0).toUpperCase() || "S";
  const isAccountActive = student?.accountStatus === "ACTIVE";

  return (
    <div className="space-y-6">
      <WelcomeSection
        title="Settings"
        subtitle="Manage your profile photo, personal information, and account security."
      >
        <button
          type="button"
          onClick={retry}
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </WelcomeSection>

      {loading ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 rounded-2xl border border-indigo-100/70 bg-white p-10 text-center shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
          <p className="text-sm text-gray-500">Loading your settings...</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center sm:p-6">
          <AlertCircle className="mx-auto text-red-500" size={34} />
          <h2 className="mt-3 font-semibold text-red-700">
            Failed to load settings
          </h2>
          <p className="mt-1 break-words text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Try Again
          </button>
        </div>
      ) : !user ? (
        <div className="rounded-2xl border border-dashed border-indigo-200 bg-white/70 px-5 py-10 text-center sm:py-14">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-400">
            <User size={28} />
          </div>
          <h2 className="mt-4 text-lg font-bold text-[#1F2937]">
            Account Not Available
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-gray-500">
            Please login with your student account.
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
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Upload size={16} />
                      {user.image ? "Change Photo" : "Choose Photo"}
                    </button>

                    {user.image && !selectedImage && (
                      <button
                        type="button"
                        onClick={handleRemoveProfileImage}
                        disabled={uploadingImage || removingImage}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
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
                        onClick={handleUploadProfileImage}
                        disabled={uploadingImage}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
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
                        className="inline-flex items-center justify-center rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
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
                    <InfoTile label="Email Address" value={displayEmail} />
                    <InfoTile label="Phone Number" value={user.phone} />
                    <InfoTile label="Gender" value={user.gender} />
                    <InfoTile
                      label="Date of Birth"
                      value={
                        user.dateOfBirth
                          ? formatDate(user.dateOfBirth)
                          : "Not provided"
                      }
                    />
                    <InfoTile label="Address" value={user.address} />
                  </div>

                  <div className="mt-5 flex justify-end">
                    <button
                      type="button"
                      onClick={handleEditStart}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 sm:w-auto"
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
                        htmlFor="settings-name"
                        className={labelClassName}
                      >
                        Full Name
                      </label>
                      <input
                        id="settings-name"
                        type="text"
                        value={profileForm.name}
                        onChange={(event) =>
                          handleProfileChange("name", event.target.value)
                        }
                        placeholder="Enter your full name"
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="settings-email"
                        className={labelClassName}
                      >
                        Email Address
                      </label>
                      <input
                        id="settings-email"
                        type="email"
                        value={displayEmail}
                        disabled
                        className={`${inputClassName} cursor-not-allowed opacity-70`}
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        Email is managed by the school office.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="settings-phone"
                        className={labelClassName}
                      >
                        Phone Number
                      </label>
                      <input
                        id="settings-phone"
                        type="text"
                        value={profileForm.phone}
                        onChange={(event) =>
                          handleProfileChange("phone", event.target.value)
                        }
                        placeholder="Enter phone number"
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="settings-gender"
                        className={labelClassName}
                      >
                        Gender
                      </label>
                      <select
                        id="settings-gender"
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
                        htmlFor="settings-dob"
                        className={labelClassName}
                      >
                        Date of Birth
                      </label>
                      <input
                        id="settings-dob"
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
                        htmlFor="settings-address"
                        className={labelClassName}
                      >
                        Address
                      </label>
                      <textarea
                        id="settings-address"
                        rows={3}
                        value={profileForm.address}
                        onChange={(event) =>
                          handleProfileChange("address", event.target.value)
                        }
                        placeholder="Enter your address"
                        className={`${inputClassName} resize-none`}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={handleEditCancel}
                      disabled={savingProfile}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <X size={16} />
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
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
              subtitle="Your student account details."
            >
              <div className="space-y-5">
                <AccountRow icon={User} label="Full Name">
                  {displayName}
                </AccountRow>

                <AccountRow icon={Mail} label="Email Address">
                  {displayEmail}
                </AccountRow>

                <AccountRow icon={ShieldCheck} label="Role">
                  <Badge className="bg-indigo-50 text-[#3730A3]">
                    {user.userRole === "STUDENT" || !user.userRole
                      ? "Student"
                      : user.userRole}
                  </Badge>
                </AccountRow>

                <AccountRow icon={CircleCheck} label="Account Status">
                  <span className="inline-flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isAccountActive ? "bg-emerald-500" : "bg-red-500"
                      }`}
                    />
                    {student?.accountStatus || "Not provided"}
                  </span>
                </AccountRow>

                <AccountRow icon={Hash} label="Student ID">
                  {student?.studentId}
                </AccountRow>

                <AccountRow icon={GraduationCap} label="Class & Section">
                  {classAndSection}
                </AccountRow>

                <AccountRow icon={BookOpen} label="Roll Number">
                  {student?.rollNumber}
                </AccountRow>

                <AccountRow icon={CalendarDays} label="Academic Year">
                  {student?.academicYear}
                </AccountRow>

                <AccountRow icon={Users} label="Guardian">
                  {student?.guardian?.name
                    ? `${student.guardian.name}${
                        student.guardian.relationship
                          ? ` (${student.guardian.relationship})`
                          : ""
                      }`
                    : null}
                </AccountRow>

                <AccountRow icon={MapPin} label="Account Created">
                  {formatDate(user.createdAt || student?.createdAt)}
                </AccountRow>
              </div>
            </SectionCard>

            <SectionCard
              title="Change Password"
              subtitle="Use a strong password you do not use elsewhere."
            >
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label
                    htmlFor="current-password"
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
                      id="current-password"
                      type={showPasswords ? "text" : "password"}
                      value={currentPassword}
                      onChange={(event) =>
                        setCurrentPassword(event.target.value)
                      }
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
                  <label htmlFor="new-password" className={labelClassName}>
                    New Password
                  </label>
                  <input
                    id="new-password"
                    type={showPasswords ? "text" : "password"}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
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
                    htmlFor="confirm-password"
                    className={labelClassName}
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="confirm-password"
                    type={showPasswords ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    placeholder="Confirm your new password"
                    autoComplete="new-password"
                    className={inputClassName}
                  />
                </div>

                <button
                  type="submit"
                  disabled={changingPassword}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60"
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
          </div>
        </div>
      )}
    </div>
  );
}
