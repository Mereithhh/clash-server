import {
  ProForm,
  ProFormDigit,
  ProFormSelect,
  ProFormTextArea,
} from "@ant-design/pro-components";
import { ModalForm, ProFormText } from "@ant-design/pro-form";
import ProTable from "@ant-design/pro-table";
import {
  Button,
  Input,
  Modal,
  Select,
  Space,
  Tag,
  Typography,
  message,
} from "antd";
import { useRef, useState } from "react";
import {
  DelayTag,
  DownloadSpeedTag,
  UploadSpeedTag,
} from "../../../components/ColorTag";
import {
  GetSubConfig,
  addNode,
  batchDeleteNode,
  batchEditNode,
  batchEditTags,
  deleteNode,
  getAllTags,
  getNodes,
  getSub,
  importNodesFormContent,
  updateNode,
} from "../../../utils/api";
import { copyToClipboard } from "../../../utils/copy";
import { changeLinkRate, getServerHost, parseLink } from "../../../utils/parse";
import { ping } from "../../../utils/ping";
import * as yaml from "js-yaml";
import YamlEditor from "../../../components/YamlEditor";

export default function NodesTab() {
  const actionRef = useRef<any>();
  const [code, setCode] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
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
  const [curObj, setCurObj] = useState<any>({});
  const [sel, setSel] = useState([]);
  const [delayList, setDelayList] = useState<Record<string, number>>({});
  const calDto = (vals: any) => {
    console.log("valDto", vals.clashRule);
    if (vals.clashRule) {
      try {
        const jsonObj = yaml.load(vals.clashRule) as any;
        vals.type = jsonObj.type;
        console.log("jsonObj", jsonObj);
      } catch (err) {
        console.error(err);
      }
      return {
        ...vals,
      };
    }
    return vals;
    if (!vals.link) {
      return {
        ...vals,
        type: "socks",
        clashRule: vals.clashRule,
      };
    } else {
      const { clashRule, link } = parseLink(
        vals.link,
        vals.name,
        vals.upload,
        vals.download,
        vals.delay
      );
      return {
        ...vals,
        link,
        type: "hysteria",
        clashRule,
      };
    }
  };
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
          `${
            window.location.origin
          }/api/sub/${pathname}?upload=${upload}&download=${download}&delay=${delay}&stash=${!isClashFormat}`
        );
      } else {
        const isClashFormat =
          localStorage.getItem("isClashFormat") == "1" ? true : false;
        copyToClipboard(
          `${
            window.location.origin
          }/api/sub/${pathname}?stash=${!isClashFormat}`
        );
      }
    }
  };
  const columns = [
    {
      dataIndex: "_id",
      title: "ID",
      width: 220,
      hideInSearch: true,
      fixed: "left",
    },
    {
      title: "名称",
      dataIndex: "name",
      render: (name: string) => {
        return (
          <a
            onClick={() => {
              copyToClipboard(name);
            }}
          >
            {name}
          </a>
        );
      },
    },
    {
      title: "标签",
      dataIndex: "tags",

      renderFormItem: () => {
        return (
          // <div style={{ width: 300 }}>
          <ProFormSelect
            width={300}
            style={{ width: 300, minWidth: 300 }}
            mode="tags"
            request={async () => {
              const { data } = await getAllTags();
              return data.map((each: string) => {
                return {
                  label: each,
                  value: each,
                };
              });
            }}
          />
          // </div>
        );
      },
      render: (_: string[], record: any) => {
        return record.tags.map((tag: any, i: number) => {
          return <Tag key={`tag-${i}`}>{tag}</Tag>;
        });
      },
    },
    {
      title: "备注",
      dataIndex: "note",
      // width: 500,
      hideInSearch: true,
      render: (note: string, records: any) => {
        return (
          <div
            style={{
              whiteSpace: "pre-wrap",
              fontSize: 12,
            }}
          >
            {note}
          </div>
        );
      },
    },
    {
      title: "类型",
      dataIndex: "type",
      // width: 130,
      render: (type: string, records: any) => {
        return (
          <Space>
            <Tag color={"blue"}>{type}</Tag>
          </Space>
        );
      },
      hideInSearch: true,
    },
    {
      title: "socks 链接",
      dataIndex: "socksRule",
      width: 90,
      hideInSearch: true,

      render: (record: any, records: any) => {
        if (records.socksRule) {
          return (
            <a
              onClick={() => {
                copyToClipboard(records.socksRule);
              }}
            >
              复制
            </a>
          );
        } else {
          return "-";
        }
      },
    },
    {
      title: "clash 订阅",
      width: 90,
      hideInSearch: true,

      render: (record: any, records: any) => {
        return (
          <a
            onClick={() => {
              fetchSub({
                proxyId: records._id,
                withCorp: false,
                withGroup: false,
                subType: "single",
              });
            }}
          >
            复制
          </a>
        );
      },
    },
    {
      title: "上传速率",
      width: 90,
      hideInSearch: true,

      tooltip: "客户端的期望上传速率，单位 Mbps",
      dataIndex: "upload",
      render: (text: number) =>
        !!text ? <UploadSpeedTag speed={Number(text)} /> : "-",
    },
    {
      title: "下载速率",
      width: 90,
      hideInSearch: true,

      tooltip: "客户端的期望下载速率，单位 Mbps",
      dataIndex: "download",
      render: (text: number) =>
        !!text ? <DownloadSpeedTag speed={Number(text)} /> : "-",
    },
    {
      title: "延迟",
      width: 70,
      hideInSearch: true,

      tooltip: "客户端到服务器的平均延迟，单位 ms",
      dataIndex: "delay",
      render: (text: number) =>
        !!text ? <DelayTag delay={Number(text)} /> : "-",
    },
    {
      title: "启用",
      dataIndex: "enabled",
      width: 60,
      initialValue: "true",
      render: (enabled: boolean) => {
        return (
          <Tag color={enabled ? "green" : "red"}>
            {enabled ? "启用" : "禁用"}
          </Tag>
        );
      },
      renderFormItem: () => {
        return (
          // <div style={{ width: 300 }}>
          <ProFormSelect
            width={300}
            style={{ width: 300, minWidth: 300 }}
            request={async () => {
              return [{
                label: "启用",
                value: "true"
              },{
                label: "禁用",
                value: "false"
              }]
            }}
          />
          // </div>
        );
      },
    },
    {
      title: "操作",
      hideInSearch: true,
      fixed: "right",
      dataIndex: "action",
      width: 120,
      render: (record: any, records: any) => {
        return (
          <Space>
            <a
              onClick={async () => {
                Modal.info({
                  title: records.name,
                  width: "80vw",
                  // bodyStyle: {
                  //   maxHeight: "70vh",
                  //   overflow: "auto"
                  // },
                  content: (
                    <div>
                      <pre
                        style={{
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-all",
                        }}
                        className="view-detail"
                      >
                        {records.type && (
                          <>
                            <p>
                              <Typography.Text
                                copyable={{
                                  text: records.type,
                                }}
                              >
                                类型：
                              </Typography.Text>
                            </p>
                            <pre>{records.type}</pre>
                          </>
                        )}

                        <p>
                          <Typography.Text copyable={{ text: records.name }}>
                            名称：
                          </Typography.Text>
                        </p>
                        <pre>{records.name}</pre>
                        {/* <p><Typography.Text copyable={{ text: records.link }}>Hysteria 链接：</Typography.Text></p>
                  <pre>{records.link}</pre> */}
                        <p>
                          <Typography.Text
                            copyable={{ text: records.clashRule }}
                          >
                            clash 订阅：
                          </Typography.Text>
                        </p>
                        <pre>{records.clashRule}</pre>
                        {records.wireguardRule && (
                          <>
                            <p>
                              <Typography.Text
                                copyable={{ text: records.wireguardRule }}
                              >
                                wireguard 规则：
                              </Typography.Text>
                            </p>
                            <pre>{records.wireguardRule}</pre>
                          </>
                        )}
                        {records.socksRule && (
                          <>
                            <p>
                              <Typography.Text
                                copyable={{ text: records.socksRule }}
                              >
                                socks 规则：
                              </Typography.Text>
                            </p>
                            <pre>{records.socksRule}</pre>
                          </>
                        )}
                      </pre>
                    </div>
                  ),
                });
              }}
            >
              查看
            </a>
            <a
              onClick={() => {
                setCurObj(records);
                setShowEditModal(true);
              }}
            >
              编辑
            </a>
            <a
              onClick={async () => {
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
                  },
                });
              }}
            >
              删除
            </a>
            <a
              onClick={async () => {
                const { status } = await updateNode(records._id, {
                  enabled: !records.enabled,
                });
                if (status == "success") {
                  message.success("更新成功");
                  
                } else {
                  message.error("更新失败");
                }
                actionRef.current?.reload();
              }}
            >
              {records?.enabled ? "禁用" : "启用"}
            </a>
          </Space>
        );
      },
    },
  ];
  const importFromContentFn = async () => {
    const res = await importNodesFormContent(code);
    if (res.status == "success") {
      message.success("导入成功");
      setShowImportModal(false);
      actionRef.current?.reload();
    } else {
      message.error("导入失败");
    }
  };
  const setEachDelay = (id: string, delay: number) => {
    setDelayList((prev) => {
      return {
        ...prev,
        [id]: delay,
      };
    });
  };
  const pingNode = async (node: any) => {
    const host = getServerHost(node.link);
    if (host) {
      // setEachDelay(node._id, 0);
      try {
        const delay = await ping(host);
        setEachDelay(node._id, delay as number);
      } catch (err) {
        setEachDelay(node._id, 999);
      }
    } else {
      setEachDelay(node._id, 999);
    }
  };
  const pingNodes = async (nodes: any) => {
    for (const each of nodes) {
      pingNode(each);
    }
  };

  const onEditNodeInfoBatch = async (
    download: string,
    upload: string,
    delay: string,
    note: string
  ) => {
    await batchEditNode({
      ids: sel,
      download,
      upload,
      delay,
      note,
    });
    actionRef.current?.reload();
    return true;
  };
  const onEditTagBatch = async (type: string, name: string) => {
    await batchEditTags({
      ids: sel,
      type,
      name,
    });
    actionRef.current?.reload();
    return true;
  };
  const onDeleteBatch = async () => {
    await batchDeleteNode({
      ids: sel,
    });
    actionRef.current?.reload();
    return true;
  };

  return (
    <div>
      <Modal
        footer={null}
        open={showImportModal}
        onCancel={() => {
          setShowImportModal(false);
        }}
        width={"80vw"}
        style={{
          height: "85vh",
        }}
        bodyStyle={{
          height: "calc(85vh - 55px)",
        }}
      >
        <div
          style={{
            marginBottom: 12,
            display: "flex",
            justifyContent: "end",
            marginRight: 12,
          }}
        >
          <Space>
            <Button type={"primary"} onClick={importFromContentFn}>
              导入
            </Button>
          </Space>
        </div>
        <YamlEditor code={code} onChange={setCode} />
      </Modal>
      <ModalForm
        initialValues={showEditModal ? curObj : undefined}
        title={showEditModal ? "编辑" : "新增"}
        open={showCreateModal || showEditModal}
        modalProps={{
          destroyOnClose: true,
        }}
        syncToInitialValues={false}
        onOpenChange={(open) => {
          if (!open) setCurObj({});
          if (showCreateModal) {
            setShowCreateModal(open);
          }
          if (showEditModal) {
            setShowEditModal(open);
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
              setCurObj({});
              return true;
            } else {
              message.error("编辑失败");
              setCurObj({});
              return false;
            }
          }
        }}
      >
        <ProFormText
          name="name"
          label="名称"
          placeholder="请输入名称"
          rules={[
            {
              required: true,
              message: "请输入名称!",
            },
          ]}
        />
        <ProFormSelect
          label="标签"
          name={"tags"}
          mode="tags"
          request={async () => {
            const { data } = await getAllTags();
            return data.map((each: string) => {
              return {
                label: each,
                value: each,
              };
            });
          }}
        />
        <ProFormTextArea name="note" label="备注" placeholder="请输入备注" />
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
          name="clashRule"
          label="clash 规则"
          placeholder="请输入 clash 规则"
          fieldProps={{
            autoSize: {
              minRows: 10,
              maxRows: 20,
            },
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
          persistenceKey: "proxiesColumns",
        }}
        headerTitle="节点管理"
        pagination={{
          hideOnSinglePage: true,
        }}
        scroll={{ x: 1200 }}
        // search={false}
        actionRef={actionRef}
        columns={columns as any}
        toolBarRender={(action) => {
          return [
            <Space>
              {sel.length ? (
                <Button
                  onClick={() => {
                    Modal.info({
                      content: (
                        <div>
                          <ProForm
                            onFinish={async (vals: any) => {
                              console.log("vaa", vals);
                              if (!sel.length) {
                                message.error("先选中，再操作");
                                return false;
                              }
                              return await onEditNodeInfoBatch(
                                vals.download,
                                vals.upload,
                                vals.delay,
                                vals.note
                              );
                            }}
                          >
                            <ProFormText
                              name="download"
                              label="下载速度 Mbps"
                            />
                            <ProFormText name="upload" label="上传速度 Mbps" />
                            <ProFormText name="delay" label="延迟 ms" />
                            <ProFormTextArea name="note" label="备注" />
                          </ProForm>
                        </div>
                      ),
                    });
                  }}
                >
                  批量编辑信息
                </Button>
              ) : null}
              {sel.length ? (
                <Button
                  onClick={() => {
                    if (!sel.length) {
                      message.error("先选中，再操作");
                      return false;
                    }
                    Modal.confirm({
                      title: "确认删除",
                      onOk: async () => {
                        return await onDeleteBatch();
                      },
                    });
                  }}
                >
                  批量删除
                </Button>
              ) : null}

              {sel.length ? (
                <Button
                  onClick={() => {
                    Modal.info({
                      content: (
                        <div>
                          <ProForm
                            initialValues={{ type: "add" }}
                            onFinish={async (vals: any) => {
                              console.log("vaa", vals);
                              if (!sel.length) {
                                message.error("先选中，再操作");
                                return false;
                              }

                              return await onEditTagBatch(vals.type, vals.name);
                            }}
                          >
                            <ProFormSelect
                              label="模式"
                              name="type"
                              options={[
                                { label: "增加", value: "add" },
                                { label: "删除", value: "delete" },
                              ]}
                            />
                            <ProFormText name="name" label="标签" />
                          </ProForm>
                        </div>
                      ),
                    });
                  }}
                >
                  批量编辑标签
                </Button>
              ) : null}
              <Button
                type={"primary"}
                onClick={() => {
                  setShowImportModal(true);
                }}
              >
                导入
              </Button>
              <Button
                type="primary"
                onClick={() => {
                  setShowCreateModal(true);
                }}
              >
                新增
              </Button>
            </Space>,
          ];
        }}
        rowSelection={{
          fixed: true,
          preserveSelectedRowKeys: true,
          onChange: (selss: any) => {
            setSel(selss);
          },
        }}
        request={async (params) => {
          console.log("pa", params);
          if (params.enabled == undefined) {
            params.enabled = "true"
          }
          const { data } = await getNodes();
          // pingNodes(data);
          let result: any = data;
          if (params?.name && params?.name != "") {
            result = data.filter((item: any) => {
              return item.name.includes(params?.name);
            });
          }
          if (params?.tags && params?.tags.length > 0) {
            result = data.filter((item: any) => {
              return params?.tags.some((tag: any) =>
                item.tags.some((ttag: any) => ttag.includes(tag))
              );
            });
          }

          if (params?.enabled ) {
            if (params?.enabled == "true") {
              result = data.filter((item: any) => {
                return item?.enabled != false
              });
            } else if (params?.enabled == "false") {
              result = data.filter((item: any) => {
                return item?.enabled === false
              });
            }

          }

          return {
            data: result,
            success: true,
            total: data.length,
          };
        }}
      />
    </div>
  );
}
