import { load, dump } from 'js-yaml';
export const changeProxyRate = (
  proxy: any,
  upload?: string,
  download?: string,
  delay?: string,
) => {
  // console.log(delay ? 'delay' : 'no delay');
  let link = proxy.link;
  const clashRule = load(proxy.clashRule);
  if (upload) {
    if (link) {
      const url = new URL(link);
      const params = url.searchParams;
      params.set('upmbps', upload + ' mbps');
      link = url.toString();
    }
    clashRule.up = loadRate(upload) + ' mbps';
  }
  if (download) {
    if (link) {
      const url = new URL(link);
      const params = url.searchParams;
      params.set('downmbps', download + ' mbps');
      link = url.toString();
    }
    clashRule.down = loadRate(download) + ' mbps';
  }
  // if (delay) {
  //   // const up = Number(upload) + Number(upload) * 0.1;
  //   const down = loadRate(download) + loadRate(download) * 0.1;
  //   const ms = loadRate(delay);
  //   const r_client = Math.ceil(((ms * 2 * down) / 1000) * 1024 * 1024);
  //   const r_conn = Math.ceil(r_client / 4);
  //   clashRule.recv_window = r_client;
  //   clashRule.recv_window_conn = r_conn;
  // }
  const p = JSON.parse(JSON.stringify(proxy));
  const p1 = p._doc || p;
  p1.clashRule = dump(clashRule);
  if (link) {
    p1.link = link;
  }
  return p1;
};

const loadRate = (str: string | undefined | number | null) => {
  if (!str) return 0;
  if (typeof str == 'number') return str;
  return Number(str?.toLowerCase().replace('mbps', '').trim());
};
