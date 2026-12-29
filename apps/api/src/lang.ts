import type { Request } from 'express';
import { ApiError, pickLang, type ErrorKey } from '@gdc/shared';

export const langOf = (req: Request) => pickLang(req.get('Accept-Language'));

/** Erreur traduite au moment de la réponse, dans la langue de la requête. */
export const fail = (key: ErrorKey, status: number, fields: Record<string, ErrorKey> = {}) => new ApiError(key, status, fields);
