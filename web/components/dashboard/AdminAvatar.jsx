"use client";

import { useState } from "react";
import { User } from "lucide-react";
import { resolveProfileImage } from "./admin-user-images";

const sizeClasses = {
  xs: "h-9 w-9 text-xs",
  sm: "h-10 w-10 text-sm",
  md: "h-11 w-11 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-24 w-24 text-2xl",
};

const toneClasses = {
  indigo: "bg-indigo-100 text-[#3730A3]",
  indigoSolid: "bg-[#3730A3] text-white",
  amber: "bg-amber-100 text-amber-700",
  white: "bg-white text-[#3730A3]",
};

export const getInitials = (name = "") =>
  String(name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "";

export function AdminAvatar({
  src,
  name = "",
  alt,
  size = "sm",
  tone = "indigo",
  className = "",
}) {
  const normalizedSrc = resolveProfileImage(src);
  const [failedSrc, setFailedSrc] = useState("");
  const hasImage = Boolean(normalizedSrc) && failedSrc !== normalizedSrc;
  const initials = getInitials(name);
  const label = alt || name || "Profile";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${
        sizeClasses[size] || sizeClasses.sm
      } ${toneClasses[tone] || toneClasses.indigo} ${className}`}
    >
      {hasImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={normalizedSrc}
          alt={label}
          className="aspect-square h-full w-full rounded-full object-cover"
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(normalizedSrc)}
        />
      ) : initials ? (
        <span aria-hidden="true" className="font-bold leading-none">
          {initials}
        </span>
      ) : (
        <User aria-hidden="true" className="h-1/2 w-1/2" />
      )}
    </span>
  );
}

export default AdminAvatar;
