import { Controller, Get, UseGuards } from "@nestjs/common";
import { AdministratorGuard } from "src/auth/guard/isAdmin.guard";
import { JwtGuard } from "src/auth/guard/jwt.guard";
import { PrismaService } from "src/prisma/prisma.service";
import { ClamScanService } from "./clamscan.service";

@Controller("clamav")
@UseGuards(JwtGuard, AdministratorGuard)
export class ClamScanController {
  constructor(
    private clamScan: ClamScanService,
    private prisma: PrismaService,
  ) {}

  // Encrypted shares cannot be sent without the scanner. Instances that do
  // not use them are not asked to run one.
  @Get("status")
  async status() {
    const senders = await this.prisma.user.count({
      where: { allowEncryptedShare: true },
    });
    return { missing: senders > 0 && !(await this.clamScan.available()) };
  }
}
