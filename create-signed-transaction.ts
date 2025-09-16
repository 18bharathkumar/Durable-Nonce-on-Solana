import {
  Connection,
  SystemProgram,
  Transaction,
  Keypair,
  NonceAccount,
  sendAndConfirmTransaction,
  PublicKey,
} from "@solana/web3.js";

import { wallet } from "./wallet";

// connection
const connection = new Connection("https://api.devnet.solana.com", "confirmed");

// load your user wallet
const user = wallet();

async function sendTxWithNonce(noncePubkey: PublicKey) {
  const balance = await connection.getBalance(user.publicKey);
  console.log("💰 user balance:", balance);

  // fetch nonce account data
  const nonceAccountInfo = await connection.getAccountInfo(noncePubkey);
  if (!nonceAccountInfo) throw new Error("❌ Nonce account not found");

  const nonce_account_balance = await connection.getBalance(noncePubkey);
  console.log("💰 nonce account balance:", nonce_account_balance);




  const nonceData = NonceAccount.fromAccountData(nonceAccountInfo.data);
  console.log("🆔 current durable nonce:", nonceData.nonce);

  // build instructions
  const advanceIx = SystemProgram.nonceAdvance({
    noncePubkey,
    authorizedPubkey: user.publicKey,
  });

  const transferIx = SystemProgram.transfer({
    fromPubkey: user.publicKey,
    toPubkey: new PublicKey("4DfsaqofmavMUTjhZnpUd8CRYiTeMSVrY4P8h9XyQaX7"),
    lamports: 10000, // tiny transfer just to test
  });

  // build transaction
  const tx = new Transaction({
    feePayer: user.publicKey,
  }).add(advanceIx, transferIx);

  // explicitly set durable nonce
  tx.recentBlockhash = nonceData.nonce;
  tx.nonceInfo = {
    nonce: nonceData.nonce,
    nonceInstruction: advanceIx,
  };

  const msg = tx.compileMessage();
  console.log(
    "📒 tx account keys:",
    msg.accountKeys.map((k, i) => `${i}: ${k.toBase58()}`)
  );

  tx.sign(user);

  const encodedTx = tx.serialize().toString("base64");

  console.log("✅ Sent transaction:", encodedTx);
}

// call function
sendTxWithNonce(new PublicKey("FpEiWv8X8yCf3HpdYM6Ktx1MWc6iCgqB7xtkuknoYrnN"))
  .then(() => console.log("success ✅"))
  .catch((e) => {
    console.error("failed ❌:", e);
    if (e.logs) {
      console.error("logs:", e.logs);
    }
  });
