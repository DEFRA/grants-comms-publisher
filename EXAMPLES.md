# Communications Usage Examples

This page provides examples of how to use the proposed `@defra/grants-comms-publisher` library to publish requests for outbound customer communications.

## Configuration

The configuration requires an AWS SNS client and target topic ARN.

```javascript
import { SNSClient } from "@aws-sdk/client-sns";
import { publishCommsRequest } from "@defra/grants-comms-publisher";

const snsClient = new SNSClient({ region: "eu-west-2" });

const config = {
  snsClient,
  sns: {
    topicArn: "arn:aws:sns:eu-west-2:123456789012:comms-requests-topic",
  },
  application: "fg-caseworking-be", //indicates who asked for the comms to be sent
  generateCorrelationId: true,
};
```

## Example Requests

### Application Submitted Confirmation

Send a confirmation email to both the business (SBI) and customer (CRN) when an application is submitted.

```javascript
const commsRequest = {
  eventData: {
    caseReference: "CASE-12345", //accept perhaps a few references
    sbi: "800000001",
    crn: "123456789",
    grantType: "WATER_MANAGEMENT",
    contextType: "application", //optional, e.g application, agreement, claim
    commsType: "email", // notify supports others, but for now we only support email
    recipient: "both", // sbi, crn, or both
    replyToId: "30c2ce74-76a1-4ae3-bcac-fbae3ebe15f2", // Identitifies which reply-to address to use, optional, if not provided the default reply-to address will be used
    templateId: "44e2fe74-76a1-4ae3-b2ac-ccae3ebe14e1", //templateId to use
    templateData: {
      businessName: "", //we can sub this in from data fetched from DAL
      personName: "", //we can sub this in from data fetched from DAL
      caseReference: "CASE-12345",
      grantType: "Water Management",
    },
  },
};

try {
  const { messageId } = await publishCommsRequest(commsRequest, config);
  console.log(`Comms request published with Message ID: ${messageId}`);
} catch (error) {
  console.error("Failed to publish comms request:", error.message);
}
```
