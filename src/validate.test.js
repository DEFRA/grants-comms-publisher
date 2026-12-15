import { validateCommsRequest } from "./validate.js";
import {
  CONTEXT_APPLICATION,
  CONTEXT_AGREEMENT,
  CONTEXT_CLAIM,
} from "./constants.js";

const validBase = {
  correlationId: "abc-123",
  datetime: "2025-12-01T12:51:41.381Z",
  version: "1.0.0",
  application: "GAS",
};

const validCommsData = {
  caseReference: "CASE-12345",
  sbi: "800000001",
  crn: "123456789",
  grantType: "WATER_MANAGEMENT",
  contextType: CONTEXT_APPLICATION,
  commsType: "email",
  recipient: "both",
  replyToId: "30c2ce74-76a1-4ae3-bcac-fbae3ebe15f2",
  templateId: "44e2fe74-76a1-4ae3-b2ac-ccae3ebe14e1",
  templateData: {
    businessName: "Farm Ltd",
    personName: "Jane Doe",
    caseReference: "CASE-12345",
    grantType: "Water Management",
  },
};

describe("validateCommsRequest", () => {
  describe("valid requests", () => {
    test("accepts a complete valid comms request", () => {
      const result = validateCommsRequest({
        ...validBase,
        eventData: validCommsData,
      });
      expect(result.valid).toBe(true);
      expect(result.value).toBeDefined();
    });

    test("accepts different context types", () => {
      [CONTEXT_APPLICATION, CONTEXT_AGREEMENT, CONTEXT_CLAIM].forEach(
        (contextType) => {
          const result = validateCommsRequest({
            ...validBase,
            eventData: { ...validCommsData, contextType },
          });
          expect(result.valid).toBe(true);
        },
      );
    });

    test("accepts different recipients", () => {
      ["sbi", "crn", "both"].forEach((recipient) => {
        const result = validateCommsRequest({
          ...validBase,
          eventData: { ...validCommsData, recipient },
        });
        expect(result.valid).toBe(true);
      });
    });

    test("normalises the validated value (converts datetime to Date object)", () => {
      const result = validateCommsRequest({
        ...validBase,
        eventData: validCommsData,
      });
      expect(result.valid).toBe(true);
      expect(result.value.datetime).toBeInstanceOf(Date);
    });

    test("normalises numeric sbi and crn to strings", () => {
      const result = validateCommsRequest({
        ...validBase,
        eventData: {
          ...validCommsData,
          sbi: 800000001,
          crn: 123456789,
        },
      });
      expect(result.valid).toBe(true);
      expect(result.value.eventData.sbi).toBe("800000001");
      expect(result.value.eventData.crn).toBe("123456789");
    });

    test("accepts a request without optional fields", () => {
      const { caseReference, contextType, replyToId, ...requiredData } =
        validCommsData;
      const result = validateCommsRequest({
        ...validBase,
        eventData: requiredData,
      });
      expect(result.valid).toBe(true);
      expect(result.value.eventData.caseReference).toBeUndefined();
      expect(result.value.eventData.contextType).toBeUndefined();
      expect(result.value.eventData.replyToId).toBeUndefined();
    });

    test("accepts templateData with an empty object", () => {
      const result = validateCommsRequest({
        ...validBase,
        eventData: {
          ...validCommsData,
          templateData: {},
        },
      });
      expect(result.valid).toBe(true);
      expect(result.value.eventData.templateData).toEqual({});
    });

    test("accepts templateData containing any number of key-value pairs of various types", () => {
      const templateData = {
        stringField: "value",
        numberField: 42,
        booleanField: true,
        arrayField: ["item1", "item2"],
        nestedObjectField: { deep: "nested" },
      };
      const result = validateCommsRequest({
        ...validBase,
        eventData: {
          ...validCommsData,
          templateData,
        },
      });
      expect(result.valid).toBe(true);
      expect(result.value.eventData.templateData).toEqual(templateData);
    });
  });

  describe("invalid requests", () => {
    test("returns valid:false when eventData is missing", () => {
      const result = validateCommsRequest({ ...validBase });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('"eventData" is required');
    });

    test("returns valid:false when required fields are missing in eventData", () => {
      const result = validateCommsRequest({
        ...validBase,
        eventData: {
          caseReference: "CASE-123",
          // missing required fields
        },
      });
      expect(result.valid).toBe(false);
      expect(
        result.errors.some((e) => e.includes("sbi") && e.includes("required")),
      ).toBe(true);
      expect(
        result.errors.some((e) => e.includes("crn") && e.includes("required")),
      ).toBe(true);
      expect(
        result.errors.some(
          (e) => e.includes("grantType") && e.includes("required"),
        ),
      ).toBe(true);
      expect(
        result.errors.some(
          (e) => e.includes("templateId") && e.includes("required"),
        ),
      ).toBe(true);
      expect(
        result.errors.some(
          (e) => e.includes("templateData") && e.includes("required"),
        ),
      ).toBe(true);
    });

    test("rejects invalid commsType", () => {
      const result = validateCommsRequest({
        ...validBase,
        eventData: {
          ...validCommsData,
          commsType: "sms",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes("commsType"))).toBe(true);
    });

    test("rejects invalid templateData that is not an object", () => {
      ["invalid-not-an-object", 123, null, ["an", "array"]].forEach(
        (templateData) => {
          const result = validateCommsRequest({
            ...validBase,
            eventData: {
              ...validCommsData,
              templateData,
            },
          });
          expect(result.valid).toBe(false);
          expect(result.errors.some((e) => e.includes("templateData"))).toBe(
            true,
          );
        },
      );
    });

    test("rejects unknown fields in eventData", () => {
      const result = validateCommsRequest({
        ...validBase,
        eventData: {
          ...validCommsData,
          sbiEmail: "business@example.com",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes("sbiEmail"))).toBe(true);
    });

    test("rejects unknown fields in envelope such as service", () => {
      const result = validateCommsRequest({
        ...validBase,
        service: "grants-comms",
        eventData: validCommsData,
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes("service"))).toBe(true);
    });

    test("rejects invalid contextType", () => {
      const result = validateCommsRequest({
        ...validBase,
        eventData: {
          ...validCommsData,
          contextType: "invalid-context",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes("contextType"))).toBe(true);
    });

    test("rejects invalid recipient", () => {
      const result = validateCommsRequest({
        ...validBase,
        eventData: {
          ...validCommsData,
          recipient: "invalid-recipient",
        },
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes("recipient"))).toBe(true);
    });
  });
});
