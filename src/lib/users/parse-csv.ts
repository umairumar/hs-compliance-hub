import type { UserRole } from "@/lib/database.types";

export type UserCsvRow = {
  email: string;
  full_name: string;
  password: string;
  role: UserRole;
  region_code: string | null;
  centre_code: string | null;
};

export type ParseUsersCsvResult = {
  rows: UserCsvRow[];
  errors: string[];
};

const REQUIRED_HEADERS = ["email", "full_name", "password"] as const;
const VALID_ROLES: UserRole[] = [
  "site_manager",
  "region_manager",
  "uk_admin",
  "trustee",
];

function parseLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

export function parseUsersCsv(text: string): ParseUsersCsvResult {
  const errors: string[] = [];
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { rows: [], errors: ["CSV must include a header row and at least one data row."] };
  }

  const headers = parseLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  const missing = REQUIRED_HEADERS.filter((h) => !headers.includes(h));
  if (missing.length) {
    return {
      rows: [],
      errors: [
        `Missing required columns: ${missing.join(", ")}. Expected: email, full_name, password, role, region_code, centre_code`,
      ],
    };
  }

  const idx = (name: string) => headers.indexOf(name);
  const rows: UserCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseLine(lines[i]);
    const get = (col: string) => {
      const v = values[idx(col)];
      return v === undefined || v === "" ? null : v;
    };

    const email = get("email")?.toLowerCase() ?? "";
    const full_name = get("full_name") ?? "";
    const password = get("password") ?? "";
    const roleRaw = (get("role") ?? "site_manager").toLowerCase().replace(/\s+/g, "_");
    const region_code = get("region_code")?.toUpperCase() ?? null;
    const centre_code = get("centre_code")?.toUpperCase() ?? null;

    if (!email || !full_name || !password) {
      errors.push(`Row ${i + 1}: email, full_name, and password are required.`);
      continue;
    }
    if (password.length < 8) {
      errors.push(`Row ${i + 1}: password must be at least 8 characters.`);
      continue;
    }
    if (!VALID_ROLES.includes(roleRaw as UserRole)) {
      errors.push(`Row ${i + 1}: invalid role "${roleRaw}".`);
      continue;
    }
    const role = roleRaw as UserRole;

    if (role === "site_manager" && !centre_code) {
      errors.push(`Row ${i + 1}: site_manager requires centre_code.`);
      continue;
    }
    if (role === "region_manager" && !region_code) {
      errors.push(`Row ${i + 1}: region_manager requires region_code.`);
      continue;
    }
    if ((role === "uk_admin" || role === "trustee") && (region_code || centre_code)) {
      errors.push(`Row ${i + 1}: ${role} must not have region_code or centre_code.`);
      continue;
    }

    rows.push({
      email,
      full_name,
      password,
      role,
      region_code,
      centre_code,
    });
  }

  return { rows, errors };
}
