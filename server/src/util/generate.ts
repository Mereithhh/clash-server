import * as yaml from 'js-yaml';
import { Plane } from 'src/schema/plane.schema';

export type SubType = 'all' | 'custom';
export interface SubQuery {
  subType: SubType;
  proxyIds: string[];
  withCorp: boolean;
  groupIds: string[];
}

interface ProxyItem {
  name: string;
  type: string;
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
}
export const generate = (proxies: ProxyItem[], config?: GenerateConfig) => {
  proxies = proxies
    .map((item: any) => {
      if (item._doc) {
        return { ...item._doc, _id: undefined };
      } else {
        return { ...item, _id: undefined };
      }
    })
    .filter((item: any) => !!item.clashRule)
    .map((item) => yaml.load(item.clashRule));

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
  } = config || {};
  const template = yaml.load(templateString);
  template.proxies = [...template.proxies, ...proxies];
  const baseGroup = getBaseGroup(proxies);
  template['proxy-groups'] = [...template['proxy-groups'], ...baseGroup];
  if (groups.length > 0) {
    addExtraGroup(template, groups);
  }
  if (rules.length > 0) {
    addExtraRule(template, rules);
  }
  if (planes.length > 0) {
    addExtraPlanes(template, planes, urlTestConfig.interval);
  }
  formatGroupWithInterval(
    template,
    urlTestConfig.interval,
    urlTestConfig.tolerance,
  );
  clearLoopProxyGroup(template);
  formatProxiesWithStashFormat(template, isStash);
  cleanExcludeGroups(template, excludeGroups);
  // cleanNotExistProxyInGroup(template);

  return yaml.dump(template);
};

// const cleanNotExistProxyInGroup = (template: any) => {
//   const proxies = template.proxies.map((p: any) => p.name);
//   const groups = template['proxy-groups'].map((g) => g.name);
//   template['proxy-groups'] = template['proxy-groups'].map((group: any) => {
//     // console.log('group', group, groups, proxies);
//     const proxiesNew = group.proxies?.filter(
//       (p: string) => proxies.includes(p) || groups.includes(p),
//     );
//     return {
//       ...group,
//       proxies: proxiesNew,
//     };
//   });
//   template['proxy-groups'] = template['proxy-groups'].filter((group: any) => {
//     return group.proxies?.length > 0 || group.use?.length > 0;
//   });
//   const newGroupNames = template['proxy-groups'].map((g: any) => g.name);
//   template['proxies'] = template['proxies'].filter((p: any) => {
//     return (
//       newGroupNames.includes(p.name) ||
//       p.name == 'PROXY' ||
//       p.name == '♻️自动测速' ||
//       p.name == 'DIRECT' ||
//       p.name == 'REJECT' ||
//       p.name == 'GLOBAL'
//     );
//   });
// };

const cleanExcludeGroups = (template: any, excludeGroups: string[]) => {
  template['proxy-groups'] = template['proxy-groups'].filter((group: any) => {
    return !excludeGroups.includes(group.name);
  });
  // 剩下的分组，如果里面的 proxies 里面有也不行
  template['proxy-groups'] = template['proxy-groups'].map((group: any) => {
    if (!group.proxies) return group;
    return {
      ...group,
      proxies: group.proxies.filter((p: string) => !excludeGroups.includes(p)),
    };
  });
  // 如果一个分组，proxies 是空的，也没有 use 字段，就删了
  template['proxy-groups'] = template['proxy-groups'].filter((group: any) => {
    return group?.proxies?.length > 0 || group.use;
  });
};

const formatGroupWithInterval = (
  template: any,
  interval: number,
  tolerance: number,
) => {
  template['proxy-groups'] = template['proxy-groups'].map((group: any) => {
    if (group.type == 'url-test') {
      return {
        ...group,
        interval,
        tolerance,
      };
    } else if (group.type == 'fallback') {
      return {
        ...group,
        interval,
      };
    } else if (group.type == 'load-balance') {
      return {
        ...group,
        interval,
      };
    } else {
      return group;
    }
  });
};

