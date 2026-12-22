/**
 * Mock mode: NEXT_PUBLIC_MOCK_DATA=true fills every screen with made-up data.
 * It uses a throwaway in-memory database that is never online, so real data can't be
 * read or changed. The value is fixed when the app is built or `npm run dev` starts.
 */
export const isMockData = process.env.NEXT_PUBLIC_MOCK_DATA === "true";

/**
 * Wait for a write to be saved. The mock database never hears back from a server, and
 * its writes apply at once, so there is nothing to wait for.
 */
export async function saved(write: Promise<void>): Promise<void> {
  if (!isMockData) await write;
}
