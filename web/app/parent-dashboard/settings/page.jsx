"use client";

import ParentAccountSettings from "@/components/parent-dashboard/ParentAccountSettings";

const ParentSettingsPage = () => {
  return (
    <ParentAccountSettings
      title="Settings"
      subtitle="Manage your profile photo, personal information, account details, and password."
      showPasswordChange
    />
  );
};

export default ParentSettingsPage;
