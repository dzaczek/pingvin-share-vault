import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { Interval } from "@nestjs/schedule";
import { createHmac, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { Request, Response, NextFunction } from "express";
import { PrismaService } from "../prisma/prisma.service";
import { ANONYMIZE_IP, DEMO_MODE } from "../constants";
import { summarize } from "./rehearsal";
import {
  missingKey,
  Policy,
  probe,
  Signal,
  trusted,
  Verdict,
  WindowScore,
} from "./tricorder";

const day = 86400000;
const capacity = 10000;
type Ban = { until: number; count: number };
@Injectable()
export class Section31Service implements OnModuleInit {
  private logger = new Logger(Section31Service.name);
  private policy = new Policy();
  private exceptions = trusted("");
  private windows = new Map<string, WindowScore>();
  private bans = new Map<string, Ban>();
  // Bans monitoring would have handed out. Kept apart, so that turning on
  // enforcement never blocks anyone for the time before.
  private shadows = new Map<string, Ban>();
  private secret: string;
  private marker: string;
  private pending = 0;
  private writes = 0;
  constructor(private db: PrismaService) {}

  async onModuleInit() {
    const row = await this.db.s31Policy.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        marker: randomBytes(32).toString("hex"),
        settings: JSON.stringify(this.policy),
      },
    });
    this.secret = row.marker;
    this.marker = "/api/legacy/" + this.digest("console");
    this.policy = { ...new Policy(), ...JSON.parse(row.settings) };
    if (DEMO_MODE || process.env.S31_MONITOR_ONLY === "true")
      this.policy.mode = "observe";
    this.exceptions = trusted(this.policy.starfleet);
    await this.restore("until", this.bans);
    if (this.policy.mode === "observe")
      await this.restore("shadow", this.shadows);
  }
  private async restore(field: "until" | "shadow", bans: Map<string, Ban>) {
    const recent = await this.db.s31Event.findMany({
      where: { [field]: { gt: new Date(Date.now() - 7 * day) } },
      orderBy: { id: "desc" },
      take: capacity,
    });
    for (const entry of recent.reverse())
      if (entry[field])
        bans.set(entry.address, {
          until: entry[field].getTime(),
          count: 1 + (bans.get(entry.address)?.count ?? 0),
        });
  }
  private digest(value: string) {
    return createHmac("sha256", this.secret)
      .update(value)
      .digest("hex")
      .slice(0, 24);
  }
  private address(raw: string) {
    const ip = raw?.replace(/^::ffff:(?=\d+\.)/i, "");
    const v = isIP(ip);
    if (
      !v ||
      this.policy.mode === "off" ||
      this.exceptions.check(ip, v === 4 ? "ipv4" : "ipv6")
    )
      return;
    return DEMO_MODE || ["true", "mask"].includes(ANONYMIZE_IP)
      ? this.digest(ip)
      : ip;
  }
  private active(address: string) {
    const bans = this.policy.mode === "protect" ? this.bans : this.shadows;
    return bans.get(address)?.until > Date.now();
  }
  private async record(address: string, reason: Signal, value = "") {
    if (!address || this.active(address)) return;
    const now = Date.now();
    const window = this.windows.get(address) ?? new WindowScore();
    if (!this.windows.has(address) && this.windows.size >= capacity)
      this.windows.delete(this.windows.keys().next().value);
    this.windows.set(address, window);
    const score = window.add(reason, value, now, this.policy.threshold);
    const previousPeak = window.peak;
    window.peak = score;
    if (!score || score <= previousPeak) return;
    let until: Date = null;
    const live = this.policy.mode === "protect";
    if (score >= 100) {
      const bans = live ? this.bans : this.shadows;
      const previous = bans.get(address);
      const count = previous?.until > now - 7 * day ? previous.count + 1 : 1;
      const duration =
        count === 1 ? this.policy.minutes * 60000 : count === 2 ? day : 7 * day;
      until = new Date(now + duration);
      if (bans.size >= capacity && !previous)
        bans.delete(bans.keys().next().value);
      bans.set(address, { count, until: until.getTime() });
    }
    await this.store({
      address,
      reason,
      score,
      ...(live ? { until } : { shadow: until }),
    });
  }
  // Bound background writes from anonymous traffic.
  private async store(data: {
    address: string;
    reason: Signal | Verdict;
    score: number;
    until?: Date;
    shadow?: Date;
  }) {
    const until = data.until ?? data.shadow;
    if (this.pending >= 64 || this.writes >= (until ? 600 : 300)) return;
    this.pending++;
    this.writes++;
    try {
      await this.db.s31Event.create({ data });
    } catch {
      this.logger.warn("Could not persist S31 event");
    } finally {
      this.pending--;
    }
  }
  @Interval(60000)
  async prune() {
    this.writes = 0;
    const now = Date.now();
    for (const [ip, w] of this.windows)
      if (w.last <= now - 60000) this.windows.delete(ip);
    for (const [ip, b] of this.bans)
      if (b.until <= now - 7 * day) this.bans.delete(ip);
    for (const [ip, b] of this.shadows)
      if (b.until <= now - 7 * day) this.shadows.delete(ip);
    await this.db.s31Event.deleteMany({
      where: { at: { lt: new Date(now - 14 * day) } },
    });
  }
  middleware = (req: Request, res: Response, next: NextFunction) => {
    const path = req.path.toLowerCase();
    if (this.policy.mode === "off") return next();
    if (path === "/api/configs" && this.policy.holodeck)
      res.setHeader("X-Legacy-Path", this.marker);
    // Do not punish a visitor for what a page made their browser request: an
    // embedded resource on a third-party site, an image in a shared file or a
    // gallery whose share is gone. Typed addresses send "none", scanners
    // usually send nothing, both still count.
    if (
      req.method === "GET" &&
      ["cross-site", "same-site", "same-origin"].includes(
        req.headers["sec-fetch-site"] as string,
      )
    )
      return next();
    const address = this.address(req.ip);
    if (!address) return next();
    const reason = probe(req.originalUrl, this.marker);
    if (
      reason &&
      (reason === "holodeck" ? this.policy.holodeck : this.policy.tricorder)
    ) {
      void this.record(address, reason);
      return res.status(404).end();
    }
    if (/^\/api\/auth\/signin\/?$/.test(path) && req.method === "POST") {
      res.locals.s31 = address;
    } else if (
      this.policy.tricorder &&
      req.method === "GET" &&
      path.startsWith("/api/")
    ) {
      res.once("finish", () => {
        if (res.statusCode === 404)
          void this.record(address, "missing", missingKey(path));
      });
    }
    next();
  };
  private refuses(address: string) {
    return (
      this.active(address) || !!this.windows.get(address)?.limited(Date.now())
    );
  }
  denied(address: string) {
    return !!address && this.policy.mode === "protect" && this.refuses(address);
  }
  // The dry run: what denied() would have said. Nobody is turned away.
  wouldDeny(address: string) {
    return !!address && this.policy.mode === "observe" && this.refuses(address);
  }
  rehearse(address: string, verdict: Verdict) {
    return this.store({ address, reason: verdict, score: 0 });
  }
  // Whether this browser signed in to the same account before. The browser
  // picks its device id, so this is good enough to measure with, not to let
  // anyone past a ban.
  async knownBrowser(
    login: { email?: string; username?: string },
    deviceId: string | null,
    before: Date,
  ) {
    if (!deviceId) return false;
    const email = login.email?.toLowerCase().trim();
    const user = await this.db.user.findFirst({
      where: { OR: [{ email }, { username: login.username }] },
      select: { id: true },
    });
    if (!user) return false;
    return !!(await this.db.auditLog.findFirst({
      where: {
        userId: user.id,
        deviceId,
        action: { in: ["AUTH_LOGIN_SUCCESS", "AUTH_LOGIN_TOTP_REQUIRED"] },
        createdAt: { lt: before },
      },
      select: { id: true },
    }));
  }
  failed(address: string, identity: string) {
    if (this.policy.odo && identity)
      return this.record(address, "odo", identity.trim().toLowerCase());
  }
  async snapshot() {
    const now = Date.now();
    return {
      policy: this.policy,
      locked: DEMO_MODE || process.env.S31_MONITOR_ONLY === "true",
      bans:
        this.policy.mode === "protect"
          ? Array.from(this.bans, ([address, b]) => ({
              address,
              until: b.until,
            })).filter((b) => b.until > now)
          : [],
      rehearsal: await summarize(this.db),
      events: await this.db.s31Event.findMany({
        orderBy: { id: "desc" },
        take: 100,
      }),
    };
  }
  async save(policy: Policy) {
    const exceptions = trusted(policy.starfleet);
    await this.db.s31Policy.update({
      where: { id: 1 },
      data: { settings: JSON.stringify(policy) },
    });
    this.exceptions = exceptions;
    this.windows.clear();
    if (policy.mode !== "observe") this.shadows.clear();
    this.policy = policy;
  }
  async lift(address: string) {
    await this.db.s31Event.updateMany({
      where: { address, until: { not: null } },
      data: { until: null },
    });
    this.windows.delete(address);
    this.bans.delete(address);
  }
}
