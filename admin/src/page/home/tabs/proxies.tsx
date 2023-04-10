import ProTable from "@ant-design/pro-table";
import { GetSubConfig, addNode, deleteNode, getAllTags, getNodes, getSub, updateNode } from "../../../utils/api";
import { Button, Modal, Space, Switch, Tag, Typography, message } from "antd";
import { useRef, useState } from "react";
import { ModalForm, ProFormText } from "@ant-design/pro-form";
import { changeLinkRate, getServerHost, parseLink } from "../../../utils/parse";
import { copyToClipboard } from "../../../utils/copy";
import { ProFormDigit, ProFormSelect, ProFormTextArea } from "@ant-design/pro-components";
import { ping } from "../../../utils/ping";
import { DelayTag, DownloadSpeedTag, UploadSpeedTag } from "../../../components/ColorTag";

export default function ProxyTab() {
  const actionRef = useRef<any>();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRateModal, setShowRateModal] = useState(false);
  const [changeRate, setChangeRate] = useState(() => {
    return localStorage.getItem('rate') == "1" ? true : false
  });
  const [isClashFormat, setIsClashFormat] = useState(() => {
    if (!localStorage.getItem('isClashFormat')) {
      localStorage.setItem('isClashFormat', "1")
      return true;
    }
    return localStorage.getItem('isClashFormat') == "1" ? true : false
  });
  const [curObj, setCurObj] = useState<any>({})
  const [delayList, setDelayList] = useState<Record<string, number>>({})
  const calDto = (vals: any) => {
    if (!vals.link) {
      return {
        ...vals,
        type: "socks",
        clashRule: "",
      }
    } else {
      const { clashRule, link } = parseLink(vals.link, vals.name, vals.upload, vals.download, vals.delay);
      return {
        ...vals,
        link,
        type: "hysteria",
        clashRule
      }
    }
  }
  const fetchSub = async (config: GetSubConfig) => {
    const { data, status } = await getSub(config)
    if (status == "success") {
      const { pathname } = data;
      if (changeRate) {
        const rate = localStorage.getItem('rate') ? JSON.parse(localStorage.getItem('rate')!) : 1;
        const { upload, download, delay } = rate;
        const isClashFormat = localStorage.getItem('isClashFormat') == "1" ? true : false;
        copyToClipboard(`${window.location.origin}/api/sub/${pathname}?upload=${upload}&download=${download}&delay=${delay}&stash=${!isClashFormat}`)
      } else {
        const isClashFormat = localStorage.getItem('isClashFormat') == "1" ? true : false;
        copyToClipboard(`${window.location.origin}/api/sub/${pathname}?stash=${!isClashFormat}`)
      }
    }
  };
  const columns = [
    {
      dataIndex: '_id',
      title: 'ID',
      width: 200
    },
    {
      title: "名称",
      dataIndex: 'name',
      render: (name: string) => {
        return <a onClick={() => { copyToClipboard(name) }}>{name}</a>
      }
    },
    {
      title: "标签",
      dataIndex: "tags",
      render: (tags: string[]) => {
        return tags.map((tag, i) => {
          return <Tag key={`tag-${i}`}>{tag}</Tag>
        })
      }
    },
    {
      title: "类型",
      dataIndex: 'type',
      width: 130,
      render: (type: string, records: any) => {
        const hasHysteria = !!records.link;
        const hasSocks = !!records.socksRule;
        const hasWireguard = !!records.wireguardRule;
        const result = [];
        if (hasHysteria) {
          result.push(<Tag color="green">Hysteria</Tag>)
        }
        if (hasSocks) {
          result.push(<Tag color="blue">Socks</Tag>)
        }
        if (hasWireguard) {
          result.push(<Tag color="purple">WireGuard</Tag>)
        }
        return <Space>{result.map((tag, i) => <span key={`${records._id}=tag=${i}`}>{tag}</span>)}</Space>
      }
    },
    {
      title: 'Hysteria 链接',
      width: 120,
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
      width: 100,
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
      width: 100,
      render: (record: any, records: any) => {
        return <a onClick={() => {
          fetchSub({
            proxyId: records._id,
            withCorp: false,
            withGroup: false,
            subType: "single"
          })
        }}>复制</a>
      }
    },
    {
      title: "上传速率",
      width: 95,
      tooltip: "客户端的期望上传速率，单位 Mbps",
      dataIndex: 'upload',
      render: (text: number) => !!text ? <UploadSpeedTag speed={Number(text)} /> : "-"
    },
    {
      title: "下载速率",
      width: 95,
      tooltip: "客户端的期望下载速率，单位 Mbps",
      dataIndex: 'download',
      render: (text: number) => !!text ? <DownloadSpeedTag speed={Number(text)} /> : "-"
    },
    {
      title: "延迟",
      width: 80,
      tooltip: "客户端到服务器的平均延迟，单位 ms",
      dataIndex: 'delay',
      render: (text: number) => !!text ? <DelayTag delay={Number(text)} /> : "-"
    },
    // {
    //   title: "实时延迟",
    //   width: 90,
    //   tooltip: "浏览器到服务器的延迟，原理是请求server http 后算时间，仅供参考，单位 ms，可能计算不准确，如果 999 就是超时了。",
    //   dataIndex: 'realDelay',
    //   render: (_: any, record: any) => {
    //     const curDelay = Math.ceil(delayList[record._id]);
    //     if (!curDelay) {
    //       return <Tag >测速中</Tag>
    //     } else {
    //       let color = "green"
    //       if (curDelay > 200) {
    //         color = "yellow"
    //       }
    //       if (curDelay > 400) {
    //         color = "red"
    //       }
    //       return <Tag color={color}>{curDelay} ms</Tag>
    //     }
    //   }
    // },
    {
      title: "操作",
      dataIndex: 'action',
      width: 120,
      render: (record: any, records: any) => {
        return <Space >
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
                  <p><Typography.Text copyable={{ text: records.link }}>Hysteria 链接：</Typography.Text></p>
                  <pre>{records.link}</pre>
                  <p><Typography.Text copyable={{ text: records.clashRule }}>clash 订阅：</Typography.Text></p>
                  <pre>{records.clashRule}</pre>
                  {
                    records.wireguardRule && <>
                      <p><Typography.Text copyable={{ text: records.wireguardRule }}>wireguard 规则：</Typography.Text></p>
                      <pre>{records.wireguardRule}</pre>
                    </>
                  }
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
  const setEachDelay = (id: string, delay: number) => {
    setDelayList((prev) => {
      return {
        ...prev,
        [id]: delay
      }
    });
  }
  const pingNode = async (node: any) => {
    const host = getServerHost(node.link)
    if (host) {
      // setEachDelay(node._id, 0);
      try {
        const delay = await ping(host);
        setEachDelay(node._id, delay as number);
      } catch (err) {
        setEachDelay(node._id, 999);
      }
    } else {
      setEachDelay(node._id, 999)
    }
  }
  const pingNodes = async (nodes: any) => {
    for (const each of nodes) {
      pingNode(each);
    }
  }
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
      <ProFormDigit label="上传 mbps" name="upload" required rules={[{ required: true, message: "这是必填项" }]} />
      <ProFormDigit label="下载 mbps" name="download" required rules={[{ required: true, message: "这是必填项" }]} />
      <ProFormDigit label="延迟 ms" name="delay" required rules={[{ required: true, message: "这是必填项" }]} />
    </ModalForm>

    <ModalForm initialValues={showEditModal ? curObj : undefined} title={showEditModal ? "编辑" : "新增"}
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
      <ProFormSelect label="标签" name={"tags"} mode="tags" request={async () => {
        const { data } = await getAllTags();
        return data.map((each: string) => {
          return {
            label: each,
            value: each
          }
        })
      }} />
      <ProFormText
        name="link"
        label="Hysteria 链接"
        placeholder="请输入 Hysteria 链接"
      />
      <ProFormDigit label="上传 mbps" name="upload" required rules={[{ required: true, message: "这是必填项" }]} />
      <ProFormDigit label="下载 mbps" name="download" required rules={[{ required: true, message: "这是必填项" }]} />
      <ProFormDigit label="延迟 ms" name="delay" required rules={[{ required: true, message: "这是必填项" }]} />
      {/* 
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
      /> */}
      <ProFormTextArea
        name="wireguardRule"
        label="wireguard 配置"
        placeholder="请输入wireguard 配置"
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
      rowKey={"_id"}
      columnsState={{
        persistenceType: "localStorage",
        persistenceKey: "proxiesColumns"
      }}
      headerTitle="节点管理"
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
                subType: "all"
              })
            }}>家用订阅</Button>
            <Button type="primary" onClick={() => {
              fetchSub({
                withCorp: false,
                withGroup: true,
                subType: "all"
              })
            }}>自用订阅</Button>
            <Switch checkedChildren="Clash" unCheckedChildren="Stash" checked={isClashFormat} onChange={(c) => {
              setIsClashFormat(c);
              localStorage.setItem("isClashFormat", c ? "1" : "0");
            }} />
            <Button onClick={() => {
              setShowRateModal(true)
            }}>客户端速率覆写</Button>
            <Switch checkedChildren="开" unCheckedChildren="关" checked={changeRate} onChange={(checked) => {
              setChangeRate(checked);
              localStorage.setItem("changeRate", checked ? "1" : "0");
            }} />

          </Space>
        ]
      }}
      request={async () => {
        const { data } = await getNodes();
        // pingNodes(data);
        return {
          data: data,
          success: true,
          total: data.length
        }
      }} />
  </div >
}