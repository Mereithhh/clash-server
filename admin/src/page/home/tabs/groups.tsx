import { ModalForm, ProFormDigit, ProFormSelect, ProFormText, ProTable } from "@ant-design/pro-components";
import { addGroup, deleteGroup, getAllTags, getGroup, getNodes, getPlanes, updateGroup } from "../../../utils/api";
import { Button, Modal, Space, Tag, message } from "antd";
import { useEffect, useRef, useState } from "react";

export default function GroupTab() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showStrategy, setShowStrategy] = useState(false)
  const [groups, setGroups] = useState<any>([]);
  const [nodes, setNodes] = useState<any>([]);
  const [planes, setPlanes] = useState<any>([]);
  const [curObj, setCurObj] = useState<any>({});
  const fetchNodes = async () => {
    const { data } = await getNodes();
    setNodes(data);
  }
  const fetchPlanes = async () => {
    const { data } = await getPlanes();
    setPlanes(data)
  }
  useEffect(() => {
    fetchNodes()
    fetchPlanes();
  }, [])
  const actionRef: any = useRef();
  const columns = [
    {
      title: "排序",
      dataIndex: "sort",
      width: 80,
    },
    {
      title: "名称",
      dataIndex: "name",
      width: 250,
    }, {
      title: "类型",
      width: 100,
      dataIndex: "type",
      render: (type: string) => {
        const map: any = {
          "url-test": "green",
          "fallback": "blue",
          "select": "purple",
          "load-balance": "orange",
          "relay": "cyan"
        }
        return <Tag color={map[type] || "gray"}>{type}</Tag>
      }
    }, {
      title: "子项",
      dataIndex: "proxies",
      render: (proxies: any, record: any) => {
        return <Space wrap>{proxies.map((item: string, index: number) => {
          const key = `subid-${index}`
          const proxyItem = nodes.find((node: any) => node._id == item)?.name;
          const groupItem = groups.find((group: any) => group._id == item)?.name;
          if (proxyItem) return <Tag key={key} color="blue">{proxyItem}</Tag>
          if (groupItem) return <Tag key={key} color="purple">{groupItem}</Tag>
          return null
        })}
          {
            record.use.map((item: string, index: number) => {
              return <Tag key={`use-${index}`} color="cyan">{planes.find((plane: any) => plane._id == item)?.name}</Tag>
            })
          }
          {
            record?.tags?.map((tag: string, index: number) => {
              
              return <Tag key={`tag-${index}`} color="green">{tag}</Tag>
            })
          }
          {
            proxies.includes("PROXY") ? <Tag key="default-tag" color="gold">PROXY</Tag> : null
          }
          {
            proxies.includes("DIRECT") ? <Tag key="default-tag" color="gold">DIRECT</Tag> : null
          }
          {
            proxies.includes("♻️自动测速") ? <Tag key="default-tag" color="gold">♻️自动测速</Tag> : null
          }
          

        </Space>
      }
    },
    {
      title: "过滤",
      dataIndex: "filter",
      render: (filter: any) => filter || "-"
    },
    {
      title: "操作",
      width: 120,
      render: (_: any, record: any) => {
        return <Space>
          <a type="link" onClick={() => {
            if (record.type == "load-balance") {
              setShowStrategy(true)
            } else {
              setShowStrategy(false)
            }
            setCurObj(record);
            setShowEditModal(true)
          }}>编辑</a>
          <a type="link" onClick={() => {
            Modal.confirm({
              title: "删除",
              content: "确定删除吗？",
              onOk: async () => {
                const { status } = await deleteGroup(record._id);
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
  const onFinish = async (vals: any) => {
    const mode = showAddModal ? "add" : "edit";
    if (mode == "add") {
      const addFn = async (v: any) => {
        const { status } = await addGroup(v);
        if (status == "success") {
          message.success("添加成功");
          actionRef.current.reload();
          return true;
        } else {
          message.error("添加失败");
          return false;
        }
      }
      const name = vals.name;
      const nameArr = name.split(",");
      if (nameArr.length > 1) {
        for (const each of nameArr) {
          const v = {
            ...vals,
            name: each,
          };
          await addFn(v);
        }
        return true;
      } else {
        return await addFn(vals);
      }

    } else {
      const { status } = await updateGroup(curObj._id, vals);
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
  }
  return <>
    <ProTable
      columnsState={{
        persistenceType: "localStorage",
        persistenceKey: "groupColumns"
      }}
      headerTitle="分组管理"
      rowKey={"_id"}
      search={false} pagination={{
        hideOnSinglePage: true
      }} actionRef={actionRef} columns={columns as any}
      toolBarRender={() => {
        return [<Button key="addGroup" type="primary" onClick={() => setShowAddModal
          (true)}>新增</Button>]
      }}
      request={async () => {
        const { data, status } = await getGroup();
        setGroups(data);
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
        return await onFinish(vals)
      }}>
      <ProFormText name="name" required label="名称" rules={[{ required: true, message: "请填写名称" }]} />
      <ProFormDigit name="sort" required label="序号" rules={[{ required: true, message: "请填写名称" }]} />
      <ProFormSelect name="type" required label="类型" rules={[{ required: true, message: "请选择类型" }]}
        fieldProps={{
          onChange: (val) => {
            if (val == "load-balance") {
              setShowStrategy(true);
            } else {
              setShowStrategy(false);
            }
          }
        }}

        request={async () => {
          return [
            {
              label: "url-test",
              value: "url-test"
            }, {
              label: "fallback",
              value: "fallback"
            }, {
              label: "select",
              value: "select"
            }, {
              label: "load-balance",
              value: "load-balance"
            }, {
              label: "relay",
              value: "relay"
            }
          ]
        }} />
      {showStrategy && <ProFormSelect name="strategy" required label="负载均衡策略" rules={[{ required: true, message: "请选择负载均衡策略" }]} request={async () => {
        return [
          {
            label: "consistent-hashing",
            value: "consistent-hashing"
          }, {
            label: "round-robin",
            value: "round-robin"
          }
        ]
      }} />}

      <ProFormSelect name="use" mode="multiple" label="包含机场" request={async () => {
        const { data } = await getPlanes();
        return data.map((item: any) => {
          return {
            label: item.name,
            value: item._id
          }
        });
      }} />
      <ProFormSelect name="tags" mode="multiple" label="包含带标签的节点" request={async () => {
        const { data } = await getAllTags();
        return data.map((each: string) => {
          return {
            label: each,
            value: each,
          };
        });
      }} />
      <ProFormSelect label="包含代理" mode="multiple" name="proxies" request={async () => {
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
        const groups = (await getGroup()).data.map((item: any) => {
          return {
            label: item.name,
            value: item._id,
          }
        });
        const defaults = [
          {
            label: "PROXY",
            value: "PROXY"
          }, {
            label: "DIRECT",
            value: "DIRECT"
          }, {
            label: "♻️自动测速",
            value: "♻️自动测速"
          }
        ]
        return [...defaults, ...proxies, ...groups]
      }} />
      <ProFormText label="filter" name="filter" />
    </ModalForm>
  </>
}