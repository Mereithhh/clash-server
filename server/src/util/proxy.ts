import { load, dump } from 'js-yaml';
export const changeProxyRate = (
  proxy: any,
  upload?: string,
  download?: string,
  delay?: string,
) => {
  let link = proxy.link;
  const clashRule = load(proxy.clashRule);
  if (upload) {
    const url = new URL(link);
    const params = url.searchParams;
    params.set('upmbps', upload);
    link = url.toString();
    clashRule.up = Number(upload);
  }
  if (download) {
    const url = new URL(link);
    const params = url.searchParams;
    params.set('downmbps', download);
    link = url.toString();
    clashRule.down = Number(download);
  }
  if (delay) {
    // const up = Number(upload) + Number(upload) * 0.1;
    const down = Number(download) + Number(download) * 0.1;
    const ms = Number(delay);
    const r_client = Math.ceil(((ms * 2 * down) / 1000) * 1024 * 1024);
    const r_conn = Math.ceil(r_client / 4);
    clashRule.recv_window = r_client;
    clashRule.recv_window_conn = r_conn;
  }
  const p = JSON.parse(JSON.stringify(proxy));
  const p1 = p._doc || p;
  p1.clashRule = dump(clashRule);
  p1.link = link;
  return p1;
};
