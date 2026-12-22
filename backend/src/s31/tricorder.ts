import { BadRequestException } from "@nestjs/common";
import { BlockList, isIP } from "node:net";
import { createHash } from "node:crypto";
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export class Policy {
  @IsIn(["off", "observe", "protect"]) mode = "observe";
  @IsBoolean() holodeck = true;
  @IsBoolean() odo = true;
  @IsBoolean() tricorder = true;
  @IsInt() @Min(3) @Max(20) threshold = 5;
  @IsInt() @Min(1) @Max(1440) minutes = 60;
  @IsString() @MaxLength(2048) starfleet = "";
}

export function trusted(list: string) {
  const block = new BlockList();
  for (const entry of list.split(/[\s,]+/).filter(Boolean)) {
    const [ip, prefix, ...extra] = entry.split("/");
    const version = isIP(ip);
    const max = version === 4 ? 32 : 128;
    if (
      !version ||
      extra.length ||
      (prefix !== undefined &&
        (!/^\d{1,3}$/.test(prefix) || Number(prefix) > max))
    )
      throw new BadRequestException("Invalid IP/CIDR");
    block.addSubnet(ip, Number(prefix ?? max), version === 4 ? "ipv4" : "ipv6");
  }
  return block;
}

export function probe(path: string, marker: string) {
  let value = path.split("?")[0].toLowerCase();
  try {
    value = decodeURIComponent(value).toLowerCase();
  } catch {
    return;
  }
  value = value.replace(/\\/g, "/").replace(/\/{2,}/g, "/");
  if (value === marker || value === marker + "/") return "holodeck";
  if (
    /(^|\/)\.{2,}(\/|$)/.test(value) ||
    /^\/(api\/)?(\.env(\.[\w-]+)?|\.git\/config)\/?$/.test(value)
  )
    return "probe";
  if (/^\/(wp-admin(\/|$)|wp-login\.php$|phpmyadmin(\/|$))/.test(value))
    return "cms";
}

// All files of one share are one missing thing: a gallery whose share is gone
// asks for every photo at once.
export const missingKey = (path: string) =>
  path.replace(/^(\/api\/shares\/[^/]+)\/.*/, "$1");

type Hit = { time: number; key: string };
export type Signal = "odo" | "missing" | "probe" | "cms" | "holodeck";
// How a sign-in ended that enforcement would have refused.
export const verdicts = ["refusedKnown", "refusedNew", "refusedWrong"] as const;
export type Verdict = (typeof verdicts)[number];
export class WindowScore {
  private logins: Hit[] = [];
  private paths: Hit[] = [];
  private cms: number[] = [];
  private attempts: number[] = [];
  last = 0;
  peak = 0;
  // Keep only short-lived digests of the input, never a URL, login or password.
  add(reason: Signal, value: string, now: number, threshold: number) {
    const cutoff = now - 60000;
    if (this.last <= cutoff) this.peak = 0;
    this.last = now;
    const recent = (hit: Hit) => hit.time > cutoff;
    this.logins = this.logins.filter(recent);
    this.paths = this.paths.filter(recent);
    this.cms = this.cms.filter((t) => t > cutoff).slice(-1);
    if (reason === "holodeck" || reason === "probe") return 100;
    if (reason === "cms") this.cms.push(now);
    else {
      const entries = reason === "odo" ? this.logins : this.paths;
      const key = createHash("sha256").update(value).digest("hex").slice(0, 24);
      entries.push({ time: now, key });
      if (entries.length > 40) entries.shift();
    }
    const users = new Set(this.logins.map((h) => h.key)).size;
    const missing = new Set(this.paths.map((h) => h.key)).size;
    const login =
      users >= threshold
        ? 100
        : users >= 3
          ? 40
          : Math.min(25, this.logins.length * 5);
    return Math.min(
      100,
      login + Math.floor(missing / 10) * 30 + this.cms.slice(-2).length * 50,
    );
  }
  limited(now: number) {
    if (now - this.last >= 60000 || this.peak < 30) return false;
    this.attempts = this.attempts.filter((t) => t > now - 10000);
    if (this.attempts.length >= (this.peak >= 60 ? 1 : 3)) return true;
    this.attempts.push(now);
    return false;
  }
}
