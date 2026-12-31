/** A calendar date as `YYYY-MM-DD`. Day arithmetic is done in UTC. */
export type CalendarDate = string;

export interface Lease {
  leaseStart: CalendarDate;
  /** Inclusive: counted as a full lease day. */
  leaseEnd: CalendarDate;
  /** km */
  freeAllowance: number;
  /** ILS per Overage km, before CPI indexation and VAT changes. */
  overageRate: number;
  startingReading: number;
}

/** Identity is the date: at most one reading per date. */
export interface OdometerReading {
  date: CalendarDate;
  odometer: number;
}
