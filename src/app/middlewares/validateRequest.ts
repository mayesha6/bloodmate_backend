import { NextFunction, Request, Response } from "express";
import { ZodObject, ZodTypeAny } from "zod";

export const validateRequest =
  (zodSchema: ZodObject<any> | ZodTypeAny) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (req.body && typeof req.body.data === "string") {
        req.body = JSON.parse(req.body.data);
      }
      if (!req.body) req.body = {};
      req.body = await zodSchema.parseAsync(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
