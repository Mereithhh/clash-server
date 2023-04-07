import { ModalForm, ProFormSelect, ProFormText, ProTable } from "@ant-design/pro-components";
import { createCustomSub, deleteCustomSub, getCustomSubList, getGroup, getNodes, updateCustomSub } from "../../../utils/api";
import { Button, Modal, Space, Tag, message } from "antd";
import { useEffect, useRef, useState } from "react";
import { copyToClipboard } from "../../../utils/copy";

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
      title: "包含代理",
      dataIndex: "proxyIds",
      render: (proxies: any) => {
        return <Space>{proxies.map((item: string) => {
          const proxyItem = nodes.find((node: any) => node._id == item)?.name;
          if (proxyItem) return <Tag color="blue">{proxyItem}</Tag>
          return <Tag color="gray">{item}</Tag>
        })}</Space>
      }
    },
    {
      title: "包含分组",
      dataIndex: "groupIds",
      render: (proxies: any) => {
        return <Space>{proxies.map((item: string) => {
          const groupItem = groups.find((group: any) => group._id == item)?.name;
          if (groupItem) return <Tag color="purple">{groupItem}</Tag>
          return <Tag color="gray">{item}</Tag>
        })}</Space>
      }
    },
    {
      title: "Clash 订阅",
      dataIndex: "pathname",
      render: (url: string) => {
        const fullUrl = `${window.location.origin}/api/sub/${url}`;
        return <a onClick={() => copyToClipboard(fullUrl)}>复制</a>
      }
    },
    {
      title: "操作",
      width: 120,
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
          const { status } = await createCustomSub({
            name: vals.name,
            proxyIds: vals.proxyIds,
            groupIds: vals.groupIds
          });
          if (status == "success") {
            message.success("添加成功");
            actionRef.current.reload();
            return true;
          } else {
            message.error("添加失败");
            return false;
          }
        } else {
          const { status } = await updateCustomSub(curObj._id, {
            name: vals.name,
            proxyIds: vals.proxyIds,
            groupIds: vals.groupIds
          });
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
          proxies = data.map((item: any) => {
            return {
              label: item.name,
              value: item._id,
            }
          })
        }
        return [...proxies]
      }} />
      <ProFormSelect label="包含分组" required mode="multiple" rules={[{ required: true, message: "请选择包含的代理" }]} name="groupIds" request={async () => {

        const groups = (await getGroup()).data.map((item: any) => {
          return {
            label: item.name,
            value: item._id,
          }
        });
        return [...groups]
      }} />
    </ModalForm>
  </>
}