import { PageContainer } from "@ant-design/pro-components";
import { useState } from "react";
import ProxyTab from "./tabs/proxies";
import GroupTab from "./tabs/groups";
import NoteTab from "./tabs/note";
import { Space, Button, message, Modal } from "antd";
import { QRCodeModal } from "./qrcodeModal";
import { RevertModal } from "./revertModal";
import RuleTab from "./tabs/rule";
import TemplateTab from "./tabs/template";
import HomeTemplateTab from "./tabs/home";
import qrcode from "qrcode";
import SubTab from "./tabs/subs";
import { ConfigTab } from "./tabs/config";
import PlaneTab from "./tabs/planes";
import StashTemplateTab from "./tabs/stash";
import TemplateListTab from "./tabs/templateList";
import NodesTab from "./tabs/nodes";

export default function Home() {
  const [showQRCodeModal, setShowQrcodeModal] = useState(false);
  const [showRevertModal, setShowRevertModal] = useState(false);
  const [tab, setTab] = useState(() => {
    const tab = localStorage.getItem('tab')
    if (tab) {
      return tab
    } else {
      return "sub"
    }
  })
  const tabMap: any = {
    proxy: <ProxyTab />,
    group: <GroupTab />,
    note: <NoteTab />,
    rule: <RuleTab />,
    nodes: <NodesTab />,
    template: <TemplateTab />,
    "templateHome": <HomeTemplateTab />,
    templateManage: <TemplateListTab />,
    sub: <SubTab />,
    config: <ConfigTab />,
    plane: <PlaneTab />,
    templateStash: <StashTemplateTab />
  }
  return <PageContainer title="代理管理面板 By Mereith" extra={<Space>
    <Button type="primary" onClick={async () => {
      try {
        const clipboardText = await navigator.clipboard.readText();
        if (!clipboardText) {
          message.error("剪切板为空")
          return;
        }
        qrcode.toDataURL(clipboardText, (err, url) => {
          if (err) {
            message.error(err.message)
          } else {
            console.log(url);
            // 全屏幕展示图片
            Modal.info({
              title: "二维码",
              width: '320px',
              content: <img src={url} width={200} height={200} />,
              centered: true,
              maskClosable: true,
              footer: null,
            })

          }
        })
      } catch (er) {
        console.log(er)
        message.error("生成失败")
        return;
      }
    }}>剪切板生成二维码</Button>
    <Button type="primary" onClick={() => setShowQrcodeModal(true)}>二维码生成器</Button>
    <Button type="primary" onClick={() => setShowRevertModal(true)}>clash 规则反向计算速度延迟</Button>
    <Button onClick={() => {
      localStorage.removeItem('token')
      window.location.reload()

    }}>登出</Button></Space>} tabActiveKey={tab} onTabChange={(key) => {
      setTab(key);
      localStorage.setItem('tab', key)
    }} tabList={[
      {
        tab: "订阅管理",
        key: "sub"
      },
  
      {
        tab: "机场管理",
        key: "plane"
      },
      {
        tab: "分组管理",
        key: "group"
      },
      {
        tab: "节点管理",
        key: "nodes"
      },
      {
        tab: "节点管理(老)",
        key: "proxy"
      },
      {
        tab: "配置管理",
        key: "config"
      },
      {
        tab: "模板管理",
        key: "templateManage"
      },
      {
        tab: "备忘",
        key: "note"
      }
    ]}>
    {tabMap[tab]}
    <QRCodeModal show={showQRCodeModal} setShow={setShowQrcodeModal} />
    <RevertModal show={showRevertModal} setShow={setShowRevertModal} />
  </PageContainer>
}