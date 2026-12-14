// Minimal request/response types for Vercel Node functions. Files prefixed
// with "_" inside api/ are not deployed as functions. Replaces the
// @vercel/node package, which was only needed for these types.
import type { IncomingMessage, ServerResponse } from "node:http";

export interface VercelRequest extends IncomingMessage {
  query: Record<string, string | string[]>;
  body: unknown;
}

export interface VercelResponse extends ServerResponse {
  status(statusCode: number): VercelResponse;
  json(body: unknown): VercelResponse;
}
