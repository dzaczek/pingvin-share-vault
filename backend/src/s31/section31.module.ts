import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Global,
  Module,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  Header,
} from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";
import { AdministratorGuard } from "../auth/guard/isAdmin.guard";
import { JwtGuard } from "../auth/guard/jwt.guard";
import { JsonBodyGuard } from "../auth/guard/jsonBody.guard";
import { DemoModeGuard } from "../auth/guard/demoMode.guard";
import { Section31Service } from "./section31.service";
import { Policy } from "./tricorder";
import { labels } from "./labels";

@ApiExcludeController()
@Controller("admin/s31")
@UseGuards(JwtGuard, AdministratorGuard)
export class Section31Controller {
  constructor(private section: Section31Service) {}
  @Get()
  @Header("Cache-Control", "private, no-store")
  async get(@Query("locale") locale?: string) {
    return {
      ...(await this.section.snapshot()),
      labels: labels(typeof locale === "string" ? locale : ""),
    };
  }
  @Patch()
  @UseGuards(DemoModeGuard, JsonBodyGuard)
  async save(@Body() policy: Policy) {
    if (process.env.S31_MONITOR_ONLY === "true") throw new ForbiddenException();
    await this.section.save({ ...new Policy(), ...policy });
  }
  @Post("lift/:address")
  @UseGuards(DemoModeGuard, JsonBodyGuard)
  async lift(@Param("address") address: string) {
    if (process.env.S31_MONITOR_ONLY === "true") throw new ForbiddenException();
    await this.section.lift(address);
  }
}

@Global()
@Module({
  controllers: [Section31Controller],
  providers: [Section31Service],
  exports: [Section31Service],
})
export class Section31Module {}
