# Kilometrage

Tracks how much of a car lease's free-kilometer allowance has been used, and projects the end-of-lease overage.

## Lease

**Lease**:
The contract for one vehicle, defined by its Lease Start, Lease End, Free Allowance and Overage Rate.
_Avoid_: Contract, leasing

**Lease Start**:
The first day of the Lease (day 1).

**Lease End**:
The last day of the Lease, counted as a full lease day.
_Avoid_: End date, expiry

**Lease Term**:
The number of days from Lease Start to Lease End, counting both days.
_Avoid_: Contract period, duration

**Free Allowance**:
The total kilometers that can be driven over the Lease Term at no extra cost.
_Avoid_: Free kilometers, quota, limit

**Overage**:
Lease Kilometers driven beyond the Free Allowance.
_Avoid_: Excess, deviation

**Overage Rate**:
The charge per Overage kilometer, in ILS, before CPI indexation and VAT changes.

**Overage Cost**:
Overage multiplied by the Overage Rate. Always shown before CPI indexation and VAT changes.
_Avoid_: Penalty, fine

## Readings

**Odometer Reading**:
A dated value of the car's Total Distance, as shown in the XPENG app, entered by hand.
_Avoid_: Mileage, total distance (in code), km

**Starting Reading**:
The odometer value when the car was handed over at Lease Start.

**Lease Kilometers**:
The latest Odometer Reading minus the Starting Reading.
_Avoid_: Driven km, used km

**Conflicting Reading**:
An Odometer Reading dated before Lease Start or below the Starting Reading, left behind after the Lease was edited. It is kept and listed in Settings, but left out of every figure and the chart.

## Pace

**Average Month**:
365.25 ÷ 12 days. Every km/month figure is the km/day figure times an Average Month.
_Avoid_: 30 days, calendar month
**Elapsed Days**:
The date of the latest Odometer Reading minus Lease Start, in whole days (the reading day itself is not counted).

**Current Pace**:
Lease Kilometers divided by Elapsed Days, in km/day.
_Avoid_: Rate, speed

**Recent Pace**:
The km/day between recent Odometer Readings, used to show trend changes.

**Target Pace**:
The km/day needed to use exactly the Free Allowance over the full Lease Term.

**Ideal Line**:
The straight line on the chart from 0 at Lease Start to the Free Allowance at Lease End.
_Avoid_: Target line, ideal path

**Remaining Target Pace**:
The km/day needed from the latest Odometer Reading until Lease End to finish exactly at the Free Allowance.

**Projected Kilometers**:
The Lease Kilometers expected at Lease End if the Current Pace continues.
_Avoid_: Forecast, estimate

**Allowance Exhaustion Date**:
The date on which Lease Kilometers would reach the Free Allowance if the Current Pace continues.

**Spare Kilometers**:
Free Allowance minus Projected Kilometers, when positive; the opposite of a projected Overage.

**Lease Outcome**:
Either the projected Overage with its Overage Cost, or the Spare Kilometers, at Lease End. Actual rather than projected once the Lease has ended.
_Avoid_: Result, balance

**Pace Status**:
On track (Current Pace at or below Target Pace), slightly over (up to 5% above), or well over (more than 5% above).