const addExtraPlanes = (template: any, planes: Plane[], interval: number) => {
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
  const obj: any = {};
  newProviders.forEach((p) => {
    // 给自动测速组增加机场的这个
    template['proxy-groups'][1].use = [
      ...(template['proxy-groups'][1].use || []),
      p.name,
    ];
    obj[p.name] = p;
    delete obj[p.name].name;
  });
  template['proxy-providers'] = obj;
};

const addExtraRule = (template: any, rules: string[]) => {
  template.rules = [...rules, ...template.rules];
};

const clearLoopProxyGroup = (template: any) => {
  const allProxyGroups = template['proxy-groups'];
  const hasPROXYGroupNames = allProxyGroups
    .filter((g: any) => g?.proxies?.includes('PROXY'))
    .map((g: any) => g.name);
  const PROXYIndex = allProxyGroups.findIndex((g: any) => g.name == 'PROXY');
  if (PROXYIndex > -1) {
    const newProxies = template['proxy-groups'][PROXYIndex].proxies.filter(
      (p) => !hasPROXYGroupNames.includes(p),
    );
    template['proxy-groups'][PROXYIndex] = {
      ...template['proxy-groups'][PROXYIndex],
      proxies: newProxies,
    };
  }
};

const formatProxiesWithStashFormat = (template: any, isStash: boolean) => {
  template.proxies = template.proxies.map((p) => {
    if (isStash) {
      const newP = {
        ...p,
        ports: undefined,
        auth_str: undefined,
        up: undefined,
        down: undefined,
      };
      // delete p.ports
      // delete p['auth_str']
      // delete p.up
      // delete p.down
      return newP;
    } else {
      const newP = {
        ...p,
        port: p.ports ? undefined : p.port,
        'auth-str': undefined,
        'up-speed': undefined,
        'down-speed': undefined,
      };
      return newP;
    }
  });
};
const addCorp = (template: any) => {
  template.proxies.push({
    name: '飞连-自建',
    type: 'socks5',
    server: '192.168.5.33',
    port: 1080,
  });
  const corpRules = [
    'IP-CIDR,172.21.0.0/16,飞连-自建',
    'IP-CIDR,172.20.0.0/16,飞连-自建',
    'IP-CIDR,172.20.0.0/24,飞连-自建',
    'IP-CIDR,172.20.0.25/32,飞连-自建',
    'IP-CIDR,10.30.3.22/16,飞连-自建',
    'IP-CIDR,172.16.0.0/16,飞连-自建',
    'IP-CIDR,10.4.0.0/16,飞连-自建',
    'IP-CIDR,10.19.0.0/16,飞连-自建',
    'DOMAIN-SUFFIX,xaminim.com,飞连-自建',
    'DOMAIN,chat-test.mereith.com,飞连-自建',
    'DOMAIN-SUFFIX,inspo.vip,飞连-自建',
  ];
  template.rules = [...corpRules, ...template.rules];
};

const addExtraGroup = (template: any, groups: GroupItem[]) => {
  const extraGroups = groups.map((g) => {
    const dto: any = {};
    for (const [k, v] of Object.entries(g)) {
      // console.log(g, k, v)
      if (v instanceof Array) {
        if (v.length > 0) {
          dto[k] = v;
        }
      } else {
        if (v) {
          dto[k] = v;
        }
      }
    }
    return dto;
  });
  const oldGroup = template['proxy-groups'];
  oldGroup[0].proxies = [
    oldGroup[0].proxies[0],
    ...extraGroups.map((g) => g.name),
    ...oldGroup[0].proxies.slice(1),
  ];
  template['proxy-groups'] = [...oldGroup, ...extraGroups];
};

const getBaseGroup = (proxies: ProxyItem[]) => {
  return [
    {
      name: 'PROXY',
      type: 'select',
      proxies: ['♻️自动测速', ...proxies.map((p) => p.name)],
    },
    {
      name: '♻️自动测速',
      type: 'url-test',
      proxies: proxies.map((p) => p.name),
    },
  ];
};

