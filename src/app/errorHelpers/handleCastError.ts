import { TGenericErrorResponse } from "../interfaces/error.types";

export const handleCastError = (err: any): TGenericErrorResponse => {
  return {
    statusCode: 400,
    message: `Invalid MongoDB ObjectId (${err?.value ?? "unknown"}). Please provide a valid ID.`,
  };
};
