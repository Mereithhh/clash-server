import { Injectable } from '@nestjs/common';
import { load } from 'js-yaml';
import { ConfigProvider } from 'src/provider/config.provider';
import { GroupProvider } from 'src/provider/group.provider';
import { NodeProvider } from 'src/provider/node.provider';
import { PlaneProvider } from 'src/provider/plane.provider';
import { RuleProvider } from 'src/provider/rule.provider';
import { SubProvider } from 'src/provider/sub.provider';
import { TemplateProvider } from 'src/provider/template.provider';
import { Group } from 'src/schema/group.schema';
import { GroupItem, generate } from 'src/util/generate';
import { changeProxyRate } from 'src/util/proxy';
import { removeDoc } from 'src/util/wash';

export interface GenerateSubParams {
  path: string;
  upload?: string;
  download?: string;
  delay?: string;
  isStash: boolean;
}

export interface GenerateSubResult {
  success: boolean;
  yamlString?: string;
  error?: string;
}

@Injectable()
export class SubGenerationService {
  constructor(
    private readonly nodeProvider: NodeProvider,
    private readonly groupProvider: GroupProvider,
    private readonly subProvider: SubProvider,
    private readonly ruleProvider: RuleProvider,
    private readonly templateProvider: TemplateProvider,
    private readonly configProvider: ConfigProvider,
    private readonly planeProvider: PlaneProvider,
  ) {}

  async generateSubscription(
    params: GenerateSubParams,
  ): Promise<GenerateSubResult> {
    const { path, isStash } = params;
    let { upload, download, delay } = params;

    const sub = await this.subProvider.getSubByPath(path);
    if (!sub) {
      return { success: false, error: 'not found' };
    }

    if (!sub.templateId) {
      console.error('订阅没有 template id，不合法');
      return { success: false, error: '订阅没有 template id，不合法' };
    }

    const subType = sub.subType;
    if (!upload || !download || !delay) {
      if (sub.overWriteSpeed) {
        upload = sub.upload.toString();
        download = sub.download.toString();
        delay = sub.delay.toString();
      }
    }

    // 从数据库中获取模板
    const templateRecord = await this.templateProvider.getTemplateById(
      sub.templateId,
    );
    const templateContent = templateRecord.content;
    const baseGroupName = templateRecord.baseGroupName || 'PROXY';
    const autoTestGroupName = templateRecord.autoTestGroupName || '♻️自动测速';
    const defaultArr = [baseGroupName, 'DIRECT', autoTestGroupName];

    // 获取并过滤代理节点
    const allProxies = (await this.nodeProvider.findAll(true))
      .map((i: any) => changeProxyRate(i, upload, download, delay))
      .filter((i: any) => Boolean(i.clashRule));

    const proxies = this.filterProxies(allProxies, sub);
    console.log(
      'proxies',
      proxies.map((p: any) => p.name),
    );

    // 获取并过滤分组
    const allGroups = await this.groupProvider.findAll();
    let groupsRaw = this.filterGroups(allGroups, sub, proxies, defaultArr);

    // 获取并过滤机场
    let planes = removeDoc(await this.planeProvider.findAll());
    if (subType == 'custom') {
      console.table({
        事件: '订阅被下载',
        时间: new Date().toLocaleString(),
        订阅名: sub.name,
      });
      planes = planes.filter((plane: any) => {
        return sub.planeIds?.includes(plane._id);
      });
    }

    // 解析分组：ID → 名称映射
    let groups = this.resolveGroups(groupsRaw, proxies, allProxies, planes, defaultArr);

    // 过滤死引用
    groups = this.filterOrphanGroups(groups, proxies, baseGroupName, autoTestGroupName);

    // 过滤规则
    const rules = await this.filterRules(proxies, groups);

    // 找 urlTest 配置
    const urlTestConfig = await this.configProvider.getByType('urlTestConfig');
    let excludeGroups: string[] = [];
    if (isStash) {
      const templateObj: any = load(templateContent);
      if (templateObj['exclude-groups']) {
        excludeGroups = templateObj['exclude-groups'];
      }
    }

    const yamlString = generate(proxies, {
      groups,
      rules,
      templateString: templateContent,
      urlTestConfig,
      planes,
      isStash,
      excludeGroups,
      baseGroupName,
      autoTestGroupName,
    });

    return { success: true, yamlString };
  }

  private filterProxies(allProxies: any[], sub: any): any[] {
    const subType = sub.subType;
    if (subType == 'custom') {
      return allProxies.filter((item: any) => {
        let tagPass = false;
        if (item.tags?.length && sub.proxyTags?.length) {
          tagPass = item.tags.some((tag: string) =>
            sub.proxyTags?.includes(tag),
          );
        }
        tagPass = tagPass || sub.proxyIds.includes(item._id);
        if (sub.excludeTags?.length) {
          if (sub.excludeTags.some((tag: string) => item.tags?.includes(tag))) {
            return false;
          }
        }
        return tagPass;
      });
    } else if (subType == 'all') {
      if (sub.excludeTags?.length) {
        return allProxies.filter(
          (item: any) =>
            !sub.excludeTags.some((tag: string) => item.tags?.includes(tag)),
        );
      } else {
        return allProxies;
      }
    }
    return [];
  }

