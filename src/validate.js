import { commsEventSchema } from "./schema.js";

export function validateCommsRequest(request) {
  const { error, value } = commsEventSchema.validate(request, {
    abortEarly: false,
  });

  if (error) {
    return {
      valid: false,
      errors: error.details.map((d) => d.message),
    };
  }

  return { valid: true, value };
}
