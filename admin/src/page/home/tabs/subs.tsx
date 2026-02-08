import {
  ModalForm,
  ProFormDigit,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
  ProTable,
} from "@ant-design/pro-components";
import {
  GetSubConfig,
  createCustomSub,
  deleteCustomSub,
  getAllTags,
  getCustomSubList,
  getGroup,
  getNodes,
  getPlanes,
  getSub,
  updateCustomSub,
  getAllTemplate,
  validateSub,
} from "../../../utils/api";
import { Button, Modal, Space, Switch, Tag, message, Form } from "antd";
import { useEffect, useRef, useState } from "react";
import { copyToClipboard } from "../../../utils/copy";
import {
  DelayTag,
  DownloadSpeedTag,
  UploadSpeedTag,
} from "../../../components/ColorTag";

export default function SubTab() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [groups, setGroups] = useState<any>([]);
  const [nodes, setNodes] = useState<any>([]);
  const [planes, setPlanes] = useState<any>([]);
  const [curObj, setCurObj] = useState<any>({});
  const [showRateModal, setShowRateModal] = useState(false);
  const [changeRate, setChangeRate] = useState(() => {
    return localStorage.getItem("rate") == "1" ? true : false;
  });
  const [isClashFormat, setIsClashFormat] = useState(() => {
    if (!localStorage.getItem("isClashFormat")) {
      localStorage.setItem("isClashFormat", "1");
      return true;
    }
    return localStorage.getItem("isClashFormat") == "1" ? true : false;
  });
  const [templates, setTemplates] = useState<any>([]);
  const fetchNodes = async () => {
    const { data } = await getNodes();
    setNodes(data);
  };
  const fetchGroups = async () => {
    const { data } = await getGroup();
    setGroups(data);
  };
  const fetchPlanes = async () => {
    const { data } = await getPlanes();
    setPlanes(data);
  };
  const fetchTemplates = async () => {
    const { data } = await getAllTemplate();
    setTemplates(data);
  };
  useEffect(() => {
    fetchNodes();
    fetchGroups();
    fetchPlanes();
    fetchTemplates();
  }, []);

  const fetchSub = async (config: GetSubConfig) => {
    const { data, status } = await getSub(config);
    if (status == "success") {
      const { pathname } = data;
      if (changeRate) {
        const rate = localStorage.getItem("rate")
          ? JSON.parse(localStorage.getItem("rate")!)
          : 1;
        const { upload, download, delay } = rate;
        const isClashFormat =
          localStorage.getItem("isClashFormat") == "1" ? true : false;
        copyToClipboard(
          `${window.location.origin
          }/api/sub/${pathname}?upload=${upload}&download=${download}&delay=${delay}&stash=${!isClashFormat}`
        );
      } else {
        const isClashFormat =
          localStorage.getItem("isClashFormat") == "1" ? true : false;
        copyToClipboard(
          `${window.location.origin
          }/api/sub/${pathname}?stash=${!isClashFormat}`
        );
      }
    }
  };
  const actionRef: any = useRef();
  const columns = [
    {
      title: "ID",
      dataIndex: "_id",
      width: 250,
      fixed: "left",
    },
    {
      title: "名称",
      dataIndex: "name",
      width: 80,
      fixed: "left",
    },
    {
      title: "模板",
      width: 100,
      dataIndex: "templateId",
      render: (templateId: string) => {
        const template = templates.find((t: any) => t._id === templateId);
        const colors = [
          'rgb(24, 144, 255)',   // 蓝色
          'rgb(82, 196, 26)',    // 绿色
          'rgb(135, 89, 243)',   // 紫色
          'rgb(19, 194, 194)',   // 青色
          'rgb(250, 140, 22)'    // 橙色
        ];

        const getColorIndex = (name: string) => {
          let hash = 0;
          for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash);
          }
          return Math.abs(hash) % colors.length;
        };

        const color = template?.name ? colors[getColorIndex(template.name)] : '#d9d9d9';
        return (
          <Tag
            style={{
              backgroundColor: color,
              color: '#fff',
              border: 'none'
            }}
          >
            {template?.name || templateId}
          </Tag>
        );
      },
    },
    {
      title: "类型",
      width: 100,
      dataIndex: "subType",
      render: (type: string) => {
        const map: any = {
          custom: "rgb(66, 221, 63)",
          all: "rgb(246, 152, 51)",
        };
        return <Tag color={map[type] || "gray"}>{type}</Tag>;
      },
    },
    {
      title: "开启覆写",
      width: 80,
      dataIndex: "overWriteSpeed",
      render: (text: boolean, record: any) => {
        return (
          <Switch
            defaultChecked={text}
            onChange={(c) => {
              updateCustomSub(record._id, { overWriteSpeed: c } as any).then(
                () => {
                  message.success("修改成功");
                  actionRef.current.reload();
                }
              );
            }}
          />
        );
      },
    },
    {
      title: "上传速率",
      width: 95,
      tooltip: "客户端的期望上传速率，单位 Mbps",
      dataIndex: "upload",
      render: (text: number) =>
        !!text ? <UploadSpeedTag speed={Number(text)} /> : "-",
    },
    {
      title: "下载速率",
      width: 95,
      tooltip: "客户端的期望下载速率，单位 Mbps",
      dataIndex: "download",
      render: (text: number) =>
        !!text ? <DownloadSpeedTag speed={Number(text)} /> : "-",
    },
    {
      title: "延迟",
      width: 80,
      tooltip: "客户端到服务器的平均延迟，单位 ms",
      dataIndex: "delay",
      render: (text: number) =>
        !!text ? <DelayTag delay={Number(text)} /> : "-",
    },
    {
      title: "包含标签节点",
      dataIndex: "proxyTags",
      width: 100,
      render: (proxies: any) => {
        return (
          <Space style={{ display: "flex", flexWrap: "wrap" }}>
            {proxies.map((item: string, index: number) => {
              return (
                <Tag key={`groudp13-${index}`} color="gray">
                  {item}
                </Tag>
              );
            })}
          </Space>
        );
      },
    },
    {
      title: "排除标签节点",
      dataIndex: "excludeTags",
      width: 100,
      render: (tags: any) => {
        return (
          <Space style={{ display: "flex", flexWrap: "wrap" }}>
            {tags?.map((item: string, index: number) => {
              return (
                <Tag key={`exclude-${index}`} color="red">
                  {item}
                </Tag>
              );
            })}
          </Space>
        );
      },
    },
    {
      title: "包含节点",
      dataIndex: "proxyIds",
      width: 300,
      render: (proxies: any) => {
        return (
          <Space style={{ display: "flex", flexWrap: "wrap" }}>
            {proxies.map((item: string, index: number) => {
              const proxyItem = nodes.find(
                (node: any) => node._id == item
              )?.name;
              if (proxyItem)
                return (
                  <Tag color="blue" key={`groudp13-${index}`}>
                    {proxyItem}
                  </Tag>
                );
              return (
                <Tag key={`groudp13-${index}`} color="gray">
                  {item}
                </Tag>
              );
            })}
          </Space>
        );
      },
    },
    {
      title: "包含机场（订阅）",
      dataIndex: "planeIds",
      width: 200,
      render: (planeIds: any) => {
        if (!planeIds.map) return "-";
        return (
          <Space style={{ display: "flex", flexWrap: "wrap" }}>
            {planeIds.map((item: string, index: number) => {
              const proxyItem = planes.find(
                (node: any) => node._id == item
              )?.name;
              if (proxyItem)
                return (
                  <Tag color="blue" key={`groudp13-${index}`}>
                    {proxyItem}
                  </Tag>
                );
              return (
                <Tag key={`groudp13-${index}`} color="gray">
                  {item}
                </Tag>
              );
            })}
          </Space>
        );
      },
    },
    // {
    //   title: "包含分组",
    //   dataIndex: "groupIds",
    //   render: (proxies: any) => {
    //     return (
    //       <Space>
    //         {proxies.map((item: string, index: number) => {
    //           const groupItem = groups.find(
    //             (group: any) => group._id == item
    //           )?.name;
    //           if (groupItem)
    //             return (
    //               <Tag key={`groudp123-${index}`} color="purple">
    //                 {groupItem}
    //               </Tag>
    //             );
    //           return (
    //             <Tag key={`groudp123-${index}`} color="gray">
    //               {item}
    //             </Tag>
    //           );
    //         })}
    //       </Space>
    //     );
    //   },
    // },
    // {
    //   title: "Clash 订阅",
    //   width: 90,
    //   fixed: "right",
    //   dataIndex: "pathname",
    //   render: (url: string) => {
    //     const fullUrl = `${window.location.origin}/api/sub/${url}`;
    //     return <a onClick={() => copyToClipboard(fullUrl)}>复制</a>;
    //   },
    // },
    {
      title: "操作",
      width: 230,
      fixed: "right",
      render: (_: any, record: any) => {
        const fullUrl = `${window.location.origin}/api/sub/${record?.pathname}`;
        return (
          <Space>
            <a onClick={() => copyToClipboard(fullUrl)}>Clash订阅</a>
            <a
              type="link"
              onClick={async () => {
                message.loading({ content: '校验中...', key: 'validate' });
                try {
                  const res = await validateSub(record.pathname);
                  if (res.data?.valid) {
                    message.success({ content: '校验通过', key: 'validate' });
                  } else {
                    message.destroy('validate');
                    Modal.error({
                      title: '校验失败',
                      content: res.data?.errors?.join('\n') || '未知错误',
                    });
                  }
                } catch {
                  message.error({ content: '校验请求失败', key: 'validate' });
                }
              }}
            >
              校验
            </a>
            <a
              type="link"
              onClick={() => {
                setCurObj(record);
                setShowEditModal(true);
              }}
            >
              编辑
            </a>
            <a
              type="link"
              onClick={() => {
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
                  },
                });
              }}
            >
              删除
            </a>
          </Space>
        );
      },
    },
  ];
  return (
    <>
      <ModalForm
        initialValues={
          localStorage.getItem("rate")
            ? JSON.parse(localStorage.getItem("rate") || "{}")
            : {
              upload: 30,
              download: 50,
              delay: 200,
            }
        }
        modalProps={{
          destroyOnClose: true,
        }}
        open={showRateModal}
        onOpenChange={(open) => {
          setShowRateModal(open);
        }}
        onFinish={async (vals) => {
          localStorage.setItem("rate", JSON.stringify(vals));
          return true;
        }}
      >
        <ProFormDigit
          label="上传 mbps"
          name="upload"
          required
          rules={[{ required: true, message: "这是必填项" }]}
        />
        <ProFormDigit
          label="下载 mbps"
          name="download"
          required
          rules={[{ required: true, message: "这是必填项" }]}
        />
        <ProFormDigit
          label="延迟 ms"
          name="delay"
          required
          rules={[{ required: true, message: "这是必填项" }]}
        />
      </ModalForm>

      <ProTable
        headerTitle="自定义订阅管理"
        columnsState={{
          persistenceType: "localStorage",
          persistenceKey: "groupColumns",
        }}
        rowKey={"_id"}
        search={false}
        pagination={{
          hideOnSinglePage: true,
        }}
        scroll={{
          x: 1700,
        }}
        actionRef={actionRef}
        columns={columns as any}
        toolBarRender={() => {
          return [
            <Space>
              {" "}
              <Button
                key="addGroup"
                type="primary"
                onClick={() => setShowAddModal(true)}
              >
                新增
              </Button>
              <Button
                type="primary"
                onClick={() => {
                  fetchSub({
                    withCorp: false,
                    withGroup: true,
                    subType: "all",
                  });
                }}
              >
                全部订阅
              </Button>
              <Switch
                checkedChildren="Clash"
                unCheckedChildren="Stash"
                checked={isClashFormat}
                onChange={(c) => {
                  setIsClashFormat(c);
                  localStorage.setItem("isClashFormat", c ? "1" : "0");
                }}
              />
              <Button
                onClick={() => {
                  setShowRateModal(true);
                }}
              >
                客户端速率覆写
              </Button>
              <Switch
                checkedChildren="开"
                unCheckedChildren="关"
                checked={changeRate}
                onChange={(checked) => {
                  setChangeRate(checked);
                  localStorage.setItem("changeRate", checked ? "1" : "0");
                }}
              />
            </Space>,
          ];
        }}
        request={async () => {
          const { data, status } = await getCustomSubList();

          return {
            data,
            success: status == "success",
            total: data.length,
          };
        }}
      ></ProTable>
      <ModalForm
        modalProps={{
          destroyOnClose: true,
        }}
        initialValues={
          showEditModal
            ? curObj
            : { overWriteSpeed: false, upload: 30, download: 50, delay: 200, subType: 'custom' }
        }
        open={showAddModal || showEditModal}
        onOpenChange={(o) => {
          if (showAddModal) setShowAddModal(o);
          if (showEditModal) setShowEditModal(o);
        }}
        onFinish={async (vals) => {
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
            } else {
              message.error("修改失败");
              return false;
            }
          }
        }}
      >
        <ProFormText
          name="name"
          required
          label="名称"
          rules={[{ required: true, message: "请填写名称" }]}
        />
        <ProFormSelect
          name="subType"
          label="订阅类型"
          required
          rules={[{ required: true, message: "请选择订阅类型" }]}
          options={[
            { label: '全部节点', value: 'all' },
            { label: '自定义', value: 'custom' },
          ]}
        />
        <ProFormSelect
          name="templateId"
          label="模板"
          required
          rules={[{ required: true, message: "请选择模板" }]}
          request={async () => {
            const { data } = await getAllTemplate();
            return data.map((item: any) => ({
              label: item.name,
              value: item._id,
            }));
          }}
        />
        <ProFormSelect
          label="排除标签"
          mode="multiple"
          name="excludeTags"
          tooltip="具有这些标签的节点将被排除"
          request={async () => {
            const { data } = await getAllTags();
            return data.map((each: string) => ({
              label: each,
              value: each,
            }));
          }}
        />
        <Form.Item noStyle shouldUpdate={(prev, next) => prev.subType !== next.subType}>
          {(form) => {
            const subType = form.getFieldValue('subType');
            return subType === 'custom' ? (
              <>
                <ProFormSelect
                  label="包含标签（按标签选代理）"
                  mode="multiple"
                  name="proxyTags"
                  request={async () => {
                    const { data } = await getAllTags();
                    return data.map((each: string) => ({
                      label: each,
                      value: each,
                    }));
                  }}
                />

                <ProFormSelect
                  label="包含代理"
                  mode="multiple"
                  name="proxyIds"
                  request={async () => {
                    const { data, status } = await getNodes();
                    let proxies = [];
                    if (status == "success") {
                      proxies = data
                        .filter((item: any) => Boolean(item.clashRule))
                        .map((item: any) => ({
                          label: item.name,
                          value: item._id,
                        }));
                    }
                    return [...proxies];
                  }}
                />
                <ProFormSelect
                  label="包含机场（订阅）"
                  mode="multiple"
                  name="planeIds"
                  request={async () => {
                    const { data, status } = await getPlanes();
                    let proxies = [];
                    if (status == "success") {
                      proxies = data.map((item: any) => ({
                        label: item.name,
                        value: item._id,
                      }));
                    }
                    return [...proxies];
                  }}
                />
              </>
            ) : null;
          }}
        </Form.Item>
        <ProFormSwitch label="是否覆写速率" name="overWriteSpeed" />
        <ProFormDigit label="上传 mbps" name="upload" />
        <ProFormDigit label="下载 mbps" name="download" />
        <ProFormDigit label="延迟 ms" name="delay" />
      </ModalForm>
    </>
  );
}
