import * as yaml from 'js-yaml';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Plane } from 'src/schema/plane.schema';

export type SubType = 'all' | 'custom';
export interface SubQuery {
  subType: SubType;
  proxyIds: string[];
  withCorp: boolean;
  groupIds: string[];
}

export interface ProxyItem {
  name: string;
  type: string;
  [key: string]: unknown;
}

export type GroupType =
  | 'url-test'
  | 'fallback'
  | 'select'
  | 'load-balance'
  | 'relay';

export interface GroupItem {
  name: string;
  type: GroupType;
  proxies: string[];
  strategy?: 'consistent-hashing' | 'round-robin';
  use?: string[];
  filter?: string;
}

export interface ProxyGroupItem extends GroupItem {
  interval?: number;
  tolerance?: number;
}

export interface ClashTemplate {
  proxies: ProxyItem[];
  'proxy-groups': ProxyGroupItem[];
  'proxy-providers'?: Record<string, unknown>;
  rules: string[];
  [key: string]: unknown;
}

export interface CreateCustomSubDto {
  name: string;
  proxyIds: string[];
  groupIds: string[];
  overWriteSpeed: boolean;
  upload?: number;
  download?: number;
  delay?: number;
  planeIds: string[];
  proxyTags: string[];
  templateId: string;
  subType: SubType;
  excludeTags: string[];
}

export interface GetSubDto {
  proxyId?: string;
  withGroup: boolean;
  withCorp: boolean;
  subType: SubType;
}

export interface GenerateConfig {
  groups?: GroupItem[];
  rules: string[];
  templateString: string;
  planes: Plane[];
  urlTestConfig?: {
    interval: number;
    tolerance: number;
  };
  isStash?: boolean;
  excludeGroups?: string[];
  baseGroupName?: string;
  autoTestGroupName?: string;
}

export const generate = (proxies: ProxyItem[], config?: GenerateConfig) => {
  proxies = proxies
    .map((item: Record<string, unknown>) => {
      const doc = item._doc as Record<string, unknown> | undefined;
      if (doc) {
        return { ...doc, _id: undefined };
      } else {
        return { ...item, _id: undefined };
      }
    })
    .filter((item: Record<string, unknown>) => !!item.clashRule)
    .map((item: Record<string, unknown>) => yaml.load(item.clashRule as string) as ProxyItem);

  const {
    groups = [],
    planes = [],
    excludeGroups = [],
    rules,
    templateString,
    urlTestConfig = {
      interval: 180,
      tolerance: 20,
    },
    isStash = false,
    baseGroupName = 'PROXY',
    autoTestGroupName = '♻️自动测速',
  } = config || {};
  const template = (yaml.load(templateString) || {}) as ClashTemplate;
  template.proxies = [...(template.proxies || []), ...proxies];
  const baseGroup = getBaseGroup(proxies, baseGroupName, autoTestGroupName);
  template['proxy-groups'] = [...(template['proxy-groups'] || []), ...baseGroup];
  if (groups.length > 0) {
    addExtraGroup(template, groups, baseGroupName);
  }
  if (rules.length > 0) {
    addExtraRule(template, rules);
  }
  if (planes.length > 0) {
    addExtraPlanes(template, planes, urlTestConfig.interval, autoTestGroupName);
  }
  formatGroupWithInterval(
    template,
    urlTestConfig.interval,
    urlTestConfig.tolerance,
  );
  clearLoopProxyGroup(template, baseGroupName);
  formatProxiesWithStashFormat(template, isStash);
  cleanExcludeGroups(template, excludeGroups);
  fixOrphanRuleTargets(template, baseGroupName);

  return yaml.dump(template);
};

const cleanExcludeGroups = (template: ClashTemplate, excludeGroups: string[]) => {
  template['proxy-groups'] = template['proxy-groups'].filter((group) => {
    return !excludeGroups.includes(group.name);
  });
  template['proxy-groups'] = template['proxy-groups'].map((group) => {
    if (!group.proxies) return group;
    return {
      ...group,
      proxies: group.proxies.filter((p: string) => !excludeGroups.includes(p)),
    };
  });
  template['proxy-groups'] = template['proxy-groups'].filter((group) => {
    return group?.proxies?.length > 0 || group.use;
  });
};

const formatGroupWithInterval = (
  template: ClashTemplate,
  interval: number,
  tolerance: number,
) => {
  template['proxy-groups'] = template['proxy-groups'].map((group) => {
    if (group.type == 'url-test') {
      return { ...group, interval, tolerance };
    } else if (group.type == 'fallback' || group.type == 'load-balance') {
      return { ...group, interval };
    } else {
      return group;
    }
  });
};

