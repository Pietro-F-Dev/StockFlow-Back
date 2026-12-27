import os from 'os';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let replSet: MongoMemoryReplSet;

export async function setupTestDB(): Promise<void> {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  // The driver loads `os` through a dynamic import, which Jest does not support;
  // without it the handshake is rejected and every connection times out.
  await mongoose.connect(replSet.getUri(), { runtimeAdapters: { os } });
}

export async function teardownTestDB(): Promise<void> {
  await mongoose.disconnect();
  await replSet.stop();
}

export async function clearDB(): Promise<void> {
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}
