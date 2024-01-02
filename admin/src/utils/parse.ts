import yaml from "js-yaml";
export const getServerHost = (link: string) => {
  try {
    const url = new URL(link);
    const searchParams = url.searchParams;
    const peer = searchParams.get("peer");
    return peer;
  } catch (err) {
    return null;
  }
};
export const parseLink = (
  link: string,
  name: string,
  upload: number,
  download: number,
  delay: number
) => {
  const url = new URL(link);
  const type = url.protocol.replace(":", "");
  const host = url.pathname.replace("//", "");
  const hostname = host.split(":").shift();
  const port = loadRate(host.split(":").pop());
  const searchParams = url.searchParams;
  const mport = searchParams.get("mport");
  const protocol = searchParams.get("protocol");
  const auth = searchParams.get("auth");
  const obfsParam = searchParams.get("obfsParam");
  const peer = searchParams.get("peer");
  const insecure = searchParams.get("insecure");
  const upmbps = loadRate(searchParams.get("upmbps"));
  const downmbps = loadRate(searchParams.get("downmbps"));
  const alpn = searchParams.get("alpn");
  const obj = {
    type,
    host,
    port,
    mport,
    protocol,
    auth,
    obfsParam,
    hostname,
    peer,
    insecure,
    upmbps,
    downmbps,
    alpn,
    name,
    upload: Math.ceil(upload * 1.1),
    download: Math.ceil(download * 1.1),
    delay,
  };
  searchParams.set("upmbps", String(Math.ceil(upload * 1.1)));
  searchParams.set("downmbps", String(Math.ceil(download * 1.1)));
  // 设置hash为名字
  url.hash = name;
  return {
    link: url.toString(),
    clashRule: getClashRule(obj),
  };
};

const formatLink = (link: string) => {};

const getClashRule = (obj: any) => {
  const result: any = {};
  const {
    type,
    host,
    port,
    mport,
    protocol,
    hostname,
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
  } = obj;
  result["name"] = name;
  result["type"] = type;
  result["server"] = peer;
  if (mport) {
    result["ports"] = mport;
  }

  if (port) {
    result["port"] = port;
  }

  if (obfsParam) {
    result["obfs"] = obfsParam;
  }
  if (auth) {
    result["auth_str"] = auth;
    result["auth-str"] = auth;
  }
  result["alpn"] = [alpn];
  result["protocal"] = protocol;
  result["up"] = upload;
  result["up-speed"] = upload;
  result["down"] = download;
  result["down-speed"] = download;
  result["sni"] = peer;
  result["skip-cert-verify"] = false;
  result["disable_mtu_discovery"] = true;
  result["fast-open"] = true;
  const { recv_window, recv_window_conn } = calculateConnInfo(
    upload,
    download,
    delay
  );
  result["recv_window_conn"] = recv_window_conn;
  result["recv_window"] = recv_window;
  const yamlStr = yaml.dump(result);
  return yamlStr;
};

const calculateConnInfo = (upload: number, download: number, delay: number) => {
  const down = loadRate(download);
  const ms = loadRate(delay);
  const r_client = Math.ceil(((ms * 2 * down) / 1000) * 1024 * 1024);
  const r_conn = Math.ceil(r_client / 4);
  return {
    recv_window: r_client,
    recv_window_conn: r_conn,
  };
};
const getV2RayNRule = (obj: any) => {};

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
};

export const changeClashRuleName = (clashRule: string, name: string) => {
  const obj: any = yaml.load(clashRule);
  obj.name = name;
  return yaml.dump(obj);
};

export const formatClashRule = (clashRule: string) => {
  const lineArr = clashRule.split("\n").map((item: string, index: number) => {
    if (index == 0) {
      return item.trim();
    } else {
      return item;
    }
  });
  const arr = [];
  for (const line of lineArr) {
    if (line.startsWith("-")) {
      arr.push(line.replace(/^-\s+/, ""));
    } else {
      arr.push(line);
    }
  }
  console.log(arr.join("\n"));
  return arr.join("\n");
};

const loadRate = (str: string | undefined | number | null) => {
  if (!str) return 0;
  if (typeof str == "number") return str;
  return Number(str?.toLowerCase().replace("mbps", "").trim());
};
