const API_URL =
  typeof window === "undefined" ? process.env.NEXT_PUBLIC_API_URL : "";

const NORMALIZED_HTTP_URL = /^https?:\/\//i;
const PROTOCOL_LESS_URL = /^\/\/[^/]/;
const DOMAIN_LIKE_URL = /^[\w.-]+\.[a-z]{2,}(?:\/|$)/i;

// Normalize the image values stored by the API into a usable browser URL.
// Uploaded profile photos are usually absolute ImgBB URLs, but older or
// manually-entered records may contain relative paths or protocol-less URLs.
export const resolveProfileImage = (value) => {
  if (typeof value !== "string") return "";

  const raw = value.trim();

  if (!raw) return "";

  if (
    raw.startsWith("data:") ||
    raw.startsWith("blob:") ||
    NORMALIZED_HTTP_URL.test(raw)
  ) {
    return raw;
  }

  if (PROTOCOL_LESS_URL.test(raw)) {
    return `https:${raw}`;
  }

  if (DOMAIN_LIKE_URL.test(raw)) {
    return `https://${raw}`;
  }

  const apiBase = String(process.env.NEXT_PUBLIC_API_URL || "").replace(
    /\/+$/,
    ""
  );

  if (raw.startsWith("/")) {
    return apiBase ? `${apiBase}${raw}` : raw;
  }

  return apiBase ? `${apiBase}/${raw}` : raw;
};

const normalizeEmail = (email = "") =>
  String(email || "").trim().toLowerCase();

const normalizeName = (name = "") =>
  String(name || "").trim().replace(/\s+/g, " ").toLowerCase();

const normalizeRole = (role = "") =>
  String(role || "").trim().toUpperCase();

export const buildAdminUserImageLookup = (users = []) => {
  const lookup = {
    byEmail: {},
    byName: {},
    byRoleName: {},
  };

  users.forEach((user) => {
    const image = resolveProfileImage(user?.image);

    if (!image) return;

    const email = normalizeEmail(user?.email);
    const name = normalizeName(user?.name);
    const role = normalizeRole(user?.userRole || user?.role);

    if (email) lookup.byEmail[email] = image;

    if (name) {
      if (!lookup.byName[name]) lookup.byName[name] = image;
      if (role) lookup.byRoleName[`${role}:${name}`] = image;
    }
  });

  return lookup;
};

export const findAdminUserImage = (
  lookup,
  { email, name, roles = [] } = {}
) => {
  if (!lookup) return "";

  const normalizedEmail = normalizeEmail(email);

  if (normalizedEmail && lookup.byEmail?.[normalizedEmail]) {
    return lookup.byEmail[normalizedEmail];
  }

  const normalizedName = normalizeName(name);

  if (!normalizedName) return "";

  for (const role of roles) {
    const key = `${normalizeRole(role)}:${normalizedName}`;

    if (lookup.byRoleName?.[key]) {
      return lookup.byRoleName[key];
    }
  }

  return lookup.byName?.[normalizedName] || "";
};

// Admin profile images uploaded from the Student/Teacher/Parent profile pages
// are stored on the Better Auth user record, while the role list/details APIs
// only return their own collection's `image` field. As an admin, read the
// existing Better Auth admin user list (read-only) so those profile images can
// be used as a fallback without changing any backend API. Any failure is
// ignored so the existing pages keep working.
export const fetchAdminUserImageLookup = async () => {
  try {
    const limit = 200;
    const users = [];
    let offset = 0;
    let total = Infinity;

    for (let page = 0; page < 10 && offset < total; page += 1) {
      const response = await fetch(
        `${API_URL}/api/auth/admin/list-users?limit=${limit}&offset=${offset}`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      if (!response.ok) break;

      const result = await response.json().catch(() => ({}));
      const batch = Array.isArray(result?.users)
        ? result.users
        : Array.isArray(result?.data?.users)
          ? result.data.users
          : [];

      if (batch.length === 0) break;

      users.push(...batch);

      const resultTotal = Number(result?.total ?? result?.data?.total);

      total = Number.isFinite(resultTotal)
        ? resultTotal
        : offset + batch.length;

      offset += batch.length;
    }

    return buildAdminUserImageLookup(users);
  } catch {
    return buildAdminUserImageLookup([]);
  }
};
