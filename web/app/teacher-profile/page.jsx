
"use client";

import { useEffect, useRef, useState } from "react";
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

const API_URL = process.env.NEXT_PUBLIC_API_URL;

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
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-red-700" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-gray-500">Please login to view your profile.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF7F7] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[#7F1D1D] sm:text-3xl">
            Teacher Profile
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Manage your personal information and account security.
          </p>
        </div>

        {/* Profile Card */}
        <div className="overflow-hidden rounded-2xl border border-red-100 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#7F1D1D] to-[#991B1B] px-6 py-8 sm:px-8">
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              {/* Profile Image */}
              <div className="relative">
                <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-white/30 bg-white text-[#7F1D1D]">
                  {previewImage || profileImage ? (
                    <img
                      src={previewImage || profileImage}
                      alt={user.name || "Teacher"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User size={38} />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={uploadingImage || removingImage}
                  title="Change profile photo"
                  className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#7F1D1D] bg-white text-[#7F1D1D] transition hover:bg-red-50 disabled:opacity-50"
                >
                  <Camera size={14} />
                </button>

                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </div>

              <div className="text-center sm:text-left">
                <h2 className="text-xl font-bold text-white">
                  {user.name || "Teacher"}
                </h2>

                <p className="mt-1 text-sm text-red-100">{user.email}</p>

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
                      className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#7F1D1D] transition hover:bg-red-50 disabled:opacity-60"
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
                      className="flex items-center gap-2 rounded-lg border border-white/40 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-60"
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
                    className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-red-100 transition hover:text-white disabled:opacity-50"
                  >
                    {removingImage ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    {removingImage ? "Removing..." : "Remove Photo"}
                  </button>
                )}

                <p className="mt-2 text-xs text-red-100">
                  JPG, PNG or WEBP. Maximum 5 MB.
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">
                  Personal Information
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  View and update your profile details.
                </p>
              </div>

              {!isEditing && (
                <button
                  onClick={handleEdit}
                  className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-800 transition hover:bg-red-100"
                >
                  <Pencil size={15} />
                  Edit Profile
                </button>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {/* Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <div className="relative">
                  <User
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={isEditing ? name : user.name || ""}
                    onChange={(e) => setName(e.target.value)}
                    disabled={!isEditing}
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-sm text-gray-700 outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="email"
                    value={user.email || ""}
                    disabled
                    className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 py-3 pl-10 pr-4 text-sm text-gray-500"
                  />
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Account Role
                </label>
                <div className="relative">
                  <ShieldCheck
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value="Teacher"
                    disabled
                    className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 py-3 pl-10 pr-4 text-sm text-gray-500"
                  />
                </div>
              </div>

              {/* Account Status */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Account Status
                </label>
                <div className="flex h-[46px] items-center gap-2 rounded-lg border border-green-100 bg-green-50 px-4 text-sm font-medium text-green-700">
                  <CheckCircle2 size={17} />
                  Authenticated Account
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-5">
                <button
                  onClick={handleCancelEdit}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
                >
                  <X size={16} />
                  Cancel
                </button>

                <button
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-[#7F1D1D] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-900 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  Save Changes
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Change Password */}
        <div className="mt-7 rounded-2xl border border-red-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-red-50 p-3 text-red-800">
                <LockKeyhole size={21} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-800">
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
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  {field.label}
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type={showPasswords ? "text" : "password"}
                    value={field.value}
                    onChange={(e) => field.setter(e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full rounded-lg border border-gray-200 py-3 pl-10 pr-12 text-sm text-gray-700 outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords(!showPasswords)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-800"
                  >
                    {showPasswords ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            ))}

            <div className="flex justify-end border-t border-gray-100 pt-5">
              <button
                type="submit"
                disabled={changingPassword}
                className="flex items-center gap-2 rounded-lg bg-[#7F1D1D] px-5 py-3 text-sm font-medium text-white transition hover:bg-red-900 disabled:opacity-60"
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
    </div>
  );
}
