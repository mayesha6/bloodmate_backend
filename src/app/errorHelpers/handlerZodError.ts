import { TErrorSources, TGenericErrorResponse } from "../interfaces/error.types";

export const handlerZodError = (err: any): TGenericErrorResponse => {
  const errorSources: TErrorSources[] = [];

  (err?.issues || []).forEach((issue: any) => {
    errorSources.push({
      path: String(issue.path[issue.path.length - 1] || "body"),
      message: issue.message,
    });
  });

  return {
    statusCode: 400,
    message: "Zod Validation Error",
    errorSources,
  };
};
