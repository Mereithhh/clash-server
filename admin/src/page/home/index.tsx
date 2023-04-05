import { PageContainer } from "@ant-design/pro-components";
import { useState } from "react";
import ProxyTab from "./tabs/proxies";
import GroupTab from "./tabs/groups";
import NoteTab from "./tabs/note";
import { Space, Button } from "antd";
import { QRCodeModal } from "./qrcodeModal";
import { RevertModal } from "./revertModal";
import RuleTab from "./tabs/rule";
import TemplateTab from "./tabs/template";
import HomeTemplateTab from "./tabs/home";


export default function Home() {
  const [showQRCodeModal, setShowQrcodeModal] = useState(false);
  const [showRevertModal, setShowRevertModal] = useState(false);
  const [tab, setTab] = useState(() => {
    const tab = localStorage.getItem('tab')
    if (tab) {
      return tab
    } else {
      return "proxy"
    }
  })
  const tabMap: any = {
    proxy: <ProxyTab />,
    group: <GroupTab />,
    note: <NoteTab />,
    rule: <RuleTab />,
    template: <TemplateTab />,
    "templateHome": <HomeTemplateTab />
  }
  return <PageContainer title="代理管理面板 By Mereith" extra={<Space>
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
        tab: "代理管理",
        key: "proxy"
      }, {
        tab: "分组管理",
        key: "group"
      },
      {
        tab: "规则管理",
        key: "rule"
      },
      {
        tab: "默认模板",
        key: "template"
      },
      {
        tab: "家用模板",
        key: "templateHome"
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