  private filterGroups(
    allGroups: Group[],
    sub: any,
    proxies: any[],
    defaultArr: string[],
  ): Group[] {
    const subType = sub.subType;
    let groupsRaw: Group[] = [];

    if (subType == 'custom') {
      groupsRaw = allGroups;
    } else if (subType == 'all') {
      groupsRaw = allGroups;
    }

    if (subType == 'custom') {
      groupsRaw = groupsRaw
        .map((group: any) => {
          const newGroup = {
            ...(group._doc || group),
            proxies: group.proxies.filter((proxyId: string) => {
              const inProxies = proxies
                .map((p: any) => p._id.toString())
                .includes(proxyId);
              const inGroups = groupsRaw
                .map((g: any) => g._id.toString())
                .includes(proxyId);
              const inDefault = defaultArr.includes(proxyId);
              return inProxies || inGroups || inDefault;
            }),
          };
          return newGroup;
        })
        .filter((group: any) => {
          return !!group.proxies;
        });
    }

    return groupsRaw;
  }

  private resolveGroups(
    groupsRaw: Group[],
    proxies: any[],
    allProxies: any[],
    planes: any[],
    defaultArr: string[],
  ): GroupItem[] {
    const groups: GroupItem[] = [];

    for (const each of groupsRaw) {
      const isTagOk = (tags: string[], proxyTags: string[]) => {
        if (!tags || !tags.length) return false;
        if (!proxyTags || !proxyTags.length) return false;
        for (const tag of tags) {
          if (proxyTags.includes(tag)) return true;
        }
        return false;
      };

      const proxyNameFromTags = allProxies
        .filter((item: any) => isTagOk(each?.tags, item?.tags))
        .filter((p: any) =>
          proxies?.map((pp: any) => pp.name)?.includes(p.name),
        )
        .map((p: any) => (p._doc ? p._doc.name : p.name));

      const proxyNameFromProxy = allProxies
        .filter((item: any) =>
          each.proxies.includes(item._id.toString()),
        )
        .map((p: any) => (p._doc ? p._doc.name : p.name));

      const proxyNamesFromGroup = groupsRaw
        .filter((item: any) =>
          each.proxies.includes(item._id.toString()),
        )
        .map((g: any) => (g._doc ? g._doc.name : g.name));

      const defaultProxies = each.proxies.filter((p: string) =>
        defaultArr.includes(p),
      );

      const group: GroupItem = {
        name: each.name,
        type: each.type,
        proxies: [
          ...defaultProxies,
          ...proxyNamesFromGroup,
          ...proxyNameFromProxy,
          ...proxyNameFromTags,
        ],
      };

      if (each.use && each.use.length > 0) {
        group.use = each.use
          .map((id: string) => {
            const plane = planes.find((p: any) => p._id == id);
            if (plane) return plane.name;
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
      if (group.proxies.length > 0 || group.use?.length > 0) {
        groups.push(group);
      }
    }

    return groups;
  }

  private filterOrphanGroups(
    groups: GroupItem[],
    proxies: any[],
    baseGroupName: string,
    autoTestGroupName: string,
  ): GroupItem[] {
    return groups
      .map((thisGroup: any) => {
        return {
          ...thisGroup,
          proxies: thisGroup.proxies.filter((proxy: string) => {
            const allProxiesGroups = groups
              .filter((g: any) => g.name != baseGroupName)
              .filter((g: any) => g.name != thisGroup.name)
              .map((g: any) => g.name);
            allProxiesGroups.push(baseGroupName);
            allProxiesGroups.push('DIRECT');
            allProxiesGroups.push(autoTestGroupName);
            const allProxyNames = proxies.map((p: any) => p.name);
            return (
              allProxyNames.includes(proxy) ||
              allProxiesGroups.includes(proxy)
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
  }

  private async filterRules(
    proxies: any[],
    groups: GroupItem[],
  ): Promise<string[]> {
    return ((await this.ruleProvider.findAll()) || [])
      .map((i: any) => i.content)
      .filter((j: string) => {
        const arr = j.split(',');
        const target = arr.pop();
        const insideTarget = ['GLOBAL', 'DIRECT', 'REJECT'];

        if (insideTarget.includes(target)) return true;

        const inProxy = proxies.map((i: any) => i.name).includes(target);
        const inGroup = groups.map((i: any) => i.name).includes(target);
        return inProxy || inGroup;
      });
  }
}
