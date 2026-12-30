"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Briefcase,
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
  X,
} from "lucide-react";
import { toast } from "sonner";
import { SectionCard, Badge, WelcomeSection } from "@/components/dashboard/widgets";
import { authClient } from "@/lib/auth-client";
import { uploadImage } from "@/lib/uploadImage";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const inputClassName =
  "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100";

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

const buildProfileForm = (teacher, user) => ({
  name: teacher?.name || user?.name || "",
  phone: teacher?.phone || user?.phone || "",
  gender: teacher?.gender || user?.gender || "",
  dateOfBirth: toDateInputValue(
    teacher?.dateOfBirth || user?.dateOfBirth
  ),
  bloodGroup: teacher?.bloodGroup || "",
  address: teacher?.address || user?.address || "",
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

export default function TeacherSettingsPage() {
  const [user, setUser] = useState(null);
  const [teacher, setTeacher] = useState(null);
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
  const [profileError, setProfileError] = useState("");
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    gender: "",
    dateOfBirth: "",
    bloodGroup: "",
    address: "",
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadProfiles = async () => {
      setLoading(true);
      setError("");

      try {
        if (!API_URL) {
          throw new Error("API URL is not configured.");
        }

        const [userResponse, teacherResponse] = await Promise.all([
          fetch(`${API_URL}/api/users/profile`, {
            credentials: "include",
            cache: "no-store",
          }),
          fetch(`${API_URL}/api/teachers/my-profile`, {
            credentials: "include",
            cache: "no-store",
          }),
        ]);

        const [userResult, teacherResult] = await Promise.all([
          userResponse.json().catch(() => ({})),
          teacherResponse.json().catch(() => ({})),
        ]);

        if (!userResponse.ok || !userResult.success) {
          throw new Error(
            userResult.message || "Failed to load your account information."
          );
        }

        if (!teacherResponse.ok || !teacherResult.success) {
          throw new Error(
            teacherResult.message || "Failed to load your teacher profile."
          );
        }

        if (cancelled) return;

        setUser(userResult.data);
        setTeacher(teacherResult.data);
        setProfileForm(buildProfileForm(teacherResult.data, userResult.data));
        setIsEditing(false);
        setProfileError("");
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

  useEffect(() => {
    return () => {
      if (previewImage) {
        URL.revokeObjectURL(previewImage);
      }
    };
  }, [previewImage]);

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
      const result = await response.json().catch(() => ({}));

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
      const result = await response.json().catch(() => ({}));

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
    setProfileForm(buildProfileForm(teacher, user));
    setProfileError("");
    setIsEditing(true);
  };

  const handleEditCancel = () => {
    setProfileForm(buildProfileForm(teacher, user));
    setProfileError("");
    setIsEditing(false);
  };

  const handleProfileChange = (field, value) => {
    setProfileForm((previous) => ({
      ...previous,
      [field]: value,
    }));
    if (profileError) {
      setProfileError("");
    }
  };

  const showProfileError = (message) => {
    setProfileError(message);
    toast.error(message);
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();

    const name = profileForm.name.trim();
    const phone = profileForm.phone.trim();
    const address = profileForm.address.trim();
    const gender = profileForm.gender;
    const dateOfBirth = profileForm.dateOfBirth;
    const bloodGroup = profileForm.bloodGroup.trim();

    if (!name) {
      showProfileError("Full name is required.");
      return;
    }

    if (!phone) {
      showProfileError("Phone number is required.");
      return;
    }

    if (!gender) {
      showProfileError("Gender is required.");
      return;
    }

    if (!dateOfBirth) {
      showProfileError("Date of birth is required.");
      return;
    }

    if (!address) {
      showProfileError("Address is required.");
      return;
    }

    if (teacher?.joiningDate) {
      const birthDate = new Date(dateOfBirth);
      const joiningDate = new Date(teacher.joiningDate);

      if (
        !Number.isNaN(birthDate.getTime()) &&
        !Number.isNaN(joiningDate.getTime()) &&
        birthDate >= joiningDate
      ) {
        showProfileError("Date of birth must be before joining date.");
        return;
      }
    }

    const payload = {
      name,
      phone,
      gender,
      dateOfBirth,
      address,
      bloodGroup,
    };

    setSavingProfile(true);
    setProfileError("");

    try {
      const response = await fetch(`${API_URL}/api/teachers/my-profile`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update profile.");
      }

      const updatedTeacher = {
        ...teacher,
        ...payload,
        ...(result.data || {}),
      };

      setTeacher(updatedTeacher);
      setUser((previous) =>
        previous
          ? {
              ...previous,
              name: updatedTeacher.name,
              phone: updatedTeacher.phone,
              gender: updatedTeacher.gender,
              dateOfBirth: updatedTeacher.dateOfBirth,
              address: updatedTeacher.address,
            }
          : previous
      );
      setProfileForm(buildProfileForm(updatedTeacher, user));
      setIsEditing(false);
      toast.success(result.message || "Profile updated successfully.");
    } catch (err) {
      showProfileError(err.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const showPasswordError = (message) => {
    setPasswordError(message);
    toast.error(message);
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      showPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      showPasswordError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      showPasswordError("New password and confirm password do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      showPasswordError("New password must be different from current password.");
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
        throw new Error(changeError.message || "Password change failed.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password changed successfully.");
    } catch (err) {
      showPasswordError(err.message || "Password change failed.");
    } finally {
      setChangingPassword(false);
    }
  };

  const retry = () => setReloadKey((key) => key + 1);

  const displayImage = previewImage || user?.image || "";
  const displayName = teacher?.name || user?.name || "Teacher";
  const displayEmail = user?.email || "";
  const displayPhone = teacher?.phone || user?.phone || "";
  const displayGender = teacher?.gender || user?.gender || "";
  const displayDob = teacher?.dateOfBirth || user?.dateOfBirth;
  const displayBloodGroup = teacher?.bloodGroup || "";
  const displayAddress = teacher?.address || user?.address || "";
  const initial = displayName.trim().charAt(0).toUpperCase() || "T";
  const isAccountActive = teacher?.accountStatus === "ACTIVE";
  const roleLabel =
    user?.userRole === "TEACHER" || !user?.userRole
      ? "Teacher"
      : user.userRole;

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
          className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-sm font-medium text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </WelcomeSection>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle className="mx-auto text-red-500" size={34} />
          <h2 className="mt-3 font-semibold text-red-700">
            Failed to load settings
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
      ) : !user || !teacher ? (
        <div className="rounded-2xl border border-dashed border-indigo-200 bg-white px-5 py-16 text-center">
          <User className="mx-auto text-indigo-300" size={44} />
          <h2 className="mt-4 text-lg font-bold text-gray-800">
            Teacher Profile Not Available
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Please login with your teacher account.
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
                        onClick={handleRemoveProfileImage}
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
                        onClick={handleUploadProfileImage}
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
              subtitle="Update the personal information connected to your teacher account."
            >
              {!isEditing ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <InfoTile label="Full Name" value={displayName} />
                    <InfoTile label="Email Address" value={displayEmail} />
                    <InfoTile label="Phone Number" value={displayPhone} />
                    <InfoTile label="Gender" value={displayGender} />
                    <InfoTile
                      label="Date of Birth"
                      value={
                        displayDob ? formatDate(displayDob) : "Not provided"
                      }
                    />
                    <InfoTile label="Blood Group" value={displayBloodGroup} />
                    <InfoTile label="Address" value={displayAddress} />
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
                        htmlFor="teacher-settings-name"
                        className={labelClassName}
                      >
                        Full Name
                      </label>
                      <input
                        id="teacher-settings-name"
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
                        htmlFor="teacher-settings-email"
                        className={labelClassName}
                      >
                        Email Address
                      </label>
                      <input
                        id="teacher-settings-email"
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
                        htmlFor="teacher-settings-phone"
                        className={labelClassName}
                      >
                        Phone Number
                      </label>
                      <input
                        id="teacher-settings-phone"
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
                        htmlFor="teacher-settings-gender"
                        className={labelClassName}
                      >
                        Gender
                      </label>
                      <select
                        id="teacher-settings-gender"
                        value={profileForm.gender}
                        onChange={(event) =>
                          handleProfileChange("gender", event.target.value)
                        }
                        className={inputClassName}
                      >
                        <option value="">Select gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="teacher-settings-dob"
                        className={labelClassName}
                      >
                        Date of Birth
                      </label>
                      <input
                        id="teacher-settings-dob"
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

                    <div>
                      <label
                        htmlFor="teacher-settings-blood-group"
                        className={labelClassName}
                      >
                        Blood Group
                      </label>
                      <input
                        id="teacher-settings-blood-group"
                        type="text"
                        value={profileForm.bloodGroup}
                        onChange={(event) =>
                          handleProfileChange("bloodGroup", event.target.value)
                        }
                        placeholder="Example: A+, B+, AB+"
                        className={inputClassName}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="teacher-settings-address"
                        className={labelClassName}
                      >
                        Address
                      </label>
                      <textarea
                        id="teacher-settings-address"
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

                  {profileError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                      <AlertCircle size={16} className="mt-0.5 shrink-0" />
                      <span>{profileError}</span>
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
              subtitle="Your teacher account details."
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
                    {roleLabel}
                  </Badge>
                </AccountRow>

                <AccountRow icon={CircleCheck} label="Account Status">
                  <span className="inline-flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isAccountActive ? "bg-emerald-500" : "bg-red-500"
                      }`}
                    />
                    {teacher?.accountStatus || "Not provided"}
                  </span>
                </AccountRow>

                <AccountRow icon={Hash} label="Teacher ID">
                  {teacher?.teacherId}
                </AccountRow>

                <AccountRow icon={Briefcase} label="Designation">
                  {teacher?.designation}
                </AccountRow>

                <AccountRow icon={GraduationCap} label="Qualification">
                  {teacher?.qualification}
                </AccountRow>

                <AccountRow icon={CalendarDays} label="Joining Date">
                  {teacher?.joiningDate ? formatDate(teacher.joiningDate) : null}
                </AccountRow>

                <AccountRow icon={Briefcase} label="Employment Type">
                  {teacher?.employmentType}
                </AccountRow>

                <AccountRow icon={MapPin} label="Account Created">
                  {formatDate(user?.createdAt || teacher?.createdAt)}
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
                    htmlFor="teacher-current-password"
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
                      id="teacher-current-password"
                      type={showPasswords ? "text" : "password"}
                      value={currentPassword}
                      onChange={(event) => {
                        setCurrentPassword(event.target.value);
                        if (passwordError) setPasswordError("");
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
                    htmlFor="teacher-new-password"
                    className={labelClassName}
                  >
                    New Password
                  </label>
                  <input
                    id="teacher-new-password"
                    type={showPasswords ? "text" : "password"}
                    value={newPassword}
                    onChange={(event) => {
                      setNewPassword(event.target.value);
                      if (passwordError) setPasswordError("");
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
                    htmlFor="teacher-confirm-password"
                    className={labelClassName}
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="teacher-confirm-password"
                    type={showPasswords ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      if (passwordError) setPasswordError("");
                    }}
                    placeholder="Confirm your new password"
                    autoComplete="new-password"
                    className={inputClassName}
                  />
                </div>

                {passwordError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <span>{passwordError}</span>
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
          </div>
        </div>
      )}
    </div>
  );
}
