import ProTable from "@ant-design/pro-table";
import { addNode, deleteNode, getNodes, getSub } from "../../../utils/api";
import { Button, Modal, Space, Tag, Typography, message } from "antd";
import { useRef, useState } from "react";
import { ModalForm, ProFormText } from "@ant-design/pro-form";
import { parseLink } from "../../../utils/parse";
import { copyToClipboard } from "../../../utils/copy";

export default function ProxyTab() {
  const actionRef = useRef<any>();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const fetchSub = async (config: any) => {
    const { data, status } = await getSub(config)
    if (status == "success") {
      const { pathname } = data;
      copyToClipboard(`${window.location.origin}/api/sub/${pathname}`)
    }
  };
  const columns = [
    {
      dataIndex: '_id',
      title: 'ID',
      width: 250
    },
    {
      title: "类型",
      dataIndex: 'type',

      render: (type: string, records: any) => {
        const hasHysteria = !!records.link;
        const hasSocks = !!records.socksRule;
        if (hasHysteria && hasSocks) {
          return <Space><Tag color="green">Hysteria </Tag><Tag color="blue">socks </Tag></Space>
        }
        if (hasHysteria) {
          return <Tag color="green">Hysteria</Tag>
        }
        if (hasSocks) {
          return <Tag color="blue">Socks</Tag>
        }

      }
    },
    {
      title: "名称",
      dataIndex: 'name',
    },
    {
      title: 'Hysteria 链接',
      dataIndex: 'link',
      render: (record: any, records: any) => {
        if (records.link) {
          return <a onClick={() => { copyToClipboard(records.link) }}>复制</a>
        } else {
          return "-"
        }
      }
    },
    {
      title: 'socks 链接',
      dataIndex: 'socksRule',
      render: (record: any, records: any) => {
        if (records.socksRule) {
          return <a onClick={() => { copyToClipboard(records.socksRule) }}>复制</a>
        } else {
          return "-"
        }
      }
    },
    {
      title: "clash 订阅",
      render: (record: any, records: any) => {
        return <a onClick={() => {
          fetchSub({
            id: records._id,
            withCorp: false,
            withGroup: false,
          })
        }}>复制</a>
      }
    },
    {
      title: "操作",
      dataIndex: 'action',
      width: 120,
      render: (record: any, records: any) => {
        return <Space size={"large"}>
          <a onClick={async () => {
            Modal.info({
              title: records.name,
              width: "80vw",
              // bodyStyle: {
              //   maxHeight: "70vh",
              //   overflow: "auto"
              // },
              content: <div>
                <pre style={{
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-all"
                }}
                  className="view-detail"
                >
                  <p><Typography.Text copyable={{
                    text: records.type,
                  }} >类型：</Typography.Text></p>
                  <pre>{records.type}</pre>
                  <p><Typography.Text copyable={{ text: records.name }}>名称：</Typography.Text></p>
                  <pre>{records.name}</pre>
                  <p><Typography.Text copyable={{ text: records.link }}>链接：</Typography.Text></p>
                  <pre>{records.link}</pre>
                  <p><Typography.Text copyable={{ text: records.clashRule }}>clash 订阅：</Typography.Text></p>
                  <pre>{records.clashRule}</pre>
                  {
                    records.socksRule && <>
                      <p><Typography.Text copyable={{ text: records.socksRule }}>socks 规则：</Typography.Text></p>
                      <pre>{records.socksRule}</pre>
                    </>
                  }
                </pre>

              </div>

            })
          }}>查看</a>
          <a onClick={async () => {
            Modal.confirm({
              title: "确认删除",
              content: "确认删除吗？",
              onOk: async () => {
                const id = records._id;
                const { status } = await deleteNode(id);
                if (status == "success") {
                  message.success("删除成功");
                  actionRef.current?.reload();
                } else {
                  message.error("删除失败");
                }
              }
            })

          }}>删除</a>
        </Space>

      }
    }
  ]
  return <div>
    <ModalForm title="新增"
      open={showCreateModal}
      onOpenChange={(open) => {
        setShowCreateModal(open);
      }}

      onFinish={async (vals) => {
        let toUpload;
        if (!vals.link) {
          toUpload = {
            ...vals,
            type: "socks"
          }
        } else {
          const { clashRule } = parseLink(vals.link, vals.name);
          toUpload = {
            ...vals,
            type: "hysteria",
            clashRule
          }
        }

        const data = await addNode(toUpload);
        if (data.status == "success") {
          message.success("新增成功");
          actionRef.current?.reload();

        } else {
          message.error("新增失败");
        }
        return true;
      }}>
      <ProFormText
        name="name"
        label="名称"
        placeholder="请输入名称"
        rules={[
          {
            required: true,
            message: '请输入名称!',
          },
        ]}
      />
      <ProFormText
        name="link"
        label="Hysteria 链接"
        placeholder="请输入 Hysteria 链接"
      />
      <ProFormText
        name="socksRule"
        label="socks 链接"
        placeholder="请输入 socks 链接"
      />

    </ModalForm>
    <ProTable pagination={{
      hideOnSinglePage: true
    }} search={false} actionRef={actionRef} columns={columns as any}
      toolBarRender={(action) => {
        return [
          <Space><Button type="primary" onClick={() => {
            setShowCreateModal(true);
          }}>新增</Button>
            <Button type="primary" onClick={async () => {
              await fetchSub({
                withCorp: true,
                withGroup: true,
              })
            }}>家用订阅</Button>
            <Button type="primary" onClick={() => {
              fetchSub({
                withCorp: false,
                withGroup: true,
              })
            }}>自用订阅</Button>
            <Button onClick={() => {
              localStorage.removeItem("token");
              window.location.href = "/";
            }}>登出</Button>
          </Space>
        ]
      }}
      request={async () => {
        const { data } = await getNodes();
        return {
          data: data,
          success: true,
          total: data.length
        }
      }} />
  </div >
}