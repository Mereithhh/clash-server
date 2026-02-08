import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard } from 'src/guard/auth.guard';
import { SubProvider } from 'src/provider/sub.provider';
import {
  CreateCustomSubDto,
  GetSubDto,
  SubQuery,
} from 'src/util/generate';
import { SubGenerationService } from 'src/service/sub-generation.service';
import { ValidateService } from 'src/service/validate.service';

@Controller('/api/sub')
export class SubController {
  constructor(
    private readonly subProvider: SubProvider,
    private readonly subGenerationService: SubGenerationService,
    private readonly validateService: ValidateService,
  ) {}
  @UseGuards(AuthGuard)
  @Post()
  async getSubLink(@Body() body: GetSubDto) {
    const { proxyId, withCorp, subType } = body;
    const GetSubLinkQuery: SubQuery = {
      subType,
      proxyIds: [],
      withCorp,
      groupIds: [],
    };
    if (proxyId) {
      GetSubLinkQuery.proxyIds.push(proxyId);
    }
    const sub = await this.subProvider.getSub(GetSubLinkQuery);
    return {
      data: sub,
      status: 'success',
    };
  }

  @UseGuards(AuthGuard)
  @Post('/custom')
  async createCustomSub(@Body() body: CreateCustomSubDto) {
    const result = await this.subProvider.createCustomSub(body);
    return {
      data: result,
      status: 'success',
    };
  }

  @UseGuards(AuthGuard)
  @Get('/custom')
  async getCustomSubList() {
    const result = await this.subProvider.getAllCustomSub();
    return {
      data: result,
      status: 'success',
    };
  }

  @UseGuards(AuthGuard)
  @Put('/custom/:id')
  async updateCustomSub(
    @Param('id') id: string,
    @Body() body: CreateCustomSubDto,
  ) {
    const result = await this.subProvider.updateOneById(id, body);
    return {
      data: result,
      status: 'success',
    };
  }

  @UseGuards(AuthGuard)
  @Delete('/custom/:id')
  async deleteCustomSub(@Param('id') id: string) {
    const result = await this.subProvider.deleteById(id);
    return {
      data: result,
      status: 'success',
    };
  }

  @UseGuards(AuthGuard)
  @Post('validate/:path')
  async validateSub(@Param('path') path: string) {
    const result = await this.subGenerationService.generateSubscription({
      path,
      isStash: false,
    });
    if (!result.success) {
      return { status: 'fail', data: { valid: false, errors: [result.error] } };
    }
    const validateResult = await this.validateService.validate(
      result.yamlString,
    );
    return { status: 'success', data: validateResult };
  }

  @Get(':path')
  async getClashRule(
    @Res() res: Response,
    @Param('path') path: string,
    @Query('upload') upload?: string,
    @Query('download') download?: string,
    @Query('delay') delay?: string,
    @Query('stash') stash?: string,
  ) {
    const isStash = stash == 'true';

    const result = await this.subGenerationService.generateSubscription({
      path,
      upload,
      download,
      delay,
      isStash,
    });

    if (!result.success) {
      res.json({
        data: result.error,
        status: 'fail',
      });
      return;
    }

    res.setHeader('Content-Type', 'text/yaml');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=${isStash ? 'stash' : 'clash'}.yaml`,
    );
    res.send(result.yamlString);
  }
}
