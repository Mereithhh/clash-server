import { Card } from "antd";
import { copyToClipboard } from "../../../utils/copy";

export default function NoteTab() {
  const notes: any = {
    "项目地址": {
      "Hysteria": "https://hysteria.network/zh/docs/optimizations/",
      "八合一脚本": "https://github.com/mack-a/v2ray-agent",
    },
    "内网路由器连接": {
      "家里 op": "http://192.168.5.1/cgi-bin/luci/admin/services/openclash/config-subscribe",
      "家里 控制面板": "http://192.168.5.1:9090/ui/metacubexd/#/proxies",
      "sy op": "http://100.100.0.251/cgi-bin/luci/admin/services/openclash/config-subscribe",
      "sy 控制面板": "http://100.100.0.251:9090/ui/metacubexd/#/proxies",
      "mm op": "http://192.168.26.253/cgi-bin/luci/admin/services/openclash/config-subscribe",
      "mm 控制面板": "http://192.168.26.253:9090/ui/metacubexd/#/proxies",
    },
    "脚本命令": [
      "bash <(curl -fsSL https://git.io/hysteria.sh)",
      `wget -P /root -N --no-check-certificate "https://raw.githubusercontent.com/mack-a/v2ray-agent/master/install.sh" && chmod 700 /root/install.sh && /root/install.sh`,
      "docker run --name socks -d --restart unless-stopped -p 1080:1080 -e PROXY_USER=mereith -e PROXY_PASSWORD=boynextdoor  xkuma/socks5",
      "docker run  --name=speedtest -d --restart unless-stopped -e MODE='standalone'   -p 880:80  adolfintel/speedtest",
      `docker run -d --name looking-glass --restart always --network host wikihostinc/looking-glass-server`,
      `curl https://raw.githubusercontent.com/zhanghanyun/backtrace/main/install.sh -sSf | sh`,
      "curl -L https://gitlab.com/spiritysdx/za/-/raw/main/ecs.sh -o ecs.sh && chmod +x ecs.sh && bash ecs.sh"
    ],
    "clash meta 内核地址": {
      "文档": "https://wiki.metacubex.one/",
      "仓库 Release": "https://github.com/MetaCubeX/mihomo",
      "安卓 Release 地址": "https://github.com/MetaCubeX/ClashMetaForAndroid/releases/tag/Prerelease-alpha"
    },
    "clash verge rev 地址": {
      "仓库 Release": "https://github.com/clash-verge-rev/clash-verge-rev",
      "Windows x64": `${window.location.origin}/clash-verge/Clash.Verge_1.3.0_x64_zh-CN.msi`,
      "MacOS intel": `${window.location.origin}/clash-verge/Clash.Verge_1.3.0_x64.dmg`,
      "MacOS m1": `${window.location.origin}/clash-verge/Clash.Verge_1.3.0_aarch64.dmg`,
    },
    "一些网址": {
      "headscale": "https://net.mereith.com/manager/#/login",
      "DNS 服务": "https://dns.mereith.com",
      "规则大全": "https://github.com/blackmatrix7/ios_rule_script/tree/master/rule/Clash",
      "lookingGlass": "https://github.com/wikihost-opensource/als"
    }
  }
  const onClick = (s: string) => {
    const isUrl = s.startsWith('http')
    if (isUrl) {
      window.open(s, "_blank")
    }
    else {
      copyToClipboard(s)
    }
  }
  return <Card title="Hysteria 备忘">
    {
      Object.keys(notes).map((key) => {
        return <Card.Grid hoverable={false} key={key} style={{ width: '50%' }}>
          <h3>{key}</h3>
          <p>{(() => {
            if (typeof notes[key] === 'string') {
              return <span className="copy-text" onClick={() => onClick(notes[key])}>{notes[key]}</span>
            } else if (notes[key] instanceof Array) {
              return <ul>
                {
                  notes[key].map((s: any, i: any) => {
                    return <li className="copy-text" onClick={() => onClick(s)} key={i}>{s}</li>
                  })
                }</ul>
            }
            else {
              return <ul>
                {
                  Object.keys(notes[key]).map((k) => {
                    return <li className="copy-text" onClick={() => onClick(notes[key][k])} key={k}><a href={notes[key][k]} target="_blank">{k}</a></li>
                  })
                }
              </ul>
            }
          })()}
          </p>
        </Card.Grid>
      })
    }
  </Card>
}