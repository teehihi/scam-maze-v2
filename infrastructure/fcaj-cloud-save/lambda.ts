import { randomUUID } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DeleteCommand, DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { ACTIVE_SCENARIO } from "../../apps/game/src/game/narrative/activeScenario";
import { restoreProgress } from "../../apps/game/src/game/saves/chapterProgress";
import { parseSaveEnvelopeV3 } from "../../apps/game/src/game/saves/saveGame";
import { createSaveApi, type Slot } from "./api";

const table = process.env.TABLE_NAME!;
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});
async function condition(operation: () => Promise<unknown>): Promise<boolean> {
  try { await operation(); return true; }
  catch (error) {
    if (error instanceof Error && error.name === "ConditionalCheckFailedException") return false;
    throw error;
  }
}

export const handler = createSaveApi({
  async get(sub) {
    const { Item } = await db.send(new GetCommand({ TableName: table, Key: { sub }, ConsistentRead: true }));
    return Item?.slot as Slot | undefined;
  },
  put(sub, slot, expected) {
    return condition(() => db.send(new PutCommand({
      TableName: table, Item: { sub, slot },
      ConditionExpression: expected === null ? "attribute_not_exists(#sub)" : "#s.#r = :expected",
      ExpressionAttributeNames: expected === null ? { "#sub": "sub" } : { "#s": "slot", "#r": "revision" },
      ...(expected === null ? {} : { ExpressionAttributeValues: { ":expected": expected } }),
    })));
  },
  remove(sub, expected) {
    return condition(() => db.send(new DeleteCommand({
      TableName: table, Key: { sub },
      ConditionExpression: "#s.#r = :expected",
      ExpressionAttributeNames: { "#s": "slot", "#r": "revision" },
      ExpressionAttributeValues: { ":expected": expected },
    })));
  },
  validate(raw) {
    const result = parseSaveEnvelopeV3(raw);
    return result.status === "valid" && result.save.chapterId === "chapter-1" &&
      result.save.progress.actions[0]?.type === "START_CHAPTER" &&
      restoreProgress(result.save.progress, ACTIVE_SCENARIO).ok ? result.save : undefined;
  },
  revision: randomUUID,
  now: () => new Date().toISOString(),
});
