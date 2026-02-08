import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard } from 'src/guard/auth.guard';
import { ConfigProvider } from 'src/provider/config.provider';
import { GroupProvider } from 'src/provider/group.provider';
import { NodeProvider } from 'src/provider/node.provider';
import { PlaneProvider } from 'src/provider/plane.provider';
import { RuleProvider } from 'src/provider/rule.provider';
import { SubProvider } from 'src/provider/sub.provider';
import { TemplateProvider } from 'src/provider/template.provider';
import { Group } from 'src/schema/group.schema';
import {
  CreateCustomSubDto,
  GetSubDto,
  GroupItem,
  SubQuery,
  generate,
  loadTemplate,
} from 'src/util/generate';
import { changeProxyRate } from 'src/util/proxy';
import { removeDoc } from 'src/util/wash';
import { dump, load } from 'js-yaml';
@Controller('/api/sub')
export class SubController {
  constructor(
    private readonly nodeProvider: NodeProvider,
    private readonly groupProvider: GroupProvider,
    private readonly subProvider: SubProvider,
    private readonly ruleProvider: RuleProvider,
    private readonly templateProvider: TemplateProvider,
    private readonly configProvider: ConfigProvider,
    private readonly planeProvider: PlaneProvider,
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

  @Get(':path')
  async getClashRule(
    // @Req() req: Request,
    @Res() res: Response,
    @Param('path') path: string,
    @Query('upload') upload?: string,
    @Query('download') download?: string,
    @Query('delay') delay?: string,
    @Query('stash') stash?: string,
  ) {
    // console.log(req)
    const isStash = stash == 'true';

    const sub = await this.subProvider.getSubByPath(path);
    if (!sub) {
      return {
        data: 'not found',
        status: 'fail',
      };
    }
    const subType = sub.subType;
    if (!upload || !download || !delay) {
      if (sub.overWriteSpeed) {
        upload = sub.upload.toString();
        download = sub.download.toString();
        delay = sub.delay.toString();
      }
    }

    // 获取过滤代理
    const allProxies = (await this.nodeProvider.findAll(true))
      .map((i: any) => changeProxyRate(i, upload, download, delay))
      .filter((i: any) => Boolean(i.clashRule));
    // console.log('sub, allproxy', allProxies);
    // console.log('sub', JSON.stringify(sub, null, 2));
    let proxies = [];
    if ( subType == 'custom') {
      proxies = allProxies.filter((item: any) => {
        let tagPass = false;
        // tag
        if (item.tags?.length && sub.proxyTags?.length) {
          tagPass = item.tags.some((tag) => sub.proxyTags?.includes(tag));
        }
        // id
        tagPass = tagPass || sub.proxyIds.includes(item._id)
        // 不包含节点
        if (sub.excludeTags?.length) {
          if (sub.excludeTags.some((tag) => item.tags?.includes(tag))) {
            return false;
          }
        }
        return tagPass
      });
    } else if (subType == 'all') {
      if (sub.excludeTags?.length) {
        proxies = allProxies.filter((item: any) => !sub.excludeTags.some((tag) => item.tags?.includes(tag)));
      } else {
        proxies = allProxies;
      }
    }
    console.log(
      'proxies',
      proxies.map((p) => p.name),
    );
    // 获取过滤分组
    // !分组直接都包括得了，选的时候选节点就好了
    const allGroups = await this.groupProvider.findAll();
    let groupsRaw: Group[] = [];
    if ( subType == 'custom') {
      // groupsRaw = allGroups.filter((item: any) =>
      //   sub.groupIds.includes(item._id),
      // );
      groupsRaw = allGroups;
    } else if (subType == 'all') {
      groupsRaw = allGroups;
    }

    if (subType == 'custom') {
      // 过滤掉空分组
      groupsRaw = groupsRaw
        .map((group: any) => {
          const newGroup = {
            ...(group._doc || group),
            proxies: group.proxies.filter((proxyId: string) => {
              const inProxies = proxies
                .map((p) => p._id.toString())
                .includes(proxyId);
              const inGroups = groupsRaw
                .map((g: any) => g._id.toString())
                .includes(proxyId);
              const defaultArr = ['PROXY', 'DIRECT', '♻️自动测速'];
              const inDefault = defaultArr.includes(proxyId);
              // console.log('inProxies, inGroups', inProxies, inGroups);
              return inProxies || inGroups || inDefault;
            }),
          };
          return newGroup;
        })
        .filter((group) => {
          return !!group.proxies;
        });
    }

    let planes = removeDoc(await this.planeProvider.findAll());

    if (subType == 'custom') {
      console.table({
        事件: '订阅被下载',
        时间: new Date().toLocaleString(),
        订阅名: sub.name,
      });
      // console.log('sub planes', planes);
      // console.log('sub plane,sub planeIds', sub.planeIds);
      planes = planes.filter((plane) => {
        return sub.planeIds?.includes(plane._id);
      });
    }


    let groups: any = [];
    for (const each of groupsRaw) {
      const isTagOk = (tags: string[], proxyTags: string[]) => {
        if (!tags || !tags.length) {
          return false;
        }
        if (!proxyTags || !proxyTags.length) {
          return false;
        }
        for (const tag of tags) {
          if (proxyTags.includes(tag)) {
            return true;
          }
        }
        return false;
      };
      const proxyNameFromTags = allProxies
        .filter((item: any) => isTagOk(each?.tags, item?.tags))
        .filter((p: any) => proxies?.map((pp) => pp.name)?.includes(p.name))
        .map((p: any) => {
          if (p._doc) {
            return p._doc.name;
          } else {
            return p.name;
          }
        });
      // console.log('proxyNameFromTags', proxyNameFromTags, each.name);
      const proxyNameFromProxy = allProxies
        .filter((item: any) => each.proxies.includes(item._id.toString()))
        .map((p: any) => {
          if (p._doc) {
            return p._doc.name;
          } else {
            return p.name;
          }
        });
      const proxyNamesFromGroup = groupsRaw
        .filter((item: any) => each.proxies.includes(item._id.toString()))
        .map((g: any) => {
          if (g._doc) {
            return g._doc.name;
          } else {
            return g.name;
          }
        });

      const defaultProxiess = each.proxies.filter((p) =>
        ['PROXY', 'DIRECT', '♻️自动测速'].includes(p),
      );
      // const defaultProxies1 = each.proxies.includes('PROXY') ? ['PROXY'] : [];
      // const defaultProxies2 = each.proxies.includes('DIRECT') ? ['DIRECT'] : [];
      // const defaultProxies3 = each.proxies.includes('♻️自动测速')
      // ? ['♻️自动测速']
      // : [];
      const group: GroupItem = {
        name: each.name,
        type: each.type,
        proxies: [
          ...defaultProxiess,
          ...proxyNamesFromGroup,
          ...proxyNameFromProxy,
          ...proxyNameFromTags,
        ],
      };

      if (each.use && each.use.length > 0) {
        group.use = each.use
          .map((id: string) => {
            const plane = planes.find((p: any) => p._id == id);
            if (plane) {
              return plane.name;
            }
            return '';
          })
          .filter((i: string) => i);
      }
      if (each.strategy) {
        group.strategy = each.strategy;
      }
      if (each.filter) {
        group.filter = each.filter;
      }
      // if (subType == 'custom') group.use = [];
      if (group.proxies.length > 0 || group.use?.length > 0) {
        groups.push(group);
      }
    }

    const filtered = (groups: any) => {
      // 遍历所有的 groups，看每一个 groups 里的每一个能不能找到。如果找不到，那就删了这个；
      return groups
        .map((thisGroup: any) => {
          return {
            ...thisGroup,
            proxies: thisGroup.proxies.filter((proxy: string) => {
              // 试试这个节点能不能正确的找到。
              const allProxiesGroups = groups
                .filter((g: any) => g.name != 'PROXY')
                .filter((g: any) => g.name != thisGroup.name)
                .map((g: any) => g.name);
              allProxiesGroups.push('PROXY');
              allProxiesGroups.push('DIRECT');
              allProxiesGroups.push('♻️自动测速');
              const allProxies = proxies.map((p: any) => p.name);
              return (
                allProxies.includes(proxy) || allProxiesGroups.includes(proxy)
              );
            }),
          };
        })
        .filter((thisGroup: any) => {
          const existKey = (obj: any, key: string) => {
            return obj[key] && obj[key].length > 0;
          };
          if (
            !existKey(thisGroup, 'proxies') &&
            !existKey(thisGroup, 'use') &&
            !existKey(thisGroup, 'filter')
          ) {
            return false;
          }
          return true;
        });
    };
    groups = filtered(groups);
    // groups = filtered(groups);

    let rules = ((await this.ruleProvider.findAll()) || [])
      .map((i) => i.content)
      .filter((j: string) => {
        const arr = j.split(',');
        const target = arr.pop();
        const insideTarget = ['GLOBAL', 'DIRECT', 'REJECT'];

        if (insideTarget.includes(target)) {
          return true;
        }

        const inProxy = proxies.map((i: any) => i.name).includes(target);
        const inGroup = groups.map((i: any) => i.name).includes(target);
        return inProxy || inGroup;
      });
   
    if (!sub.templateId) {
      console.error("订阅没有 template id，不合法")
      return {
        data: '订阅没有 template id，不合法',
        status: 'fail',
      };
    }
    // 从数据库中获取 模板 id
    const {content: template} = await this.templateProvider.getTemplateById(sub.templateId)

  

    // 找urlTest 配置
    const urlTestConfig = await this.configProvider.getByType('urlTestConfig');
    let excludeGroups = [];
    if (isStash) {
      // 找排除的分组
      const templateObj = load(template);
      if (templateObj['exclude-groups']) {
        excludeGroups = templateObj['exclude-groups'];
      }
    }

    const yamlString = generate(proxies, {
      groups,
      rules,
      templateString: template,
      urlTestConfig,
      planes,
      isStash,
      excludeGroups,
    });
    // send yaml
    res.setHeader('Content-Type', 'text/yaml');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=${isStash ? 'stash' : 'clash'}.yaml`,
    );
    res.send(yamlString);
  }
}
