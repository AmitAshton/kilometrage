import type { Lease, OdometerReading } from '../domain';

/**
 * The versioned document `{ version, lease, readings }`, used both for
 * browser storage and for export/import files.
 */
export const DOCUMENT_VERSION = 1;

export interface AppState {
  lease: Lease;
  readings: OdometerReading[];
}

export type ParseError =
  | { kind: 'malformed-json' }
  | { kind: 'unsupported-version'; version: unknown }
  /** `field` is a path such as `lease.freeAllowance` or `readings[2].date`. */
  | { kind: 'invalid-document'; field: string };

export type ParseResult = { ok: true; state: AppState } | { ok: false; error: ParseError };

export function serialize(state: AppState): string {
  return JSON.stringify({ version: DOCUMENT_VERSION, lease: state.lease, readings: state.readings });
}

export function parse(text: string): ParseResult {
  let doc: unknown;
  try {
    doc = JSON.parse(text);
  } catch {
    return { ok: false, error: { kind: 'malformed-json' } };
  }
  const version = isObject(doc) ? doc.version : undefined;
  if (version !== DOCUMENT_VERSION) {
    return { ok: false, error: { kind: 'unsupported-version', version } };
  }
  try {
    const { lease, readings } = doc as Record<string, unknown>;
    return { ok: true, state: { lease: readLease(lease), readings: readReadings(readings) } };
  } catch (e) {
    if (e instanceof InvalidField) return { ok: false, error: { kind: 'invalid-document', field: e.field } };
    throw e;
  }
}

class InvalidField extends Error {
  constructor(readonly field: string) {
    super(`invalid field: ${field}`);
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function readDate(value: unknown, field: string): string {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) throw new InvalidField(field);
  return value;
}

function readNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new InvalidField(field);
  return value;
}

function readLease(value: unknown): Lease {
  if (!isObject(value)) throw new InvalidField('lease');
  return {
    leaseStart: readDate(value.leaseStart, 'lease.leaseStart'),
    leaseEnd: readDate(value.leaseEnd, 'lease.leaseEnd'),
    freeAllowance: readNumber(value.freeAllowance, 'lease.freeAllowance'),
    overageRate: readNumber(value.overageRate, 'lease.overageRate'),
    startingReading: readNumber(value.startingReading, 'lease.startingReading'),
  };
}

function readReadings(value: unknown): OdometerReading[] {
  if (!Array.isArray(value)) throw new InvalidField('readings');
  return value.map((r, i) => {
    if (!isObject(r)) throw new InvalidField(`readings[${i}]`);
    return {
      date: readDate(r.date, `readings[${i}].date`),
      odometer: readNumber(r.odometer, `readings[${i}].odometer`),
    };
  });
}
