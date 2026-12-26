
"use client";

import { useEffect, useState } from "react";
import {
  User,
  Mail,
  ShieldCheck,
  Loader2,
  LockKeyhole,
  Eye,
  EyeOff,
  Pencil,
  Save,
  X,
  KeyRound,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

function FieldLabel({ icon: Icon, label }) {
  return (
    <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
      <Icon className="h-4 w-4 text-red-700" />
      {label}
    </label>
  );
}

function DisplayValue({ value }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
      {value || "Not provided"}
    </div>
  );
}

function InputField({
  icon: Icon,
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}) {
  return (
    <div>
      <FieldLabel icon={Icon} label={label} />
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100"
      />
    </div>
  );
}

export default function CoordinatorProfilePage() {
  const { data: session, isPending } = authClient.useSession();

  const user = session?.user;

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
    }
  }, [user]);

  const handleCancelEdit = () => {
    setName(user?.name || "");
    setIsEditing(false);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      return toast.error("Name is required.");
    }

    try {
      setSaving(true);

      const { error } = await authClient.updateUser({
        name: name.trim(),
      });

      if (error) {
        throw new Error(error.message || "Failed to update profile.");
      }

      toast.success("Profile updated successfully.");
      setIsEditing(false);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      return toast.error("Please fill in all password fields.");
    }

    if (newPassword.length < 8) {
      return toast.error("New password must be at least 8 characters.");
    }

    if (newPassword !== confirmPassword) {
      return toast.error("New passwords do not match.");
    }

    try {
      setChangingPassword(true);

      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
      });

      if (error) {
        throw new Error(error.message || "Failed to change password.");
      }

      toast.success("Password changed successfully.");

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      toast.error(error.message);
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
      <div className="rounded-xl border border-red-100 bg-white p-8 text-center">
        <p className="font-medium text-gray-700">
          Unable to load profile information.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          My Profile
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Manage your account information and security settings.
        </p>
      </div>

      {/* Profile Card */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-red-900 to-red-700 px-6 py-8 sm:px-8">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/30 bg-white text-3xl font-bold text-red-800">
              {user.name?.charAt(0)?.toUpperCase() || "C"}
            </div>

            <div className="text-center text-white sm:text-left">
              <h2 className="text-2xl font-bold">
                {user.name || "Activity Coordinator"}
              </h2>
              <p className="mt-1 text-sm text-red-100">
                Activity Coordinator
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                Personal Information
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Your account details.
              </p>
            </div>

            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800"
              >
                <Pencil size={16} />
                Edit Profile
              </button>
            )}
          </div>

          {isEditing ? (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <InputField
                icon={User}
                label="Full Name"
                value={name}
                onChange={setName}
                placeholder="Enter your name"
              />

              <div>
                <FieldLabel icon={Mail} label="Email Address" />
                <DisplayValue value={user.email} />
                <p className="mt-1 text-xs text-gray-400">
                  Email address cannot be changed here.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                  Save Changes
                </button>

                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  <X size={16} />
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <FieldLabel icon={User} label="Full Name" />
                <DisplayValue value={user.name} />
              </div>

              <div>
                <FieldLabel icon={Mail} label="Email Address" />
                <DisplayValue value={user.email} />
              </div>

              <div>
                <FieldLabel icon={ShieldCheck} label="Account Role" />
                <DisplayValue value="Activity Coordinator" />
              </div>

              <div>
                <FieldLabel icon={KeyRound} label="Account Status" />
                <DisplayValue value="Authenticated Account" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Change Password */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <h3 className="text-lg font-bold text-gray-900">
            Change Password
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Keep your account secure with a strong password.
          </p>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-5">
          <div>
            <FieldLabel
              icon={LockKeyhole}
              label="Current Password"
            />
            <div className="relative">
              <input
                type={showPasswords ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 pr-12 text-sm outline-none transition focus:border-red-700 focus:ring-2 focus:ring-red-100"
              />
              <button
                type="button"
                onClick={() => setShowPasswords(!showPasswords)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              >
                {showPasswords ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <InputField
              icon={LockKeyhole}
              label="New Password"
              type={showPasswords ? "text" : "password"}
              value={newPassword}
              onChange={setNewPassword}
              placeholder="Enter new password"
            />

            <InputField
              icon={LockKeyhole}
              label="Confirm New Password"
              type={showPasswords ? "text" : "password"}
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Confirm new password"
            />
          </div>

          <button
            type="submit"
            disabled={changingPassword}
            className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:opacity-60"
          >
            {changingPassword ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ShieldCheck size={16} />
            )}
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
