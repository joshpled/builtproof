import type { Messages } from "./dictionaries/en";

// The set of error codes server actions may return. Each is a key in the `errors`
// dictionary section, so the client maps it to a localized string via errMsg().
export type ErrorCode = keyof Messages["errors"];

/** Standard server-action error shape: a code the client translates, never raw text. */
export type ActionError = { error: ErrorCode };
