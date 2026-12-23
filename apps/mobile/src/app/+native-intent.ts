import { getInitialURL } from "expo-linking";

/**
 * Expo Router gives Android's initial URL 150 ms before it falls back to the root URL, which a cold
 * start from a widget tap can exceed. Wait for the real one so the tap lands on its task.
 */
export async function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}) {
  if (!initial) return path;
  return (await getInitialURL()) ?? path;
}
