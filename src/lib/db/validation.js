// Plain input validation for the Phase 2 forms and API routes (zod arrives in Phase 3).
// Each validator returns { value, errors } where errors maps field name -> message.

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PHONE_RE = /^[0-9+()\-\s.]{5,40}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const SEX_MAP = { f: "F", female: "F", m: "M", male: "M", other: "Other" };

const text = (v) => (typeof v === "string" ? v.trim() : "");

function optionalText(input, key, max, label, errors, out) {
  if (!(key in input)) return;
  const v = text(input[key]);
  if (v.length > max) errors[key] = `${label} must be ${max} characters or fewer.`;
  else out[key] = v || null;
}

function isRealDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

/** "Penicillin, Sulfa" (or an array) -> ["Penicillin", "Sulfa"]. */
export function parseList(input, { max = 20, maxLen = 80 } = {}) {
  const items = Array.isArray(input) ? input : String(input ?? "").split(/[,\n;]/);
  const seen = new Set();
  const out = [];
  for (const raw of items) {
    const item = String(raw).trim();
    if (!item || seen.has(item.toLowerCase())) continue;
    seen.add(item.toLowerCase());
    out.push(item);
  }
  return {
    items: out.slice(0, max),
    tooMany: out.length > max,
    tooLong: out.some((i) => i.length > maxLen),
  };
}

/**
 * Patient create/update. For updates pass { partial: true }: only keys present
 * in `input` are validated and returned.
 * Returns value keys in database column names (plus allergies/medications/notes
 * which only apply on create).
 */
export function validatePatientInput(input, { partial = false } = {}) {
  const errors = {};
  const value = {};
  const has = (key) => !partial || key in input;

  if (has("full_name")) {
    const name = text(input.full_name);
    if (name.length < 2) errors.full_name = "Enter the patient's full name (at least 2 characters).";
    else if (name.length > 120) errors.full_name = "Name must be 120 characters or fewer.";
    else value.full_name = name;
  }

  if ("dob" in input) {
    const dob = text(input.dob);
    if (!dob) value.dob = null;
    else if (!isRealDate(dob)) errors.dob = "Enter a valid date of birth.";
    else if (dob > new Date().toISOString().slice(0, 10)) errors.dob = "Date of birth cannot be in the future.";
    else if (dob < "1900-01-01") errors.dob = "Enter a valid date of birth.";
    else value.dob = dob;
  }

  if ("sex" in input) {
    const raw = text(input.sex).toLowerCase();
    if (!raw) value.sex = null;
    else if (SEX_MAP[raw]) value.sex = SEX_MAP[raw];
    else errors.sex = "Choose Female, Male or Other.";
  }

  if ("phone" in input) {
    const phone = text(input.phone);
    if (!phone) value.phone = null;
    else if (!PHONE_RE.test(phone)) errors.phone = "Enter a valid phone number.";
    else value.phone = phone;
  }

  if ("email" in input) {
    const email = text(input.email);
    if (!email) value.email = null;
    else if (!EMAIL_RE.test(email) || email.length > 160) errors.email = "Enter a valid email address.";
    else value.email = email;
  }

  optionalText(input, "address", 240, "Address", errors, value);
  optionalText(input, "emergency_contact_name", 120, "Contact name", errors, value);
  optionalText(input, "emergency_contact_relation", 60, "Relation", errors, value);

  if ("emergency_contact_phone" in input) {
    const phone = text(input.emergency_contact_phone);
    if (!phone) value.emergency_contact_phone = null;
    else if (!PHONE_RE.test(phone)) errors.emergency_contact_phone = "Enter a valid phone number.";
    else value.emergency_contact_phone = phone;
  }

  if ("primary_doctor_id" in input) {
    const id = text(input.primary_doctor_id);
    if (!id) value.primary_doctor_id = null;
    else if (!UUID_RE.test(id)) errors.primary_doctor_id = "Choose a valid staff member.";
    else value.primary_doctor_id = id;
  }

  if (!partial) {
    const allergies = parseList(input.allergies);
    if (allergies.tooMany || allergies.tooLong) errors.allergies = "Use up to 20 allergies of 80 characters each.";
    else value.allergies = allergies.items;

    const medications = parseList(input.medications);
    if (medications.tooMany || medications.tooLong) {
      errors.medications = "Use up to 20 medications of 80 characters each.";
    } else value.medications = medications.items;

    const notes = text(input.notes);
    if (notes.length > 2000) errors.notes = "Notes must be 2000 characters or fewer.";
    else value.notes = notes || null;
  }

  return { value, errors };
}

