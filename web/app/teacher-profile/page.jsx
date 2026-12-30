
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  User,
  Mail,
  ShieldCheck,
  Pencil,
  Save,
  X,
  LockKeyhole,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  Camera,
  Upload,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { uploadImage } from "@/lib/uploadImage";

const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const labelClassName = "mb-2 block text-sm font-medium text-gray-700";

const iconInputClassName =
  "w-full rounded-xl border border-indigo-100 bg-[#F8F7FF]/60 py-2.5 pl-10 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#3730A3] focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-70";

const primaryButtonClassName =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#3730A3] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClassName =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2.5 text-sm font-semibold text-[#3730A3] transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60";

export default function TeacherProfilePage() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  // Profile Image States
  const imageInputRef = useRef(null);
  const [profileImage, setProfileImage] = useState("");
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

  // Fetch Profile Image
  useEffect(() => {
    if (!user) return;

    let active = true;

    const fetchProfile = async () => {
      try {
        const response = await fetch(`${API_URL}/api/users/profile`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch profile.");
        }

        if (active) {
          setProfileImage(result.data?.image || "");
        }
      } catch (error) {
        if (active) {
          setProfileImage(user.image || "");
        }
      }
    };

    fetchProfile();

    return () => {
      active = false;
    };
  }, [user?.id, user?.image]);

  // Edit Profile
  const handleEdit = () => {
    setName(user?.name || "");
    setIsEditing(true);
  };

  // Save Profile
  const handleSaveProfile = async () => {
    if (!name.trim()) {
      toast.error("Name cannot be empty");
      return;
    }

    setSaving(true);

    try {
      const { error } = await authClient.updateUser({
        name: name.trim(),
      });

      if (error) {
        toast.error(error.message || "Failed to update profile");
        return;
      }

      toast.success("Profile updated successfully");
      setIsEditing(false);
    } catch {
      toast.error("Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  // Cancel Profile Editing
  const handleCancelEdit = () => {
    setName(user?.name || "");
    setIsEditing(false);
  };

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

      // Save Image URL To Database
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

      setProfileImage(result.data?.image || imageUrl);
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

      setProfileImage("");
      handleCancelImage();

      toast.success("Profile image removed successfully.");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setRemovingImage(false);
    }
  };

  // Change Password
  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill in all password fields");
      return;
    }

    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    setChangingPassword(true);

    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
      });

      if (error) {
        toast.error(error.message || "Failed to change password");
        return;
      }

      toast.success("Password changed successfully");

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      toast.error("Something went wrong");
    } finally {
      setChangingPassword(false);
    }
  };

  if (isPending) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 pt-28 lg:pt-36">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#3730A3]" />
          <p className="text-sm text-gray-500">Loading profile...</p>
        </div>
      </div>
    );
  }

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
        {/* Header */}
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            Teacher Profile
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-gray-500 sm:text-base">
            Manage your personal information and account security.
          </p>
        </header>

        {/* Profile Card */}
        <div className="overflow-hidden rounded-2xl border border-indigo-100/70 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#312E81] via-[#3730A3] to-[#4F46E5] px-5 py-6 sm:px-8 sm:py-8">
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              {/* Profile Image */}
              <div className="relative shrink-0">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white/25 bg-white text-[#3730A3]">
                  {previewImage || profileImage ? (
                    <Image
                      src={previewImage || profileImage}
                      alt={user.name || "Teacher"}
                      width={96}
                      height={96}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User size={42} />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={uploadingImage || removingImage}
                  title="Change profile photo"
                  aria-label="Change profile photo"
                  className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#3730A3] bg-white text-[#3730A3] shadow-sm transition hover:bg-indigo-50 disabled:opacity-50"
                >
                  <Camera size={15} />
                </button>

                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </div>

              <div className="min-w-0 text-center sm:text-left">
                <h2 className="break-words text-xl font-bold text-white sm:text-2xl">
                  {user.name || "Teacher"}
                </h2>

                <p className="mt-1 break-all text-sm text-indigo-100">
                  {user.email}
                </p>

                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                  <ShieldCheck size={14} />
                  Teacher Account
                </span>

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
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Upload size={14} />
                      )}
                      {uploadingImage ? "Uploading..." : "Save Photo"}
                    </button>

                    <button
                      type="button"
                      onClick={handleCancelImage}
                      disabled={uploadingImage}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <X size={14} />
                      Cancel
                    </button>
                  </div>
                )}

                {!previewImage && profileImage && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    disabled={removingImage || uploadingImage}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-medium text-indigo-50 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {removingImage ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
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

          <div className="p-5 sm:p-8">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold tracking-tight text-[#1F2937] sm:text-lg">
                  Personal Information
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  View and update your profile details.
                </p>
              </div>

              {!isEditing && (
                <button
                  type="button"
                  onClick={handleEdit}
                  className={`${secondaryButtonClassName} self-start sm:self-auto`}
                >
                  <Pencil size={15} />
                  Edit Profile
                </button>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {/* Name */}
              <div>
                <label className={labelClassName}>Full Name</label>
                <div className="relative">
                  <User
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={isEditing ? name : user.name || ""}
                    onChange={(e) => setName(e.target.value)}
                    disabled={!isEditing}
                    className={iconInputClassName}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className={labelClassName}>Email Address</label>
                <div className="relative">
                  <Mail
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="email"
                    value={user.email || ""}
                    disabled
                    className={iconInputClassName}
                  />
                </div>
              </div>

              {/* Role */}
              <div>
                <label className={labelClassName}>Account Role</label>
                <div className="relative">
                  <ShieldCheck
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value="Teacher"
                    disabled
                    className={iconInputClassName}
                  />
                </div>
              </div>

              {/* Account Status */}
              <div>
                <label className={labelClassName}>Account Status</label>
                <div className="flex min-h-[42px] items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-2.5 text-sm font-medium text-emerald-700">
                  <CheckCircle2 size={17} className="shrink-0" />
                  Authenticated Account
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="mt-6 flex flex-col-reverse gap-3 border-t border-indigo-50 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={saving}
                  className={secondaryButtonClassName}
                >
                  <X size={16} />
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className={primaryButtonClassName}
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Change Password */}
        <div className="rounded-2xl border border-indigo-100/70 bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 p-3 text-[#3730A3]">
                <LockKeyhole size={21} />
              </div>
              <div>
                <h3 className="text-base font-semibold tracking-tight text-[#1F2937] sm:text-lg">
                  Change Password
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Update your password to keep your account secure.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-5">
            {[
              {
                label: "Current Password",
                value: currentPassword,
                setter: setCurrentPassword,
                placeholder: "Enter current password",
              },
              {
                label: "New Password",
                value: newPassword,
                setter: setNewPassword,
                placeholder: "Enter new password",
              },
              {
                label: "Confirm New Password",
                value: confirmPassword,
                setter: setConfirmPassword,
                placeholder: "Confirm new password",
              },
            ].map((field) => (
              <div key={field.label}>
                <label className={labelClassName}>{field.label}</label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type={showPasswords ? "text" : "password"}
                    value={field.value}
                    onChange={(e) => field.setter(e.target.value)}
                    placeholder={field.placeholder}
                    className={`${iconInputClassName} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    aria-label={
                      showPasswords ? "Hide passwords" : "Show passwords"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-gray-400 transition hover:text-[#3730A3]"
                  >
                    {showPasswords ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            ))}

            <div className="flex justify-end border-t border-indigo-50 pt-5">
              <button
                type="submit"
                disabled={changingPassword}
                className={`${primaryButtonClassName} w-full sm:w-auto`}
              >
                {changingPassword ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <LockKeyhole size={17} />
                )}
                Update Password
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
