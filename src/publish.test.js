import { publishCommsRequest } from "./publish.js";
import { CONTEXT_APPLICATION } from "./constants.js";

const mockSend = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ MessageId: "msg-001" }),
);

vi.mock("@aws-sdk/client-sns", () => ({
  PublishCommand: vi.fn(function (input) {
    Object.assign(this, input);
  }),
}));

const { PublishCommand } = await import("@aws-sdk/client-sns");

const baseConfig = {
  snsClient: { send: mockSend },
  sns: { topicArn: "arn:aws:sns:eu-west-2:000000000000:comms-requests" },
};

const validRequest = {
  correlationId: "abc-123",
  datetime: "2025-12-01T12:51:41.381Z",
  version: "0.0.1",
  application: "GAS",
  eventData: {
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
  },
};

describe("publishCommsRequest", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSend.mockResolvedValue({ MessageId: "msg-001" });
  });

  describe("defaults", () => {
    test("applies datetime default when not set", async () => {
      const { datetime: _, ...reqWithout } = validRequest;
      await publishCommsRequest(reqWithout, baseConfig);
      const cmdArg = PublishCommand.mock.calls[0][0];
      const msg = JSON.parse(cmdArg.Message);
      expect(msg.datetime).toBeDefined();
    });

    test("applies library default version (0.0.1) when not set", async () => {
      const { version: _, ...reqWithout } = validRequest;
      await publishCommsRequest(reqWithout, baseConfig);
      const cmdArg = PublishCommand.mock.calls[0][0];
      const msg = JSON.parse(cmdArg.Message);
      expect(msg.version).toBe("0.0.1");
    });

    test("generates correlationId when generateCorrelationId is true in config", async () => {
      const { correlationId: _, ...reqWithout } = validRequest;
      await publishCommsRequest(reqWithout, {
        ...baseConfig,
        generateCorrelationId: true,
      });
      const cmdArg = PublishCommand.mock.calls[0][0];
      const msg = JSON.parse(cmdArg.Message);
      expect(msg.correlationId).toBeDefined();
    });

    test("applies application from config when not set in request", async () => {
      const { application: _, ...reqWithout } = validRequest;
      await publishCommsRequest(reqWithout, {
        ...baseConfig,
        application: "fg-caseworking-be",
      });
      const cmdArg = PublishCommand.mock.calls[0][0];
      const msg = JSON.parse(cmdArg.Message);
      expect(msg.application).toBe("fg-caseworking-be");
    });
  });

  describe("SNS publishing", () => {
    test("calls PublishCommand with correct TopicArn", async () => {
      await publishCommsRequest(validRequest, baseConfig);
      const cmdArg = PublishCommand.mock.calls[0][0];
      expect(cmdArg.TopicArn).toBe(baseConfig.sns.topicArn);
    });

    test("returns messageId from SNS response", async () => {
      const result = await publishCommsRequest(validRequest, baseConfig);
      expect(result).toEqual({ messageId: "msg-001" });
    });

    test("publishes message preserving templateData key-value pairs", async () => {
      await publishCommsRequest(validRequest, baseConfig);
      const cmdArg = PublishCommand.mock.calls[0][0];
      const msg = JSON.parse(cmdArg.Message);
      expect(msg.eventData.templateData).toEqual({
        businessName: "Farm Ltd",
        personName: "Jane Doe",
        caseReference: "CASE-12345",
        grantType: "Water Management",
      });
    });
  });

  describe("validation", () => {
    test("throws when request is invalid", async () => {
      await expect(
        publishCommsRequest({ correlationId: "abc" }, baseConfig),
      ).rejects.toThrow("Invalid comms request");
    });

    test("throws when request includes removed service property", async () => {
      await expect(
        publishCommsRequest(
          { ...validRequest, service: "grants-comms" },
          baseConfig,
        ),
      ).rejects.toThrow("Invalid comms request");
    });

    test("throws when config is invalid", async () => {
      await expect(
        publishCommsRequest(validRequest, { sns: {} }),
      ).rejects.toThrow("Invalid config");
    });

    test("throws when config includes removed service property", async () => {
      await expect(
        publishCommsRequest(validRequest, {
          ...baseConfig,
          service: "grants-comms",
        }),
      ).rejects.toThrow("Invalid config");
    });
  });
});
