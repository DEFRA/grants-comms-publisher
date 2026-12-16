import crypto from "node:crypto";
import { PublishCommand } from "@aws-sdk/client-sns";
import { validateCommsRequest } from "./validate.js";
import { configSchema } from "./schema.js";
import { DEFAULT_VERSION } from "./constants.js";

function applyDefaults(request, config) {
  const defaults = {
    datetime: new Date().toISOString(),
    version: config.version ?? DEFAULT_VERSION,
    ...(config.generateCorrelationId && { correlationId: crypto.randomUUID() }),
    ...(config.application && { application: config.application }),
  };

  return { ...defaults, ...request };
}

export async function publishCommsRequest(request, config) {
  const { error: configError } = configSchema.validate(config, {
    abortEarly: false,
  });

  if (configError) {
    throw new Error(
      `Invalid config: ${configError.details.map((d) => d.message).join(", ")}`,
    );
  }

  const merged = applyDefaults(request, config);

  const { valid, errors } = validateCommsRequest(merged);

  if (!valid) {
    throw new Error(`Invalid comms request: ${errors.join(", ")}`);
  }

  const { snsClient, sns } = config;

  const result = await snsClient.send(
    new PublishCommand({
      Message: JSON.stringify(merged),
      TopicArn: sns.topicArn,
    }),
  );

  return { messageId: result.MessageId };
}
