import { load } from "js-yaml"
export const revertByClashString = (clashString: string) => {
  const obj: any = load(clashString);
  const { down, recv_window, up } = obj;
  const ms = Number(recv_window * 1000 / 2 / down / 1024 / 1024).toFixed(1)
  const delay = ms;
  const upload = Math.ceil(up / 1.1);
  const download = Math.ceil(down / 1.1)
  return {
    delay, upload, download
  }
}