/**
 * Parses the single "Emergency contact" text used on the edit form:
 *   "Tariq Rahman (Spouse) · +880 1711-004599"  ->  name, relation, phone
 * Anything that does not match is kept whole as the contact name.
 */
export function parseEmergencyContact(raw) {
  const textValue = text(raw);
  if (!textValue) return { name: null, relation: null, phone: null };

  const match = textValue.match(/^(.*?)\s*\(([^)]*)\)\s*(?:[·•|\-–—]\s*(.*))?$/);
  if (match) {
    return {
      name: match[1].trim() || null,
      relation: match[2].trim() || null,
      phone: match[3]?.trim() || null,
    };
  }
  const split = textValue.split(/\s*[·•|]\s*/);
  if (split.length === 2 && PHONE_RE.test(split[1])) return { name: split[0] || null, relation: null, phone: split[1] };
  return { name: textValue, relation: null, phone: null };
}

export function validateProfileInput(input) {
  const errors = {};
  const value = {};

  if ("full_name" in input) {
    const name = text(input.full_name);
    if (name.length < 2 || name.length > 120) errors.full_name = "Name must be 2–120 characters.";
    else value.full_name = name;
  }
  optionalText(input, "title", 120, "Specialty / department", errors, value);

  if ("phone" in input) {
    const phone = text(input.phone);
    if (!phone) value.phone = null;
    else if (!PHONE_RE.test(phone)) errors.phone = "Enter a valid phone number.";
    else value.phone = phone;
  }

  if ("preferences" in input) {
    const prefs = input.preferences && typeof input.preferences === "object" ? input.preferences : {};
    const landing = ["/dashboard", "/patients", "/follow-ups"];
    const out = {};
    if ("landing_page" in prefs) {
      if (landing.includes(prefs.landing_page)) out.landing_page = prefs.landing_page;
      else errors.preferences = "Choose a valid landing page.";
    }
    for (const key of ["notify_review", "notify_follow_ups", "notify_conflicts"]) {
      if (key in prefs) out[key] = prefs[key] === true;
    }
    value.preferences = out;
  }

  return { value, errors };
}

export const TIMEZONES = ["Asia/Dhaka", "UTC", "America/New_York"];

export function validateClinicInput(input) {
  const errors = {};
  const value = {};

  if ("name" in input) {
    const name = text(input.name);
    if (name.length < 2 || name.length > 120) errors.name = "Clinic name must be 2–120 characters.";
    else value.name = name;
  }

  if ("timezone" in input) {
    const tz = text(input.timezone);
    let valid = TIMEZONES.includes(tz);
    if (!valid && tz) {
      try {
        new Intl.DateTimeFormat("en-US", { timeZone: tz });
        valid = true;
      } catch {
        valid = false;
      }
    }
    if (valid) value.timezone = tz;
    else errors.timezone = "Choose a valid time zone.";
  }

  optionalText(input, "address", 240, "Address", errors, value);
  optionalText(input, "phone", 40, "Phone", errors, value);
  optionalText(input, "email", 160, "Email", errors, value);

  if ("settings" in input) {
    const s = input.settings && typeof input.settings === "object" ? input.settings : {};
    const out = {};
    for (const key of ["require_review", "auto_flag_conflicts", "show_allergy_banner"]) {
      if (key in s) out[key] = s[key] === true;
    }
    value.settings = out;
  }

  return { value, errors };
}

export const MEMORY_CATEGORIES = ["allergy", "medication", "decision", "reason", "follow_up", "context", "owner", "preference", "other"];

