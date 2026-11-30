import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import { BLOOD_GROUPS, TBloodGroup } from "../../utils/constant";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { RequestUrgency } from "../bloodRequest/bloodRequest.interface";
import { Role } from "../user/user.interface";
import { aiLogSearchableFields } from "./ai.constant";
import { IAiParseLog, IParsedBloodRequestData } from "./ai.interface";
import { AiParseLog } from "./ai.model";

/**
 * Deterministic fallback parser so AI-assisted request extraction works reliably
 * even when GEMINI_API_KEY is unset or offline during local demos.
 */
export const fallbackParseBloodRequest = (
  rawText: string
): IParsedBloodRequestData => {
  const normalized = rawText.trim();

  const bloodMatch = normalized.match(/\b(AB|A|B|O)\s*([+-]|ve\+|positive|negative)/i);
  let bloodGroup: TBloodGroup | null = null;
  if (bloodMatch) {
    const group = bloodMatch[1].toUpperCase();
    const signRaw = bloodMatch[2].toLowerCase();
    const sign = signRaw.includes("-") || signRaw.includes("neg") ? "-" : "+";
    const candidate = `${group}${sign}` as TBloodGroup;
    if (BLOOD_GROUPS.includes(candidate)) {
      bloodGroup = candidate;
    }
  }

  const bagsMatch = normalized.match(/(\d+)\s*(bag|bags|unit|units)/i);
  const bagsNeeded = bagsMatch ? Math.min(10, Math.max(1, Number(bagsMatch[1]))) : 1;

  const phoneMatch = normalized.match(/(?:\+?88)?(01[3-9]\d{2}-?\d{6})/);
  const contactPhone = phoneMatch ? phoneMatch[1].replace("-", "") : null;

  let urgency = RequestUrgency.URGENT;
  if (/critical|immediate|asap|icu|emergency|within\s*hours/i.test(normalized)) {
    urgency = RequestUrgency.CRITICAL;
  } else if (/planned|surgery|next week|scheduled/i.test(normalized)) {
    urgency = RequestUrgency.NORMAL;
  }

  const hospitalMatch = normalized.match(
    /(?:at|in|hospital[:\s]+)\s*([A-Za-z0-9\s]+?Hospital|[A-Za-z0-9\s]+?Medical(?:\s+College)?|[A-Za-z0-9\s]+?Clinic)/i
  );
  const hospitalName = hospitalMatch ? hospitalMatch[1].trim() : null;

  const knownAreas = [
    "Dhanmondi",
    "Panthapath",
    "Mirpur",
    "Uttara",
    "Gulshan",
    "Banani",
    "Mohammadpur",
    "Shahbagh",
    "Motijheel",
    "Bashundhara",
    "Badda",
  ];
  const areaName =
    knownAreas.find((area) => new RegExp(`\\b${area}\\b`, "i").test(normalized)) ||
    (hospitalName?.toLowerCase().includes("square") ? "Panthapath, Dhaka" : "Dhaka");

  const cleanedNote = normalized
    .replace(
      /(?:[.,]?\s*(?:contact|phone|call|mobile)\s*:?\s*)?(?:\+?88)?01[3-9]\d{2}-?\d{6}/gi,
      ""
    )
    .trim();

  return {
    bloodGroup,
    bagsNeeded,
    urgency,
    hospitalName,
    areaName,
    contactPhone,
    note: cleanedNote || normalized,
  };
};