const addExtraPlanes = (template: ClashTemplate, planes: Plane[], interval: number, autoTestGroupName: string) => {
  const newProviders = planes.map((p) => {
    return {
      name: p.name,
      type: 'http',
      url: p.link,
      interval: 1800,
      filter: `^(?:(?!官网|订阅).)*$`,
      path: `./proxy-providers/${p.name}.yaml`,
      'health-check': {
        enable: true,
        url: 'http://www.gstatic.com/generate_204',
        interval: interval || 120,
      },
    };
  });
  const autoTestIndex = template['proxy-groups'].findIndex((g) => g.name == autoTestGroupName);
  const obj: Record<string, unknown> = {};
  newProviders.forEach((p) => {
    if (autoTestIndex > -1) {
      template['proxy-groups'][autoTestIndex].use = [
        ...(template['proxy-groups'][autoTestIndex].use || []),
        p.name,
      ];
    }
    const { name: _, ...rest } = p;
    obj[p.name] = rest;
  });
  template['proxy-providers'] = obj;
};

const addExtraRule = (template: ClashTemplate, rules: string[]) => {
  template.rules = [...rules, ...template.rules];
};

const clearLoopProxyGroup = (template: ClashTemplate, baseGroupName: string) => {
  const allProxyGroups = template['proxy-groups'];
  const hasPROXYGroupNames = allProxyGroups
    .filter((g) => g?.proxies?.includes(baseGroupName))
    .map((g) => g.name);
  const PROXYIndex = allProxyGroups.findIndex((g) => g.name == baseGroupName);
  if (PROXYIndex > -1) {
    const newProxies = template['proxy-groups'][PROXYIndex].proxies.filter(
      (p: string) => !hasPROXYGroupNames.includes(p),
    );
    template['proxy-groups'][PROXYIndex] = {
      ...template['proxy-groups'][PROXYIndex],
      proxies: newProxies,
    };
  }
};

const formatProxiesWithStashFormat = (template: ClashTemplate, isStash: boolean) => {
  template.proxies = template.proxies.map((p) => {
    if (isStash) {
      return {
        ...p,
        ports: undefined,
        auth_str: undefined,
        up: undefined,
        down: undefined,
      };
    } else {
      return {
        ...p,
        port: (p as Record<string, unknown>).ports ? undefined : p['port'],
        'auth-str': undefined,
        'up-speed': undefined,
        'down-speed': undefined,
      };
    }
  });
};

const addExtraGroup = (template: ClashTemplate, groups: GroupItem[], baseGroupName: string) => {
  const extraGroups: ProxyGroupItem[] = groups.map((g) => {
    const dto: Partial<ProxyGroupItem> = {};
    for (const [k, v] of Object.entries(g)) {
      if (v instanceof Array) {
        if (v.length > 0) {
          (dto as Record<string, unknown>)[k] = v;
        }
      } else {
        if (v) {
          (dto as Record<string, unknown>)[k] = v;
        }
      }
    }
    return dto as ProxyGroupItem;
  });
  const baseIndex = template['proxy-groups'].findIndex((g) => g.name == baseGroupName);
  if (baseIndex > -1) {
    const baseGroup = template['proxy-groups'][baseIndex];
    baseGroup.proxies = [
      baseGroup.proxies[0],
      ...extraGroups.map((g) => g.name),
      ...baseGroup.proxies.slice(1),
    ];
  }
  template['proxy-groups'] = [...template['proxy-groups'], ...extraGroups];
};

const getBaseGroup = (proxies: ProxyItem[], baseGroupName: string, autoTestGroupName: string): ProxyGroupItem[] => {
  return [
    {
      name: baseGroupName,
      type: 'select',
      proxies: [autoTestGroupName, ...proxies.map((p) => p.name)],
    },
    {
      name: autoTestGroupName,
      type: 'url-test',
      proxies: proxies.map((p) => p.name),
    },
  ];
};

const fixOrphanRuleTargets = (
  template: ClashTemplate,
  baseGroupName: string,
) => {
  const validTargets = new Set<string>([
    'DIRECT',
    'REJECT',
    'GLOBAL',
    baseGroupName,
  ]);
  for (const g of template['proxy-groups'] || []) {
    validTargets.add(g.name);
  }
  for (const p of template.proxies || []) {
    validTargets.add(p.name);
  }
  if (template['proxy-providers']) {
    for (const name of Object.keys(template['proxy-providers'])) {
      validTargets.add(name);
    }
  }
  template.rules = (template.rules || []).map((rule: string) => {
    const parts = rule.split(',');
    if (parts.length < 2) return rule;
    const lastPart = parts[parts.length - 1].trim();
    const targetIndex =
      lastPart === 'no-resolve' ? parts.length - 2 : parts.length - 1;
    const target = parts[targetIndex].trim();
    if (!validTargets.has(target)) {
      parts[targetIndex] = baseGroupName;
    }
    return parts.join(',');
  });
};

export const loadTemplate = () => {
  // 尝试多个可能的路径：
  // 1. 编译后 dist/ 同级（NestJS assets 拷贝）
  // 2. 源码目录（开发模式）
  const candidates = [
    join(__dirname, '..', 'template', 'template.yaml'),
    join(process.cwd(), 'src', 'template', 'template.yaml'),
    join(process.cwd(), 'server', 'src', 'template', 'template.yaml'),
  ];
  for (const p of candidates) {
    try {
      return readFileSync(p, 'utf-8');
    } catch {
      // try next
    }
  }
  throw new Error(
    'template.yaml not found, searched: ' + candidates.join(', '),
  );
};
