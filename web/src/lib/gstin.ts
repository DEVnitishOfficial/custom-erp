/**
 * GSTIN checks in the browser, for instant feedback while typing.
 *
 * The rules are copied from India Compliance (v16.12.0), so the browser and
 * the server agree:
 *   - check digit:  india_compliance/gst_india/utils/__init__.py, validate_gstin_check_digit
 *   - formats:      india_compliance/gst_india/constants/__init__.py (NORMAL, GOVT_DEPTID, ...)
 *   - category:     utils/__init__.py, guess_gst_category
 *   - state codes:  constants/__init__.py, STATE_NUMBERS
 * The server still validates on save; this only saves a round trip.
 */

const CODE_POINT_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const FORMATS = {
  normal: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}[Z1-9ABD-J]{1}[0-9A-Z]{1}$/,
  govtDept: /^[0-9]{2}[A-Z]{4}[0-9]{5}[A-Z]{1}[0-9]{1}[Z]{1}[0-9]{1}$/,
  nri: /^[0-9]{4}[A-Z]{3}[0-9]{5}[N][R][0-9A-Z]{1}$/,
  oidar: /^[9][9][0-9]{2}[A-Z]{3}[0-9]{5}[O][S][0-9A-Z]{1}$/,
  uin: /^[0-9]{4}[A-Z]{3}[0-9]{5}[UO]{1}[N][A-Z0-9]{1}$/,
  tds: /^[0-9]{2}[A-Z]{4}[A-Z0-9]{1}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}[D][0-9A-Z]$/,
  tcs: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}[C]{1}[0-9A-Z]{1}$/,
} as const;

/** GST state code → state name (India Compliance STATE_NUMBERS). */
export const GST_STATES: Record<string, string> = {
  "01": "Jammu and Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra and Nagar Haveli and Daman and Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep Islands",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman and Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
  "96": "Other Countries",
  "97": "Other Territory",
};

export type GstCategory =
  | "Registered Regular"
  | "UIN Holders"
  | "Overseas"
  | "Tax Deductor"
  | "Tax Collector";

export type GstinCheck =
  | {
      valid: true;
      gstin: string;
      category: GstCategory;
      stateCode: string;
      /** Undefined for Overseas and UIN GSTINs, which don't start with a state code. */
      stateName?: string;
      /** Only for normal GSTINs, where characters 3–12 are the PAN. */
      pan?: string;
    }
  | { valid: false; gstin: string; reason: string };

/** True if the last character matches the GSTN check-digit algorithm. */
export function hasValidCheckDigit(gstin: string): boolean {
  const mod = CODE_POINT_CHARS.length;
  let factor = 1;
  let total = 0;
  for (const char of gstin.slice(0, -1)) {
    const product = factor * CODE_POINT_CHARS.indexOf(char);
    total += Math.floor(product / mod) + (product % mod);
    factor = factor === 1 ? 2 : 1;
  }
  return gstin.at(-1) === CODE_POINT_CHARS[(mod - (total % mod)) % mod];
}

function guessCategory(gstin: string): GstCategory | null {
  if (FORMATS.tds.test(gstin)) return "Tax Deductor";
  if (FORMATS.tcs.test(gstin)) return "Tax Collector";
  if (FORMATS.normal.test(gstin) || FORMATS.govtDept.test(gstin)) return "Registered Regular";
  if (FORMATS.uin.test(gstin)) return "UIN Holders";
  if (FORMATS.oidar.test(gstin) || FORMATS.nri.test(gstin)) return "Overseas";
  return null;
}

/**
 * Checks a GSTIN. Returns null for an empty value (a GSTIN is optional for
 * unregistered parties), otherwise the result with a reason if invalid.
 */
export function checkGstin(raw: string | null | undefined): GstinCheck | null {
  const gstin = (raw ?? "").toUpperCase().trim();
  if (!gstin) return null;

  if (gstin.length !== 15) {
    return { valid: false, gstin, reason: `GSTIN must have 15 characters (now ${gstin.length}).` };
  }
  if (!/^[0-9A-Z]+$/.test(gstin)) {
    return { valid: false, gstin, reason: "GSTIN can only contain letters and digits." };
  }
  if (!hasValidCheckDigit(gstin)) {
    return { valid: false, gstin, reason: "The check digit (last character) doesn't match. Check for a typing mistake." };
  }
  const category = guessCategory(gstin);
  if (!category) {
    return { valid: false, gstin, reason: "This doesn't match any GSTIN format." };
  }

  const stateCode = gstin.slice(0, 2);
  const hasState = category !== "Overseas" && category !== "UIN Holders";
  if (hasState && !GST_STATES[stateCode]) {
    return { valid: false, gstin, reason: `${stateCode} is not a GST state code.` };
  }

  return {
    valid: true,
    gstin,
    category,
    stateCode,
    stateName: hasState ? GST_STATES[stateCode] : undefined,
    pan: FORMATS.normal.test(gstin) ? gstin.slice(2, 12) : undefined,
  };
}
