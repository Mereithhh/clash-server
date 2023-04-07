import { Card } from "antd";
import { copyToClipboard } from "../../../utils/copy";

export default function NoteTab() {
  const notes: any = {
    "Hysteria 项目地址": "https://hysteria.network/zh/docs/optimizations/",
    "HI_Hysteria 项目地址": "https://github.com/emptysuns/Hi_Hysteria",
    "脚本命令": [
      "bash <(curl -fsSL https://git.io/hysteria.sh)",
      "docker run --name socks -d --restart unless-stopped -p 1080:1080 -e PROXY_USER=mereith -e PROXY_PASSWORD=boynextdoor  xkuma/socks5",
      "docker run  --name=speedtest -d --restart unless-stopped -e MODE='standalone'   -p 880:80  adolfintel/speedtest"
    ],
    "clash meta 内核地址": {
      "仓库 Release": "https://github.com/MetaCubeX/Clash.Meta/releases",
      "Windows x64": `${window.location.origin}/clash-meta/clash.meta-windows-amd64-v1.14.3.zip`,
      "Windows arm64": `${window.location.origin}/clash-meta/clash.meta-windows-ard64-v1.14.3.zip`,
      "Linux x64": `${window.location.origin}/clash-meta/clash.meta-linux-amd64-v1.14.3.gz`,
      "Linux arm64": `${window.location.origin}/clash-meta/clash.meta-linux-arm64-v1.14.3.gz`,
      "MacOS intel": `${window.location.origin}/clash-meta/clash.meta-darwin-amd64-v1.14.3.gz`,
      "MacOS m1": `${window.location.origin}/clash-meta/clash.meta-darwin-arm64-v1.14.3.gz`,
    },
    "clash verge 地址": {
      "仓库 Release": "https://github.com/zzzgydi/clash-verge/releases",
      "Windows x64": `${window.location.origin}/clash-verge/Clash.Verge_1.3.0_x64_zh-CN.msi`,
      "MacOS intel": `${window.location.origin}/clash-verge/Clash.Verge_1.3.0_x64.dmg`,
      "MacOS m1": `${window.location.origin}/clash-verge/Clash.Verge_1.3.0_aarch64.dmg`,
    },
    "一些网址": {
      "NetMaker": "https://dashboard.netmaker.mereith.com",
      "DNS 服务": "https://dns.mereith.com",
      "规则大全": "https://github.com/blackmatrix7/ios_rule_script/tree/master/rule/Clash"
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