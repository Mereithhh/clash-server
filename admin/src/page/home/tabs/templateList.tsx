import { useEffect, useRef, useState } from "react";
import YamlEditor from "../../../components/YamlEditor";
import { Button, Modal, Space, Tag, message } from "antd";
import {
  createTemplate,
  deleteTemplate,
  getAllTemplate,
  getTemplate,
  updateTemplate,
} from "../../../utils/api";
import {
  ModalForm,
  ProFormSelect,
  ProFormText,
  ProTable,
} from "@ant-design/pro-components";
import { copyToClipboard } from "../../../utils/copy";

export default function TemplateListTab() {
  const actionRef = useRef<any>();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [currTemplate, setCurrTemplate] = useState<any>(null);
  const [currContent, setCurrContent] = useState<any>("");
  const [currId, setCurrId] = useState<any>("");
  const [showEditContentModal, setShowEditContentModal] = useState(false);

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key.toLowerCase() == "s") {
      if (ev.ctrlKey || ev.metaKey) {
        ev.preventDefault();
        saveContent();
      }
    }
  };
  const reload = () => {
    actionRef?.current?.reload();
  };

  const saveContent = async () => {
    await updateTemplate(currId, { content: currContent });
    message.success("更新成功！");
    reload();
  };
  return (
    <>
      <ModalForm
        initialValues={currTemplate ? currTemplate : undefined}
        modalProps={{
          destroyOnClose: true,
        }}
        open={showCreateModal}
        onOpenChange={(open) => {
          setShowCreateModal(open);
        }}
        onFinish={async (vals) => {
          if (currTemplate) {
            console.log("updateTemplate", vals);
            const res = await updateTemplate(currTemplate._id, vals);
            if (res.status == "success") {
              message.success("更新成功");
              setShowCreateModal(false);
              actionRef.current?.reload();
              setCurrTemplate(null);
              return true;
            } else {
              message.error("更新失败");
              setCurrTemplate(null);
              return false;
            }
          } else {
            console.log("createTemplate", vals);
            const res = await createTemplate(vals);
            if (res.status == "success") {
              message.success("创建成功");
              setShowCreateModal(false);
              actionRef.current?.reload();
              return true;
            } else {
              message.error("创建失败");
              return false;
            }
          }
        }}
      >
        <ProFormText
          label="名称"
          name="name"
          required
          rules={[{ required: true, message: "这是必填项" }]}
        />
        <ProFormText label={"描述"} name="desc" rules={[{ required: true, message: "这是必填项" }]} />
        <ProFormSelect
          label="订阅类型"
          name="type"
          required
          rules={[{ required: true, message: "这是必填项" }]}
          options={[
            {
              label: "clash",
              value: "clash",
            },
            {
              label: "stash",
              value: "stash",
            },
          ]}
        />
        <ProFormText
          label="主选择器分组名"
          name="baseGroupName"
          placeholder="默认: PROXY"
          tooltip="生成订阅时的主选择器分组名称，留空则默认为 PROXY"
        />
        <ProFormText
          label="自动测速分组名"
          name="autoTestGroupName"
          placeholder="默认: ♻️自动测速"
          tooltip="生成订阅时的自动测速分组名称，留空则默认为 ♻️自动测速"
        />
      </ModalForm>

      <Modal
        open={showEditContentModal}
        onCancel={() => {
          setShowEditContentModal(false);
        }}
        footer={null}
        width={'80vw'}
        style={{
          height: "85vh",
        }}
        bodyStyle={{
          height: "calc(85vh - 55px)",
        }}
      >
        <div style={{ marginBottom: 12,display:"flex",justifyContent:"end", marginRight: 20 }}>
          <Space align="end">
            <Button onClick={() => reload()}>刷新</Button>
            <Button
              type="primary"
              onClick={async () => {
                saveContent();
              }}
            >保存</Button>
          </Space>
        </div>
        <YamlEditor code={currContent} onChange={setCurrContent} />
      </Modal>

      <ProTable
        rowKey={"_id"}
        columnsState={{
          persistenceType: "localStorage",
          persistenceKey: "templateColumns",
        }}
        headerTitle="节点管理"
        pagination={{
          hideOnSinglePage: true,
        }}
        search={false}
        actionRef={actionRef}
        columns={
          [
            {
              dataIndex: "_id",
              title: "ID",
              width: 200,
            },
            {
              title: "名称",
              dataIndex: "name",
              render: (name: string, _: any) => {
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
              title:"描述",
              dataIndex: "desc",
              render: (name: string, _: any) => {
                return (
                  <span
                    onClick={() => {
                      copyToClipboard(name);
                    }}
                  >
                    {name}
                  </span>
                );
              },
            },
            {
              title: "类型",
              width: 100,
              dataIndex: "type",
              render: (type: string) => {
                const map: any = {
                  clash: "green",
                  stash: "blue",
                };
                return <Tag color={map[type] || "gray"}>{type}</Tag>;
              },
            },
            {
              title: "操作",
              width: 200,
              render: (record: any, records: any) => {
                return (
                  <Space>
                    <a
                      onClick={() => {
                        setCurrTemplate(records);
                        setShowCreateModal(true);
                      }}
                    >
                      信息
                    </a>
                    <a
                      onClick={() => {
                        setCurrContent(records.content);
                        setCurrId(records._id);
                        setShowEditContentModal(true);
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
                            const { status } = await deleteTemplate(id);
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
                  </Space>
                );
              },
            },
          ] as any
        }
        toolBarRender={(action) => {
          return [
            <Space>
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
        request={async () => {
          const { data } = await getAllTemplate();
          // pingNodes(data);
          return {
            data: data,
            success: true,
            total: data.length,
          };
        }}
      />
    </>
  );
}
