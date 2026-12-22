import { PrismaService } from "../prisma/prisma.service";
import { Verdict, verdicts } from "./tricorder";

type Row = {
  address: string;
  bans: number;
  signals: string[];
  last: Date;
} & Record<Verdict, number>;

// What enforcement would have done over the kept events, per address. The
// addresses that would have turned away the most correct passwords come first.
export async function summarize(db: PrismaService) {
  const groups = await db.s31Event.groupBy({
    by: ["address", "reason"],
    where: {
      OR: [{ shadow: { not: null } }, { reason: { in: [...verdicts] } }],
    },
    _count: true,
    _max: { at: true },
  });
  const rows = new Map<string, Row>();
  const totals = { bans: 0, refusedKnown: 0, refusedNew: 0, refusedWrong: 0 };
  for (const { address, reason, _count, _max } of groups) {
    const row: Row = rows.get(address) ?? {
      address,
      bans: 0,
      signals: [],
      last: _max.at,
      refusedKnown: 0,
      refusedNew: 0,
      refusedWrong: 0,
    };
    rows.set(address, row);
    if (_max.at > row.last) row.last = _max.at;
    const verdict = verdicts.find((v) => v === reason);
    if (!verdict) row.signals.push(reason);
    row[verdict ?? "bans"] += _count;
    totals[verdict ?? "bans"] += _count;
  }
  const harm = (row: Row) => row.refusedKnown + row.refusedNew;
  return {
    ...totals,
    addresses: Array.from(rows.values())
      .sort((a, b) => harm(b) - harm(a) || b.last.getTime() - a.last.getTime())
      .slice(0, 50),
  };
}
