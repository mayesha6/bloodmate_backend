import { fallbackParseBloodRequest } from "../src/app/modules/ai/ai.services";
import { RequestUrgency } from "../src/app/modules/bloodRequest/bloodRequest.interface";
import {
  applyLocationPrivacy,
  calculateDistanceKm,
  getDonationEligibility,
} from "../src/app/utils/geoAndEligibility";

describe("AI Fallback Extractor & Geo/Eligibility Helpers", () => {
  it("should extract bloodGroup, bags, hospital, urgency, and phone from natural text", () => {
    const parsed = fallbackParseBloodRequest(
      "Need 2 bags of O+ blood urgently at Square Hospital, Panthapath today. Contact: 01711-000114"
    );

    expect(parsed.bloodGroup).toBe("O+");
    expect(parsed.bagsNeeded).toBe(2);
    expect(parsed.hospitalName).toContain("Square Hospital");
    expect(parsed.areaName).toBe("Panthapath");
    expect(parsed.contactPhone).toBe("01711000114");
    expect(parsed.urgency).toBe(RequestUrgency.URGENT);
  });

  it("should classify ICU/critical messages as CRITICAL", () => {
    const parsed = fallbackParseBloodRequest(
      "Immediate AB- needed for ICU patient at Dhaka Medical College"
    );
    expect(parsed.bloodGroup).toBe("AB-");
    expect(parsed.urgency).toBe(RequestUrgency.CRITICAL);
  });

  it("should calculate accurate Haversine distance between Dhanmondi and Panthapath", () => {
    const km = calculateDistanceKm(23.7461, 90.3742, 23.7525, 90.3845);
    expect(km).toBeGreaterThan(0.5);
    expect(km).toBeLessThan(2.5);
  });

  it("should enforce 90-day donation cooldown eligibility", () => {
    const recent = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const old = new Date(Date.now() - 120 * 24 * 60 * 60 * 1000);

    expect(getDonationEligibility(recent).isEligible).toBe(false);
    expect(getDonationEligibility(old).isEligible).toBe(true);
    expect(getDonationEligibility(null).isEligible).toBe(true);
  });

  it("should coarsen coordinates when neighborhood-only privacy is enabled", () => {
    const exact: [number, number] = [90.374281, 23.746199];
    expect(applyLocationPrivacy(exact, true)).toEqual([90.37, 23.75]);
    expect(applyLocationPrivacy(exact, false)).toEqual(exact);
  });
});
