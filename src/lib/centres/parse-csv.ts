export type CentreCsvRow = {
  region_code: string;
  name: string;
  code: string;
  city: string | null;
  postcode: string | null;
};

export type ParseCsvResult = {
  rows: CentreCsvRow[];
  errors: string[];
};

const REQUIRED_HEADERS = ["region_code", "name", "code"] as const;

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

export function parseCentresCsv(text: string): ParseCsvResult {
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
      errors: [`Missing required columns: ${missing.join(", ")}. Expected: region_code, name, code, city, postcode`],
    };
  }

  const idx = (name: string) => headers.indexOf(name);
  const rows: CentreCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseLine(lines[i]);
    const get = (col: string) => {
      const v = values[idx(col)];
      return v === undefined || v === "" ? null : v;
    };

    const region_code = get("region_code");
    const name = get("name");
    const code = get("code");

    if (!region_code || !name || !code) {
      errors.push(`Row ${i + 1}: region_code, name, and code are required.`);
      continue;
    }

    rows.push({
      region_code: region_code.toUpperCase(),
      name,
      code: code.toUpperCase(),
      city: get("city"),
      postcode: get("postcode"),
    });
  }

  return { rows, errors };
}
