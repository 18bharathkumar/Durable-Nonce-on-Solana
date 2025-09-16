import fs from "fs";
import { Keypair } from "@solana/web3.js";

/**
 * Load a Solana wallet (Keypair) from a local JSON keypair file.
 * @param filepath - Path to the keypair JSON file
 * @returns Keypair
 */
export function loadWalletFromFile(filepath: string): Keypair {
  const secretKeyString = fs.readFileSync(filepath, { encoding: "utf-8" });
  const secretKey = Uint8Array.from(JSON.parse(secretKeyString));
  return Keypair.fromSecretKey(secretKey);
}

// Example usage
export const wallet = () =>
  loadWalletFromFile("/home/bharath/damm-v2/keys/local/admin.json");
