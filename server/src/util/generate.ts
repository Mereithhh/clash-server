import * as yaml from "js-yaml"
import { readFileSync } from "fs";
import { join } from "path";


export interface SubQuery {
  proxyIds: string[];
  withCorp: boolean;
  groupIds: string[];
}

interface ProxyItem {
  name: string;
  type: string;
};
export type GroupType = "url-test" | "fallback" | "selector";
interface GroupItem {
  name: string;
  type: GroupType;
  proxies: string[]
}
export interface GetSubDto {
  proxyId?: string;
  withGroup: boolean;
  withCorp: boolean;
}
export interface GenerateConfig {
  withCorp?: boolean;
  groups?: GroupItem[]
}
export const generate = (proxies: ProxyItem[], config?: GenerateConfig) => {
  const { withCorp = false, groups = [] } = config || {};
  const template = loadTemplate();
  template.proxies = [...template.proxies, ...proxies];
  const baseGroup = getBaseGroup(proxies);
  template.proxyGroups = baseGroup;
  if (groups.length > 0) {
    addExtraGroup(template, groups);
  }
  if (withCorp) {
    addCorp(template);
  }
  return yaml.dump(template);
}
const addCorp = (template: any) => {
  template.proxies.push({
    name: "飞连-自建",
    type: "socks5",
    server: "192.168.5.33",
    port: 1080,
  });
  const corpRules = [
    "IP-CIDR,172.21.0.0/16,飞连-自建",
    "IP-CIDR,172.20.0.0/16,飞连-自建",
    "IP-CIDR,172.20.0.0/24,飞连-自建",
    "IP-CIDR,172.20.0.25/32,飞连-自建",
    "IP-CIDR,10.30.3.22/16,飞连-自建",
    "IP-CIDR,172.16.0.0/16,飞连-自建",
    "IP-CIDR,10.4.0.0/16,飞连-自建",
    "IP-CIDR,10.19.0.0/16,飞连-自建",
    "DOMAIN-SUFFIX,xaminim.com,飞连-自建",
    "DOMAIN,chat-test.mereith.com,飞连-自建",
    "DOMAIN-SUFFIX,inspo.vip,飞连-自建"
  ];
  template.rules = [...corpRules, ...template.rules];
}

const addExtraGroup = (template: any, groups: GroupItem[]) => {
  const extraGroups = groups.map(g => {
    return {
      name: g.name,
      type: g.type,
      proxies: g.proxies
    }
  })
  const oldGroup = template.proxyGroups;
  oldGroup[0].proxies = [...oldGroup[0].proxies[0], ...extraGroups.map(g => g.name), ...oldGroup[0].proxies.slice(1)];
  template.proxyGroups = [...oldGroup, ...extraGroups];
}

const getBaseGroup = (proxies: ProxyItem[]) => {
  return [
    {
      name: "PROXY",
      type: "select",
      proxies: ['自动测速', ...proxies.map(p => p.name)]
    },
    {
      name: "自动测速",
      proxies: proxies.map(p => p.name),
    }
  ]
}


export const loadTemplate = () => {
  const template = readFileSync(join(__dirname, "../template/template.yaml"), "utf-8");
  return yaml.load(template);
}