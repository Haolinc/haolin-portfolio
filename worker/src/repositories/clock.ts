/** Returns the current time as an ISO string. Repositories take one so tests can control time. */
export type Clock = () => string;

export const systemClock: Clock = () => new Date().toISOString();
