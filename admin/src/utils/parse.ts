import yaml from "js-yaml"
export const parseLink = (link: string, name: string) => {
  const url = new URL(link);
  const type = url.protocol.replace(":", "");
  const host = url.hostname;
  const port = url.port;
  const searchParams = url.searchParams;
  const mport = searchParams.get("mport");
  const protocol = searchParams.get("protocol");
  const auth = searchParams.get("auth");
  const obfsParam = searchParams.get("obfsParam");
  const peer = searchParams.get("peer");
  const insecure = searchParams.get("insecure");
  const upmbps = searchParams.get("upmbps");
  const downmbps = searchParams.get("downmbps");
  const alpn = searchParams.get("alpn");
  const obj = {
    type,
    host,
    port,
    mport,
    protocol,
    auth,
    obfsParam,
    peer,
    insecure,
    upmbps,
    downmbps,
    alpn,
    name,
  }
  return {
    link,
    clashRule: getClashRule(obj),
  }
}

const getClashRule = (obj: any) => {
  const result: any = {};
  const { type, host, port, mport, protocol, auth, obfsParam, peer, insecure, upmbps, downmbps, alpn, name } = obj;
  result["name"] = name;
  result["type"] = type;
  result["server"] = peer;
  result["ports"] = mport;
  result["auth_str"] = auth;
  result["alpn"] = [alpn];
  result["protocal"] = protocol;
  result["up"] = upmbps;
  result["down"] = downmbps;
  result["sni"] = peer;
  result["skip-cert-verify"] = false;
  result["disable_mtu_discovery"] = true;
  result["fast-open"] = true;
  const yamlStr = yaml.dump(result);
  console.log(yamlStr);
  return yamlStr;

}
const getV2RayNRule = (obj: any) => {

}

export const changeLinkRate = (link: string) => {
  const rate = JSON.parse(localStorage.getItem("rate") || "{}");
  const { upload, download } = rate;
  const url = new URL(link);
  const searchParams = url.searchParams;
  if (upload) {
    searchParams.set("upmbps", upload);
  }
  if (download) {
    searchParams.set("downmbps", download);
  }
  return url.toString();
}

export const changeClashRuleName = (clashRule: string, name: string) => {
  const obj: any = yaml.load(clashRule);
  obj.name = name;
  return yaml.dump(obj);
}