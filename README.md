# Durable Nonce on Solana (with Bun)

This repo demonstrates how to create and use a Solana Durable Nonce account so you can build and sign a transaction now and submit it later (even after the usual recent blockhash window), without the transaction failing due to an expired blockhash.

The core idea: instead of using a short‑lived recent blockhash, you use a value stored in a Nonce account as the transaction's blockhash, and you atomically advance that Nonce in the same transaction. This makes the blockhash durable and lets you safely introduce delay between assembling/signing and submitting.

## Why not use `recentBlockhash`?

- **recent blockhash is short‑lived**: Typically valid for ~150 blocks (about 60–90s). If you sign and then submit after that window, your transaction will be rejected with BlockhashNotFound.
- **delayed submission fails**: Any network delays, user approvals, or queueing can push you past that window.

## What is a Durable Nonce account?

- **A special on-chain account** owned by the System Program that stores a durable blockhash-like value (the "nonce").
- **Has an authority**: only the authorized key can advance the nonce.
- **How it’s used**: your transaction sets `tx.recentBlockhash = nonceAccount.nonce` and includes a `SystemProgram.nonceAdvance` instruction signed by the nonce authority. When processed, the nonce is advanced (consumed) and your tx is considered fresh even after long delays.

Key properties:
- **Atomicity**: The same transaction that uses the nonce must also advance it.
- **Single-use**: Each stored nonce value should be used at most once. After you submit a tx with that nonce, you must fetch the updated nonce value before building the next tx.

## Flow used in this repo

The example flow is split across scripts:
1. Create a Nonce account (one-time setup): `create-nonce-account.ts`.
2. Build a transaction using the nonce that you can serialize/save: `create-signed-transaction.ts`.
3. Submit a previously prepared signed transaction: `send-transaction.ts`.

Because the transaction both uses and advances the nonce atomically, it remains valid even if you introduce an arbitrary delay before submission (as long as the nonce value hasn’t been used already). For repeated sends, you must fetch the updated nonce value after each confirmation.

## Repository structure

- `create-nonce-account.ts`: Create and initialize a Nonce account; logs the durable nonce and authority.
- `create-signed-transaction.ts`: Build a tx that advances the nonce and performs a simple instruction; prints a base64-encoded signed tx you can store.
- `send-transaction.ts`: Submit a base64-encoded signed tx prepared earlier.
- `wallet.ts`: Helpers for loading/signing with a keypair.

## Prerequisites

- Bun v1.0+ (`bun --version`)
- Node-compatible toolchain
- A Solana RPC endpoint. The example uses `https://api.mainnet-beta.solana.com`. For development, prefer `https://api.devnet.solana.com`.

## Install

```bash
bun install
```

## Configure

Update the RPC endpoint in the scripts where `new Connection(...)` is used (e.g., `create-nonce-account.ts`, `create-signed-transaction.ts`, `send-transaction.ts`). For development, prefer devnet:

```ts
const connection = new Connection("https://api.devnet.solana.com", "confirmed");
```

Ensure the fee payer and nonce authority have enough SOL to cover rent (for the Nonce account) and fees.

## Run the examples

Create a Nonce account (prints the nonce pubkey and current nonce):

```bash
bun run create-nonce-account.ts
```

Build a signed tx using a durable nonce 

```bash
bun run create-signed-transaction.ts
```

Submit a previously prepared base64-encoded signed tx 

```bash
bun run send-transaction.ts
```

## Building a transaction now, sending it later

To safely delay submission without failure:
1. **Fetch current nonce**: Read the Nonce account and get `nonceAccount.nonce`.
2. **Build your tx**:
   - Add `SystemProgram.nonceAdvance({ noncePubkey, authorizedPubkey })` as the first instruction.
   - Set `tx.recentBlockhash = nonceAccount.nonce`.
   - Set `tx.feePayer` and add your business instructions.
3. **Sign**: Sign with the fee payer and any program-required signers. The nonce authority must sign because you included `nonceAdvance`.
4. **Delay as needed**: You can now hold this signed transaction (serialize it) and submit later.
5. **Submit**: When you finally send, the tx is still valid because it consumes the durable nonce in the same transaction.

Important:
- If the exact same signed tx was already submitted (and the nonce consumed), resubmitting will fail; you must rebuild with the new nonce value.
- If you plan multiple queued txs, fetch and use the fresh nonce value for each, one-by-one, after confirmation.

## Code snippet (core pattern)

```ts
// 1) Read nonce account
const info = await connection.getAccountInfo(noncePubkey);
const nonceData = NonceAccount.fromAccountData(info!.data);

// 2) Build instructions
const advanceIx = SystemProgram.nonceAdvance({
  noncePubkey,
  authorizedPubkey: nonceAuthority.publicKey,
});
const yourIx = /* e.g. transfer, program call, etc. */;

// 3) Assemble tx with durable nonce
const tx = new Transaction().add(advanceIx, yourIx);
tx.recentBlockhash = nonceData.nonce; // Durable nonce
tx.feePayer = feePayer.publicKey;

// 4) Sign and send
const sig = await sendAndConfirmTransaction(connection, tx, [feePayer, nonceAuthority]);
```

## Tips and gotchas

- **Rent**: Nonce accounts are rent-exempt; fund them with `getMinimumBalanceForRentExemption(NONCE_ACCOUNT_LENGTH)`.
- **Authority management**: Keep the nonce authority key secure. You can change it via `SystemProgram.nonceAuthorize`.
- **Atomic advance is required**: Always include `nonceAdvance` in the same tx that uses the nonce as `recentBlockhash`.
- **Chain selection**: Use devnet for testing; only switch to mainnet when ready.
- **Resubmission**: If a tx is dropped pre-consensus, you may safely resend the same signed tx while the nonce is still unconsumed. Once it lands (nonce consumed), you must rebuild with the new nonce.

## More info

For a deeper guide and real-world examples, see Solana's official guide: [Durable & Offline Transaction Signing using Nonces](https://solana.com/pl/developers/guides/advanced/introduction-to-durable-nonces).

## License

MIT