/** Memory item add/edit input. Edits (`partial`) require a reason. */
export function validateMemoryInput(input, { partial = false } = {}) {
  const errors = {};
  const value = {};
  const has = (key) => !partial || key in input;
  if (has("fact_text")) {
    const fact = text(input.fact_text);
    if (fact.length < 2 || fact.length > 300) errors.fact_text = "The fact must be 2–300 characters.";
    else value.fact_text = fact;
  }
  if (has("title")) {
    const title = text(input.title);
    if (title.length > 120) errors.title = "Title must be 120 characters or fewer.";
    else value.title = title;
  }
  if (has("category")) {
    const category = text(input.category);
    if (MEMORY_CATEGORIES.includes(category)) value.category = category;
    else errors.category = "Choose a valid category.";
  }
  const reason = text(input.reason);
  if (partial && reason.length < 3) errors.reason = "Give a short reason for the change (at least 3 characters).";
  else if (reason.length > 300) errors.reason = "Reason must be 300 characters or fewer.";
  else value.reason = reason;
  return { value, errors };
}

/** Required reason (forget). */
export function validateReason(input, { required = true } = {}) {
  const reason = text(input?.reason);
  if (required && reason.length < 3) return { errors: { reason: "A reason is required (at least 3 characters)." } };
  if (reason.length > 300) return { errors: { reason: "Reason must be 300 characters or fewer." } };
  return { value: reason, errors: {} };
}

export const FOLLOW_UP_PRIORITIES = ["low", "normal", "high"];

/** Follow-up create / edit input ({ description, due_date, priority, owner_id, reason? }). */
export function validateFollowUpInput(input, { partial = false } = {}) {
  const errors = {};
  const value = {};
  const has = (key) => !partial || key in input;
  if (has("description")) {
    const description = text(input.description);
    if (description.length < 3 || description.length > 300) errors.description = "Describe the follow-up (3–300 characters).";
    else value.description = description;
  }
  if ("due_date" in input) {
    const due = text(input.due_date);
    if (!due) value.due_date = null;
    else if (!isRealDate(due)) errors.due_date = "Enter a valid due date.";
    else value.due_date = due;
  }
  if ("priority" in input) {
    const priority = text(input.priority).toLowerCase() || "normal";
    if (FOLLOW_UP_PRIORITIES.includes(priority)) value.priority = priority;
    else errors.priority = "Choose low, normal or high.";
  }
  if ("owner_id" in input) {
    const owner = text(input.owner_id);
    if (!owner) value.owner_id = null;
    else if (!UUID_RE.test(owner)) errors.owner_id = "Choose a staff member.";
    else value.owner_id = owner;
  }
  const reason = text(input.reason);
  if (reason.length > 300) errors.reason = "Reason must be 300 characters or fewer.";
  else value.reason = reason;
  return { value, errors };
}

export const NOTE_TYPES = ["consultation", "follow_up", "handoff", "phone", "other"];
export const NOTE_TEXT_MAX = 20000;
const LOCAL_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

/**
 * Visit note input. `visit_at` may be a datetime-local value (clinic time zone,
 * converted by the caller) or a full ISO timestamp.
 */
export function validateNoteInput(input, { partial = false } = {}) {
  const errors = {};
  const value = {};
  const has = (key) => !partial || key in input;

  if (has("title")) {
    const title = text(input.title);
    if (title.length > 200) errors.title = "Title must be 200 characters or fewer.";
    else value.title = title || null;
  }
  if (has("note_type")) {
    const type = text(input.note_type) || "consultation";
    if (NOTE_TYPES.includes(type)) value.note_type = type;
    else errors.note_type = "Choose a valid note type.";
  }
  if (has("visit_at")) {
    const raw = text(input.visit_at);
    if (!raw) {
      if (!partial) value.visit_at = null;
      else errors.visit_at = "Enter the visit date and time.";
    } else if (LOCAL_DATETIME_RE.test(raw)) value.visit_local = raw;
    else if (!Number.isNaN(Date.parse(raw))) value.visit_at = new Date(raw).toISOString();
    else errors.visit_at = "Enter a valid visit date and time.";
  }
  if (has("raw_text")) {
    const body = typeof input.raw_text === "string" ? input.raw_text.trim() : "";
    if (body.length < 10) errors.raw_text = "Write the visit note (at least 10 characters).";
    else if (body.length > NOTE_TEXT_MAX) errors.raw_text = `Notes are limited to ${NOTE_TEXT_MAX.toLocaleString("en-US")} characters.`;
    else value.raw_text = body;
  }
  return { value, errors };
}
