import { TGenericErrorResponse } from "../interfaces/error.types";

export const handleDuplicateError = (err: any): TGenericErrorResponse => {
  const matchedArray = String(err?.message || "").match(/"([^"]*)"/);
  const duplicateValue = matchedArray?.[1] || "Value";

  return {
    statusCode: 409,
    message: `${duplicateValue} already exists!`,
  };
};
