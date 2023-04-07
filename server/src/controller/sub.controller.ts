import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard } from 'src/guard/auth.guard';
import { GroupProvider } from 'src/provider/group.provider';
import { NodeProvider } from 'src/provider/node.provider';
import { RuleProvider } from 'src/provider/rule.provider';
import { SubProvider } from 'src/provider/sub.provider';
import { TemplateProvider } from 'src/provider/template.provider';
import { GetSubDto, SubQuery, generate } from 'src/util/generate';
import { changeProxyRate } from 'src/util/proxy';

@Controller('/api/sub')
export class SubController {
  constructor(
    private readonly nodeProvider: NodeProvider,
    private readonly groupProvider: GroupProvider,
    private readonly subProvider: SubProvider,
    private readonly ruleProvider: RuleProvider,
    private readonly templateProvider: TemplateProvider,
  ) {}
  @UseGuards(AuthGuard)
  @Post()
  async getSubLink(@Body() body: GetSubDto) {
    const { proxyId, withCorp } = body;
    const GetSubLinkQuery: SubQuery = {
      subType: proxyId ? 'single' : 'all',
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

  @Get(':path')
  async getClashRule(
    @Res() res: Response,
    @Param('path') path: string,
    @Query('upload') upload?: string,
    @Query('download') download?: string,
    @Query('delay') delay?: string,
  ) {
    const sub = await this.subProvider.getSubByPath(path);
    if (!sub) {
      return {
        data: 'not found',
        status: 'fail',
      };
    }
    const subType = sub.subType;
    const allProxies = (await this.nodeProvider.findAll())
      .filter((j: any) => !!j.link)
      .map((i: any) => changeProxyRate(i, upload, download, delay))
      .filter((i: any) => Boolean(i.clashRule));
    let proxies = [];
    if (subType == 'single') {
      proxies = allProxies.filter((item: any) =>
        sub.proxyIds.includes(item._id),
      );
    } else if (subType == 'all') {
      proxies = allProxies;
    }
    const allGroups = await this.groupProvider.findAll();
    let groupsRaw = [];
    if (subType == 'single') {
      groupsRaw = allGroups.filter((item: any) =>
        sub.groupIds.includes(item._id),
      );
    } else if (subType == 'all') {
      groupsRaw = allGroups;
    }
    const groups: any = [];
    for (const each of groupsRaw) {
      const proxyNameFromProxy = allProxies
        .filter((item: any) => each.proxies.includes(item._id))
        .map((p: any) => {
          if (p._doc) {
            return p._doc.name;
          } else {
            return p.name;
          }
        });
      const proxyNamesFromGroup = groupsRaw
        .filter((item: any) => each.proxies.includes(item._id))
        .map((p: any) => {
          if (p._doc) {
            return p._doc.name;
          } else {
            return p.name;
          }
        });
      const group = {
        name: each.name,
        type: each.type,
        proxies: [...proxyNamesFromGroup, ...proxyNameFromProxy],
      };
      groups.push(group);
    }
    const rules = ((await this.ruleProvider.findAll()) || [])
      .map((i) => i.content)
      .filter((j: string) => {
        const arr = j.split(',');
        const target = arr.pop();
        const insideTarget = ['GLOBAL', 'DIRECT', 'REJECT'];

        if (insideTarget.includes(target)) {
          return true;
        }
        const inProxy = allProxies.map((i: any) => i.name).includes(target);
        const inGroup = groupsRaw.map((i: any) => i.name).includes(target);
        return inProxy || inGroup;
      });
    const { content: template } = await this.templateProvider.getTemplateByName(
      sub.withCorp ? 'home' : 'default',
    );
    const yamlString = generate(proxies, {
      groups,
      rules,
      templateString: template,
    });
    // send yaml
    res.setHeader('Content-Type', 'text/yaml');
    res.setHeader('Content-Disposition', 'attachment; filename=clash.yaml');
    res.send(yamlString);
  }
}
