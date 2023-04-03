import { PageContainer } from "@ant-design/pro-components";
import { useState } from "react";
import ProxyTab from "./tabs/proxies";
import GroupTab from "./tabs/groups";


export default function Home() {
  const [tab, setTab] = useState('proxy')
  const tabMap: any = {
    proxy: <ProxyTab />,
    group: <GroupTab />
  }
  return <PageContainer tabActiveKey={tab} onTabChange={(key) => setTab(key)} tabList={[
    {
      tab: "代理管理",
      key: "proxy"
    }, {
      tab: "分组管理",
      key: "group"
    }
  ]}>
    {tabMap[tab]}
  </PageContainer>
}