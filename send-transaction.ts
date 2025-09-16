import { Connection } from "@solana/web3.js";

/**
 * Send a signed transaction from a Base58-encoded string
 * @param connection Solana connection
 * @param encodedTx Base58 encoded signed transaction
 * @returns Signature string
 */

export async function sendSignedTx(
  connection: Connection,
  encodedTx: string,
): Promise<string> {
  const rawTx = Buffer.from(encodedTx, "base64");
  const sig = await connection.sendRawTransaction(rawTx, {
    skipPreflight: false,
    maxRetries: 3,
  });
  return sig;
}

// Example usage
(async () => {
  const connection = new Connection(
    "https://api.devnet.solana.com ",
    "confirmed",
  );

  
  const encodedTx = "Aev5O4evWhE8dbeuYsrXw214+IhevgcANL/gdMDD2XCy1VX00uc40RRL14/AgF0/J3O0V5trNhjeMqpQqobBaQUBAAIFur7m7vdvo7etfa2h61zWQNsPdIxGM7Ys2668C2wbi2Ev0fu8cZ/rSHR0p2cFEpZ7Wyt5p0kVXT3gZSJiOIijTtwdbGm4AMDdpeO4jiWcFK0ZtCoe4fQ7q5ahLrZFdNLDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGp9UXGSxWjuCKhF9z0peIzwNcMUWyGrNE2AYuqUAAAPfgzP5dGi+Pgk6u6+Y6LcBxWxq0xDziLdkHqg4sRYDRAgMDAgQABAQAAAADAgABDAIAAAQJwAAAAAAAA=="

  const sig = await sendSignedTx(connection, encodedTx);

  console.log("✅ Transaction submitted:", sig);
})();
