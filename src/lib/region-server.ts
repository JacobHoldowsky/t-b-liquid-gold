import "server-only";
import { cookies } from "next/headers";
import { REGION_COOKIE, parseRegion, type Region } from "./region";

export async function getRegion(): Promise<Region> {
  const store = await cookies();
  return parseRegion(store.get(REGION_COOKIE)?.value);
}
