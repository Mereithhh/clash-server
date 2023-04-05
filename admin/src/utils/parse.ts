import yaml from "js-yaml"
export const getServerHost = (link: string) => {
  const url = new URL(link);
  const searchParams = url.searchParams;
  const peer = searchParams.get("peer");
  return peer;
}
export const parseLink = (link: string, name: string, upload: number, download: number, delay: number) => {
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
  const upmbps = Number(searchParams.get("upmbps"));
  const downmbps = Number(searchParams.get("downmbps"));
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
    upload,
    download,
    delay,
  }
  return {
    link,
    clashRule: getClashRule(obj),
  }
}

const getClashRule = (obj: any) => {
  const result: any = {};
  const { type, host, port, mport, protocol, auth, obfsParam, peer, insecure, upmbps, downmbps, alpn, name, upload, download, delay } = obj;
  result["name"] = name;
  result["type"] = type;
  result["server"] = peer;
  result["ports"] = mport;
  result["auth_str"] = auth;
  result["alpn"] = [alpn];
  result["protocal"] = protocol;
  result["up"] = upload;
  result["down"] = download;
  result["sni"] = peer;
  result["skip-cert-verify"] = false;
  result["disable_mtu_discovery"] = true;
  result["fast-open"] = true;
  const { recv_window, recv_window_conn } = calculateConnInfo(upload, download, delay);
  result['recv_window'] = recv_window;
  result['recv_window_conn'] = recv_window_conn;
  const yamlStr = yaml.dump(result);
  return yamlStr;

}

const calculateConnInfo = (upload: number, download: number, delay: number) => {
  const down = Number(download) + Number(download) * 0.1;
  const ms = Number(delay);
  const r_client = Math.ceil(ms * 2 * down / 1000 * 1024 * 1024);
  const r_conn = Math.ceil(r_client / 4)
  return {
    recv_window: r_client,
    recv_window_conn: r_conn,
  }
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

export const formatClashRule = (clashRule: string) => {
  const lineArr = clashRule.split("\n").map((item: string, index: number) => {
    if (index == 0) {
      return item.trim();
    } else {
      return item;
    }
  })
  const arr = [];
  for (const line of lineArr) {
    if (line.startsWith("-")) {
      arr.push(line.replace(/^-\s+/, ""));
    } else {
      arr.push(line)
    }
  }
  console.log(arr.join("\n"))
  return arr.join("\n");
}