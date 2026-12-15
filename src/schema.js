import Joi from "joi";
import {
  CONTEXT_AGREEMENT,
  CONTEXT_APPLICATION,
  CONTEXT_CLAIM,
} from "./constants.js";

const MAX_30 = 30;
const MAX_50 = 50;

/**
 * Common account identifier used for SBI and CRN.
 * Accepts strings up to 50 chars or numbers (cast to string).
 */
const accountId = Joi.alternatives()
  .try(Joi.string().max(MAX_50), Joi.number())
  .custom(String);

/**
 * Schema for outbound communication requests.
 */
export const commsRequestSchema = Joi.object({
  // The unique reference for the caseworking case
  caseReference: Joi.string().max(MAX_50).optional(),

  // Identification for the business (SBI) and customer (CRN)
  sbi: accountId.required(),
  crn: accountId.required(),

  // The type of grant (e.g., "woodland", "water-management")
  grantType: Joi.string().max(MAX_50).required(),

  // The entity context the communication relates to
  contextType: Joi.string()
    .valid(CONTEXT_APPLICATION, CONTEXT_AGREEMENT, CONTEXT_CLAIM)
    .optional(),

  // The specific type of communication to be sent (enumerated indicator)
  commsType: Joi.string().valid("email").required().default("email"),

  // Who should receive the communication
  recipient: Joi.string().valid("sbi", "crn", "both").required(),

  // Reply to Id indicates a specific reply-to address to use for the communication (or default no reply to)
  replyToId: Joi.string().max(MAX_50).optional(),

  // The template ID to use for the communication
  templateId: Joi.string().max(MAX_50).required(),

  // Data to populate the template, accepting an object with any key-value pairs
  templateData: Joi.object().unknown().required(),
}).required();

/**
 * Base envelope schema for the comms event.
 */
export const commsEventSchema = Joi.object({
  correlationId: Joi.string().max(MAX_50).required(),
  datetime: Joi.date().iso().required(),
  version: Joi.string().max(10).required(),
  application: Joi.string().max(MAX_30).required(),
  service: Joi.string().max(MAX_30).required(),
  eventData: commsRequestSchema,
}).required();

export const configSchema = Joi.object({
  snsClient: Joi.object().required(),
  sns: Joi.object({
    topicArn: Joi.string().required(),
  }).required(),
  version: Joi.string().max(10),
  generateCorrelationId: Joi.boolean(),
  service: Joi.string().max(MAX_30),
  application: Joi.string().max(MAX_30),
}).required();
