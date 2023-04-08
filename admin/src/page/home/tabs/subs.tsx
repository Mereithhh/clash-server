import { ModalForm, ProFormDigit, ProFormSelect, ProFormSwitch, ProFormText, ProTable } from "@ant-design/pro-components";
import { createCustomSub, deleteCustomSub, getCustomSubList, getGroup, getNodes, updateCustomSub } from "../../../utils/api";
import { Button, Modal, Space, Switch, Tag, message } from "antd";
import { useEffect, useRef, useState } from "react";
import { copyToClipboard } from "../../../utils/copy";
import { DelayTag, DownloadSpeedTag, UploadSpeedTag } from "../../../components/ColorTag";

export default function SubTab() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [groups, setGroups] = useState<any>([]);
  const [nodes, setNodes] = useState<any>([]);
  const [curObj, setCurObj] = useState<any>({});
  const fetchNodes = async () => {
    const { data } = await getNodes();
    setNodes(data);
  }
  const fetchGroups = async () => {
    const { data } = await getGroup();
    setGroups(data)
  }
  useEffect(() => {
    fetchNodes()
    fetchGroups();
  }, [])
  const actionRef: any = useRef();
  const columns = [
    {
      title: "ID",
      dataIndex: "_id",
      width: 250
    },
    {
      title: "名称",
      dataIndex: "name"
    },
    {
      title: "类型",
      width: 100,
      dataIndex: "subType",
      render: (type: string) => {
        const map: any = {
          "custom": "green",
          "all": "blue",
          "single": "purple",
        }
        return <Tag color={map[type] || "gray"}>{type}</Tag>
      }
    },
    {
      title: "开启覆写",
      width: 80,
      dataIndex: "overWriteSpeed",
      render: (text: boolean, record: any) => {
        return <Switch defaultChecked={text} onChange={(c) => {
          updateCustomSub(record._id, { overWriteSpeed: c } as any).then(() => {
            message.success("修改成功");
            actionRef.current.reload();
          })
        }} />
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
    {
      title: "包含代理",
      dataIndex: "proxyIds",
      render: (proxies: any) => {
        return <Space>{proxies.map((item: string, index: number) => {
          const proxyItem = nodes.find((node: any) => node._id == item)?.name;
          if (proxyItem) return <Tag color="blue" key={`groudp13-${index}`}>{proxyItem}</Tag>
          return <Tag key={`groudp13-${index}`} color="gray">{item}</Tag>
        })}</Space>
      }
    },
    {
      title: "包含分组",
      dataIndex: "groupIds",
      render: (proxies: any) => {
        return <Space>{proxies.map((item: string, index: number) => {
          const groupItem = groups.find((group: any) => group._id == item)?.name;
          if (groupItem) return <Tag key={`groudp123-${index}`} color="purple">{groupItem}</Tag>
          return <Tag key={`groudp123-${index}`} color="gray">{item}</Tag>
        })}</Space>
      }
    },
    {
      title: "Clash 订阅",
      width: 90,
      dataIndex: "pathname",
      render: (url: string) => {
        const fullUrl = `${window.location.origin}/api/sub/${url}`;
        return <a onClick={() => copyToClipboard(fullUrl)}>复制</a>
      }
    },
    {
      title: "操作",
      width: 100,
      render: (_: any, record: any) => {
        return <Space>
          <a type="link" onClick={() => {
            setCurObj(record);
            setShowEditModal(true)
          }}>编辑</a>
          <a type="link" onClick={() => {
            Modal.confirm({
              title: "删除",
              content: "确定删除吗？",
              onOk: async () => {
                const { status } = await deleteCustomSub(record._id);
                if (status == "success") {
                  message.success("删除成功");
                  actionRef.current.reload();
                } else {
                  message.error("删除失败");
                }
              }
            });
          }}>删除</a>
        </Space>
      }
    }
  ]
  return <>
    <ProTable
      headerTitle="自定义订阅管理（自定义规则、机场不生效）"
      columnsState={{
        persistenceType: "localStorage",
        persistenceKey: "groupColumns"
      }}
      rowKey={"_id"}
      search={false} pagination={{
        hideOnSinglePage: true
      }} actionRef={actionRef} columns={columns as any}
      toolBarRender={() => {
        return [<Button key="addGroup" type="primary" onClick={() => setShowAddModal
          (true)}>新增</Button>]
      }}
      request={async () => {
        const { data, status } = await getCustomSubList();

        return {
          data,
          success: status == "success"
          , total: data.length
        }

      }} ></ProTable>
    <ModalForm
      modalProps={{
        destroyOnClose: true
      }}
      initialValues={showEditModal ? curObj : undefined}
      open={showAddModal || showEditModal} onOpenChange={(o) => {
        if (showAddModal) setShowAddModal(o);
        if (showEditModal) setShowEditModal(o);
      }} onFinish={async (vals) => {
        const mode = showAddModal ? "add" : "edit";
        if (mode == "add") {
          const { status } = await createCustomSub(vals as any);
          if (status == "success") {
            message.success("添加成功");
            actionRef.current.reload();
            return true;
          } else {
            message.error("添加失败");
            return false;
          }
        } else {
          const { status } = await updateCustomSub(curObj._id, vals as any);
          if (status == "success") {
            message.success("修改成功");
            actionRef.current.reload();
            return true;
          }
          else {
            message.error("修改失败");
            return false;
          }
        }
      }}>
      <ProFormText name="name" required label="名称" rules={[{ required: true, message: "请填写名称" }]} />
      <ProFormSelect label="包含代理" required mode="multiple" rules={[{ required: true, message: "请选择包含的代理" }]} name="proxyIds" request={async () => {
        const { data, status } = await getNodes();
        let proxies = [];
        if (status == "success") {
          proxies = data.filter((item: any) => Boolean(item.clashRule)).map((item: any) => {
            return {
              label: item.name,
              value: item._id,
            }
          })
        }
        return [...proxies]
      }} />
      <ProFormSelect label="包含分组" mode="multiple" name="groupIds" request={async () => {
        const groups = (await getGroup()).data.map((item: any) => {
          return {
            label: item.name,
            value: item._id,
          }
        });
        return [...groups]
      }} />
      <ProFormSwitch label="是否覆写速率" name="overWriteSpeed" required rules={[{ required: true, message: "这是必填项" }]} />
      <ProFormDigit label="上传 mbps" name="upload" required rules={[{ required: true, message: "这是必填项" }]} />
      <ProFormDigit label="下载 mbps" name="download" required rules={[{ required: true, message: "这是必填项" }]} />
      <ProFormDigit label="延迟 ms" name="delay" required rules={[{ required: true, message: "这是必填项" }]} />
    </ModalForm>
  </>
}