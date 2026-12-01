// Validates outbox operations against contracts/outbox-operation.schema.json.
import Ajv2020 from 'ajv/dist/2020';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const schema = JSON.parse(
  readFileSync(join(__dirname, '../specs/001-offline-workout-recording/contracts/outbox-operation.schema.json'), 'utf8'),
);
export const validateOperation = new Ajv2020({ strict: false, validateFormats: false }).compile(schema);
