import {
  AccountRole,
  airdropFactory,
  appendTransactionMessageInstructions,
  assertIsTransactionMessageWithinSizeLimit,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  createTransactionMessage,
  generateKeyPairSigner,
  getSignatureFromTransaction,
  lamports,
  partiallySignTransactionMessageWithSigners,
  pipe,
  sendAndConfirmTransactionFactory,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransaction,
  signTransactionMessageWithSigners,
  type AccountMeta,
  type Address,
} from "@solana/kit";
import { describe, expect, test } from "bun:test";
import bs58 from "bs58";
import * as borsh from "borsh";
import {
  Change,
  DataOperationSchema,
  NAME_REGISTRY_STATE_SIZE,
  NameRegistryState,
  Schema,
} from "./types";
import { getCreateAccountInstruction } from "@solana-program/system";

export const PROGRAM_ID =
  "99nBVk1R1kHwQuba9CpV831oSY692RAopVqi9ErrZ7o2" as Address;

const rpc = createSolanaRpc("http://127.0.0.1:8899");
const rpcSubscriptions = createSolanaRpcSubscriptions("ws://127.0.0.1:8900");
const myAccount = await generateKeyPairSigner();
const dataAccount = await generateKeyPairSigner();
const airDropMethod = airdropFactory({ rpc, rpcSubscriptions });

console.log("data Account", dataAccount.address);

test("Init Account", async () => {
  const LAMPORTS_PER_SOL = 1_000_000_000n;

  await airDropMethod({
    lamports: lamports(2n * LAMPORTS_PER_SOL),
    commitment: "confirmed",
    recipientAddress: myAccount.address,
  });

  const minLamports = await rpc
    .getMinimumBalanceForRentExemption(BigInt(NAME_REGISTRY_STATE_SIZE))
    .send();

  const createAccountIx = getCreateAccountInstruction({
    lamports: minLamports,
    newAccount: dataAccount,
    payer: myAccount,
    programAddress: PROGRAM_ID,
    space: BigInt(NAME_REGISTRY_STATE_SIZE),
  });

  const { value: Blockhash } = await rpc
    .getLatestBlockhash({
      commitment: "finalized",
    })
    .send();

  const tx = pipe(
    createTransactionMessage({ version: 0 }),
    (tx) => setTransactionMessageLifetimeUsingBlockhash(Blockhash, tx),
    (tx) => setTransactionMessageFeePayerSigner(myAccount, tx),
    (tx) => appendTransactionMessageInstructions([createAccountIx], tx)
  );

  assertIsTransactionMessageWithinSizeLimit(tx);

  const signedTx = await signTransactionMessageWithSigners(tx);

  const sendAndConfirmMethod = await sendAndConfirmTransactionFactory({
    rpc,
    rpcSubscriptions,
  });

  await sendAndConfirmMethod(signedTx, {
    commitment: "confirmed",
  });

  const txnSignature = await getSignatureFromTransaction(signedTx);

  console.log("txnSignature", txnSignature);

  // Get account info

  const accountInfo = await rpc.getAccountInfo(dataAccount.address).send();
  console.log("accountInfo", accountInfo);

  if (!accountInfo || !accountInfo.value || !accountInfo.value.data) {
    throw new Error("Account not found");
  }

  const rawBytes = bs58.decode(accountInfo.value.data);

  console.log("rawBytes", rawBytes);

  const data = borsh.deserialize(Schema, rawBytes) as NameRegistryState;

  console.log("data", data);

  expect(1).toBe(1);
});

// test("Dummy Test", async () => {
//   const keys: AccountMeta[] = [
//     {
//       address: dataAccount.address,
//       role: AccountRole.WRITABLE_SIGNER,
//     },
//   ];

//   const IxChange = { CHANGE: new Change("Jayant") };
//   const dataInBytes = borsh.serialize(
//     DataOperationSchema as unknown as borsh.Schema,
//     IxChange
//   );

//   console.log("dataInBytes", dataInBytes);

//   const changeNameTxn = {
//     programAddress: PROGRAM_ID,
//     accounts: keys,
//     data: dataInBytes,
//   };

//   const { value: Blockhash } = await rpc
//     .getLatestBlockhash({
//       commitment: "finalized",
//     })
//     .send();

//   const tx = pipe(
//     createTransactionMessage({ version: 0 }),
//     (tx) => setTransactionMessageLifetimeUsingBlockhash(Blockhash, tx),
//     (tx) => setTransactionMessageFeePayerSigner(myAccount, tx),
//     (tx) => appendTransactionMessageInstructions([changeNameTxn], tx)
//   );

//   assertIsTransactionMessageWithinSizeLimit(tx);

//   const partiallySignedTx = await partiallySignTransactionMessageWithSigners(
//     tx
//   );

//   const signedTx = await signTransaction(
//     [dataAccount.keyPair],
//     partiallySignedTx
//   );

//   const sendAndConfirmMethod = await sendAndConfirmTransactionFactory({
//     rpc,
//     rpcSubscriptions,
//   });

//   await sendAndConfirmMethod(signedTx, {
//     commitment: "confirmed",
//   });

//   const txnSignature = await getSignatureFromTransaction(signedTx);

//   console.log("txnSignature", txnSignature);

//   // Get account info

//   const accountInfo = await rpc.getAccountInfo(dataAccount.address).send();
//   console.log("accountInfo", accountInfo);

//   if (!accountInfo || !accountInfo.value || !accountInfo.value.data) {
//     throw new Error("Account not found");
//   }

//   const rawBytes = bs58.decode(accountInfo.value.data);

//   console.log("rawBytes", rawBytes);

//   const data = borsh.deserialize(Schema, rawBytes) as NameRegistryState;

//   console.log("data", data);
//   expect(1).toBe(1);
// });