const callGeminiExtractor = async (
  rawText: string
): Promise<{ parsed: IParsedBloodRequestData; modelName: string }> => {
  if (!envVars.GEMINI.API_KEY || envVars.NODE_ENV === "test") {
    return {
      parsed: fallbackParseBloodRequest(rawText),
      modelName: "deterministic-fallback",
    };
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${envVars.GEMINI.MODEL}:generateContent`;
    const prompt = `Extract structured emergency blood request fields from this message (English or Bangla).
Return ONLY valid JSON with these exact keys:
{
  "bloodGroup": "A+" | "A-" | "B+" | "B-" | "O+" | "O-" | "AB+" | "AB-" | null,
  "bagsNeeded": number (1-10),
  "urgency": "CRITICAL" | "URGENT" | "NORMAL",
  "hospitalName": string | null,
  "areaName": string | null,
  "contactPhone": string | null,
  "note": string
}
Message: """${rawText}"""`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": envVars.GEMINI.API_KEY,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini HTTP ${response.status}`);
    }

    const data: any = await response.json();
    const rawJsonText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJsonText) {
      throw new Error("Empty Gemini response");
    }

    const parsedJson = JSON.parse(rawJsonText);
    const fallback = fallbackParseBloodRequest(rawText);

    return {
      modelName: envVars.GEMINI.MODEL,
      parsed: {
        bloodGroup: BLOOD_GROUPS.includes(parsedJson.bloodGroup)
          ? parsedJson.bloodGroup
          : fallback.bloodGroup,
        bagsNeeded: Number(parsedJson.bagsNeeded) || fallback.bagsNeeded,
        urgency: Object.values(RequestUrgency).includes(parsedJson.urgency)
          ? parsedJson.urgency
          : fallback.urgency,
        hospitalName: parsedJson.hospitalName || fallback.hospitalName,
        areaName: parsedJson.areaName || fallback.areaName,
        contactPhone: parsedJson.contactPhone || fallback.contactPhone,
        note: parsedJson.note || rawText,
      },
    };
  } catch (err: any) {
    console.warn("Gemini extraction fallback activated:", err?.message);
    return {
      parsed: fallbackParseBloodRequest(rawText),
      modelName: "deterministic-fallback",
    };
  }
};

const parseBloodRequestText = async (userId: string, rawText: string) => {
  const { parsed, modelName } = await callGeminiExtractor(rawText);

  const log = await AiParseLog.create({
    userId: new Types.ObjectId(userId),
    rawText,
    extractedJson: parsed,
    modelName,
    confirmedByUser: false,
  });

  return {
    logId: log._id,
    modelName,
    extracted: parsed,
  };
};

const getAllLogs = async (
  query: Record<string, any>,
  caller: { userId: Types.ObjectId | string; role: string }
) => {
  const isAdmin =
    caller.role === Role.ADMIN || caller.role === Role.SUPER_ADMIN;
  const filter = isAdmin
    ? {}
    : { userId: new Types.ObjectId(String(caller.userId)) };

  const queryBuilder = new QueryBuilder<IAiParseLog>(
    AiParseLog.find(filter),
    query
  )
    .filter()
    .search(aiLogSearchableFields)
    .sort()
    .paginate();

  const data = await queryBuilder.build();
  const meta = await queryBuilder.getMeta();
  return { data, meta };
};

const getSingleLog = async (
  id: string,
  caller: { userId: Types.ObjectId | string; role: string }
) => {
  const log = await AiParseLog.findById(id).lean();
  if (!log) throw new AppError(httpStatus.NOT_FOUND, "AI parse log not found");

  const isAdmin =
    caller.role === Role.ADMIN || caller.role === Role.SUPER_ADMIN;
  if (!isAdmin && String(log.userId) !== String(caller.userId)) {
    throw new AppError(httpStatus.FORBIDDEN, "Access denied");
  }
  return log;
};

const updateLog = async (
  id: string,
  caller: { userId: Types.ObjectId | string; role: string },
  confirmedByUser: boolean
) => {
  const existing = await AiParseLog.findById(id);
  if (!existing) throw new AppError(httpStatus.NOT_FOUND, "AI parse log not found");

  const isAdmin =
    caller.role === Role.ADMIN || caller.role === Role.SUPER_ADMIN;
  if (!isAdmin && String(existing.userId) !== String(caller.userId)) {
    throw new AppError(httpStatus.FORBIDDEN, "Access denied");
  }

  existing.confirmedByUser = confirmedByUser;
  await existing.save();
  return existing;
};

const deleteLog = async (
  id: string,
  caller: { userId: Types.ObjectId | string; role: string }
) => {
  const existing = await AiParseLog.findById(id);
  if (!existing) throw new AppError(httpStatus.NOT_FOUND, "AI parse log not found");

  const isAdmin =
    caller.role === Role.ADMIN || caller.role === Role.SUPER_ADMIN;
  if (!isAdmin && String(existing.userId) !== String(caller.userId)) {
    throw new AppError(httpStatus.FORBIDDEN, "Access denied");
  }

  await AiParseLog.findByIdAndDelete(id);
  return existing;
};

export const AiServices = {
  parseBloodRequestText,
  getAllLogs,
  getSingleLog,
  updateLog,
  deleteLog,
};