export const loadHomeTemplate = () => {
  return {
    'mixed-port': 7890,
    'allow-lan': true,
    mode: 'rule',
    'log-level': 'info',
    ipv6: true,
    dns: {
      enable: true,
      listen: '0.0.0.0:53',
      ipv6: true,
      'default-nameserver': ['114.114.114.114', '223.5.5.5'],
      'enhanced-mode': 'redir-host',
      nameserver: [
        'https://dns.alidns.com/dns-query',
        'https://223.5.5.5/dns-query',
      ],
      fallback: ['114.114.114.114', '223.5.5.5'],
    },
    proxies: [
      {
        name: '飞连-自建',
        type: 'socks5',
        server: '192.168.5.33',
        port: 1080,
      },
    ],
    'proxy-groups': [],
    'rule-providers': {
      reject: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/reject.txt',
        path: './ruleset/reject.yaml',
        interval: 86400,
      },
      icloud: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/icloud.txt',
        path: './ruleset/icloud.yaml',
        interval: 86400,
      },
      apple: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/apple.txt',
        path: './ruleset/apple.yaml',
        interval: 86400,
      },
      google: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/google.txt',
        path: './ruleset/google.yaml',
        interval: 86400,
      },
      proxy: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/proxy.txt',
        path: './ruleset/proxy.yaml',
        interval: 86400,
      },
      direct: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/direct.txt',
        path: './ruleset/direct.yaml',
        interval: 86400,
      },
      private: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/private.txt',
        path: './ruleset/private.yaml',
        interval: 86400,
      },
      gfw: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/gfw.txt',
        path: './ruleset/gfw.yaml',
        interval: 86400,
      },
      greatfire: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/greatfire.txt',
        path: './ruleset/greatfire.yaml',
        interval: 86400,
      },
      'tld-not-cn': {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/tld-not-cn.txt',
        path: './ruleset/tld-not-cn.yaml',
        interval: 86400,
      },
      telegramcidr: {
        type: 'http',
        behavior: 'ipcidr',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/telegramcidr.txt',
        path: './ruleset/telegramcidr.yaml',
        interval: 86400,
      },
      cncidr: {
        type: 'http',
        behavior: 'ipcidr',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/cncidr.txt',
        path: './ruleset/cncidr.yaml',
        interval: 86400,
      },
      lancidr: {
        type: 'http',
        behavior: 'ipcidr',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/lancidr.txt',
        path: './ruleset/lancidr.yaml',
        interval: 86400,
      },
      applications: {
        type: 'http',
        behavior: 'classical',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/applications.txt',
        path: './ruleset/applications.yaml',
        interval: 86400,
      },
    },
    rules: [
      'IP-CIDR,172.21.0.0/16,飞连-自建',
      'IP-CIDR,172.20.0.0/16,飞连-自建',
      'IP-CIDR,172.20.0.0/24,飞连-自建',
      'IP-CIDR,172.20.0.25/32,飞连-自建',
      'IP-CIDR,10.30.3.22/16,飞连-自建',
      'IP-CIDR,172.16.0.0/16,飞连-自建',
      'IP-CIDR,10.4.0.0/16,飞连-自建',
      'IP-CIDR,10.19.0.0/16,飞连-自建',
      'DOMAIN-SUFFIX,xaminim.com,飞连-自建',
      'DOMAIN,chat-test.mereith.com,飞连-自建',
      'DOMAIN-SUFFIX,inspo.vip,飞连-自建',
      'RULE-SET,applications,DIRECT',
      'DOMAIN,clash.razord.top,DIRECT',
      'DOMAIN,yacd.haishan.me,DIRECT',
      'DOMAIN,services.googleapis.cn,PROXY',
      'RULE-SET,private,DIRECT',
      'RULE-SET,reject,REJECT',
      'RULE-SET,icloud,DIRECT',
      'RULE-SET,apple,DIRECT',
      'RULE-SET,google,DIRECT',
      'RULE-SET,proxy,PROXY',
      'RULE-SET,direct,DIRECT',
      'RULE-SET,lancidr,DIRECT',
      'RULE-SET,cncidr,DIRECT',
      'RULE-SET,telegramcidr,PROXY',
      'GEOIP,LAN,DIRECT',
      'GEOIP,CN,DIRECT',
      'MATCH,PROXY',
    ],
  };
};
export const loadTemplate = () => {
  return {
    'mixed-port': 7890,
    'allow-lan': true,
    mode: 'rule',
    'log-level': 'info',
    ipv6: true,
    dns: {
      enable: true,
      listen: '0.0.0.0:53',
      ipv6: true,
      'default-nameserver': ['114.114.114.114', '223.5.5.5'],
      'enhanced-mode': 'redir-host',
      nameserver: [
        'https://dns.alidns.com/dns-query',
        'https://223.5.5.5/dns-query',
      ],
      fallback: ['114.114.114.114', '223.5.5.5'],
    },
    proxies: [],
    'proxy-groups': [],
    'rule-providers': {
      reject: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/reject.txt',
        path: './ruleset/reject.yaml',
        interval: 86400,
      },
      icloud: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/icloud.txt',
        path: './ruleset/icloud.yaml',
        interval: 86400,
      },
      apple: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/apple.txt',
        path: './ruleset/apple.yaml',
        interval: 86400,
      },
      google: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/google.txt',
        path: './ruleset/google.yaml',
        interval: 86400,
      },
      proxy: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/proxy.txt',
        path: './ruleset/proxy.yaml',
        interval: 86400,
      },
      direct: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/direct.txt',
        path: './ruleset/direct.yaml',
        interval: 86400,
      },
      private: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/private.txt',
        path: './ruleset/private.yaml',
        interval: 86400,
      },
      gfw: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/gfw.txt',
        path: './ruleset/gfw.yaml',
        interval: 86400,
      },
      greatfire: {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/greatfire.txt',
        path: './ruleset/greatfire.yaml',
        interval: 86400,
      },
      'tld-not-cn': {
        type: 'http',
        behavior: 'domain',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/tld-not-cn.txt',
        path: './ruleset/tld-not-cn.yaml',
        interval: 86400,
      },
      telegramcidr: {
        type: 'http',
        behavior: 'ipcidr',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/telegramcidr.txt',
        path: './ruleset/telegramcidr.yaml',
        interval: 86400,
      },
      cncidr: {
        type: 'http',
        behavior: 'ipcidr',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/cncidr.txt',
        path: './ruleset/cncidr.yaml',
        interval: 86400,
      },
      lancidr: {
        type: 'http',
        behavior: 'ipcidr',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/lancidr.txt',
        path: './ruleset/lancidr.yaml',
        interval: 86400,
      },
      applications: {
        type: 'http',
        behavior: 'classical',
        url: 'https://ghproxy.com/https://raw.githubusercontent.com/Loyalsoldier/clash-rules/release/applications.txt',
        path: './ruleset/applications.yaml',
        interval: 86400,
      },
    },
    rules: [
      'RULE-SET,applications,DIRECT',
      'DOMAIN-SUFFIX,glm.ai,DIRECT',
      'DOMAIN,clash.razord.top,DIRECT',
      'DOMAIN,yacd.haishan.me,DIRECT',
      'DOMAIN,services.googleapis.cn,PROXY',
      'RULE-SET,private,DIRECT',
      'RULE-SET,reject,REJECT',
      'RULE-SET,icloud,DIRECT',
      'RULE-SET,apple,DIRECT',
      'RULE-SET,google,DIRECT',
      'RULE-SET,proxy,PROXY',
      'RULE-SET,direct,DIRECT',
      'RULE-SET,lancidr,DIRECT',
      'RULE-SET,cncidr,DIRECT',
      'RULE-SET,telegramcidr,PROXY',
      'GEOIP,LAN,DIRECT',
      'GEOIP,CN,DIRECT',
      'MATCH,PROXY',
    ],
  };
};
