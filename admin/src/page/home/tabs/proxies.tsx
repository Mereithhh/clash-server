import ProTable from "@ant-design/pro-table";
import { addNode, deleteNode, getNodes, getSub, updateNode } from "../../../utils/api";
import { Button, Modal, Space, Switch, Tag, Typography, message } from "antd";
import { useRef, useState } from "react";
import { ModalForm, ProFormText, ProFormTextArea } from "@ant-design/pro-form";
import { changeClashRuleName, changeLinkRate, parseLink } from "../../../utils/parse";
import { copyToClipboard } from "../../../utils/copy";
import { ProFormDigit } from "@ant-design/pro-components";

export default function ProxyTab() {
  const actionRef = useRef<any>();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRateModal, setShowRateModal] = useState(false);
  const [changeRate, setChangeRate] = useState(false);
  const [curObj, setCurObj] = useState<any>({})
  const calDto = (vals: any) => {
    if (!vals.link) {
      return {
        ...vals,
        type: "socks"
      }
    } else {
      if (vals.clashRule) {
        return {
          ...vals,
          clashRule: changeClashRuleName(vals.clashRule, vals.name),
          type: "hysteria"
        }
      } else {
        const { clashRule } = parseLink(vals.link, vals.name);
        return {
          ...vals,
          type: "hysteria",
          clashRule
        }
      }

    }
  }
  const fetchSub = async (config: any) => {
    const { data, status } = await getSub(config)
    if (status == "success") {
      const { pathname } = data;
      if (changeRate) {
        const rate = localStorage.getItem('rate') ? JSON.parse(localStorage.getItem('rate')!) : 1;
        const { upload, download, delay } = rate;
        copyToClipboard(`${window.location.origin}/api/sub/${pathname}?upload=${upload}&download=${download}&delay=${delay}`)
      } else {
        copyToClipboard(`${window.location.origin}/api/sub/${pathname}`)
      }
    }
  };
  const columns = [
    {
      dataIndex: '_id',
      title: 'ID',
      width: 250
    },
    {
      title: "名称",
      dataIndex: 'name',
      render: (name: string) => {
        return <a onClick={() => { copyToClipboard(name) }}>{name}</a>
      }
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
      title: 'Hysteria 链接',
      dataIndex: 'link',
      render: (record: any, records: any) => {
        if (records.link) {
          return <a onClick={() => {
            if (changeRate) {
              copyToClipboard(changeLinkRate(records.link))
            } else {
              copyToClipboard(records.link)
            }
          }}>复制</a>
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
            proxyId: records._id,
            withCorp: false,
            withGroup: false,
          })
        }}>复制</a>
      }
    },
    {
      title: "操作",
      dataIndex: 'action',
      width: 150,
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
          <a onClick={() => {
            setCurObj(records);
            setShowEditModal(true)
          }}>编辑</a>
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
    <ModalForm
      initialValues={localStorage.getItem("rate") ? JSON.parse(localStorage.getItem("rate") || "{}") : undefined}
      modalProps={{
        destroyOnClose: true,
      }}
      open={showRateModal}
      onOpenChange={(open) => {
        setShowRateModal(open)
      }}
      onFinish={async (vals) => {
        localStorage.setItem("rate", JSON.stringify(vals))
        return true;
      }}
    >
      <ProFormDigit label="上传 mbps" name="download" required rules={[{ required: true, message: "这是必填项" }]} />
      <ProFormDigit label="下载 mbps" name="upload" required rules={[{ required: true, message: "这是必填项" }]} />
      <ProFormDigit label="延迟 ms" name="delay" required rules={[{ required: true, message: "这是必填项" }]} />
    </ModalForm>

    <ModalForm initialValues={showEditModal ? curObj : undefined} title="新增"
      open={showCreateModal || showEditModal}
      modalProps={{
        destroyOnClose: true,
      }}
      syncToInitialValues={false}
      onOpenChange={(open) => {
        if (!open) setCurObj({});
        if (showCreateModal) {
          setShowCreateModal(open)
        }
        if (showEditModal) {
          setShowEditModal(open)
        }
      }}

      onFinish={async (vals) => {
        const mode = showCreateModal ? "create" : "edit";
        if (mode == "create") {
          const toUpload = calDto(vals);
          const data = await addNode(toUpload);
          if (data.status == "success") {
            message.success("新增成功");
            actionRef.current?.reload();
            return true;
          } else {
            message.error("新增失败");
            return false;
          }
        } else {
          const toUpload = calDto(vals);
          const { status } = await updateNode(curObj._id, toUpload);
          if (status == "success") {
            message.success("编辑成功");
            actionRef.current?.reload();
            setCurObj({})
            return true;
          } else {
            message.error("编辑失败");
            setCurObj({})
            return false;
          }
        }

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
      <ProFormTextArea
        name="clashRule"
        label="clash 规则"
        placeholder="请输入 clash 规则"
        fieldProps={{
          autoSize: {
            minRows: 10,
            maxRows: 20,
          }
        }}
      />
      <ProFormText
        name="socksRule"
        label="socks 链接"
        placeholder="请输入 socks 链接"
      />

    </ModalForm>
    <ProTable

      columnsState={{
        persistenceType: "localStorage",
        persistenceKey: "proxiesColumns"
      }}
      pagination={{
        hideOnSinglePage: true
      }} search={false} actionRef={actionRef} columns={columns as any}
      toolBarRender={(action) => {
        return [
          <Space>

            <Button type="primary" onClick={() => {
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
              setShowRateModal(true)
            }}>客户端速率覆写</Button>
            <Switch checkedChildren="开" unCheckedChildren="关" checked={changeRate} onChange={(checked) => {
              setChangeRate(checked);
            }} />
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