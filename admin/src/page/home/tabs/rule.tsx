import { ModalForm, ProFormText, ProTable } from "@ant-design/pro-components";
import { addRule, deleteRule, getRule, updateRule } from "../../../utils/api";
import { Button, Modal, Space, Tag, message } from "antd";
import { useRef, useState } from "react";

export default function RuleTab() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const [curObj, setCurObj] = useState<any>({});


  const actionRef: any = useRef();
  const columns = [
    {
      title: "ID",
      dataIndex: "_id",
      width: 250
    }, {
      title: "内容",
      dataIndex: "content",
      render: (type: string) => {
        const arr = type.split(",");
        const colors: any = {
          0: "blue",
          1: "green",
          2: "purple"
        }
        return arr.map((a, i) => {
          return <Tag color={colors[i]} key={`content-${i}`}>{a}</Tag>
        })
      }
    }, {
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
                const { status } = await deleteRule(record._id);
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
      headerTitle="规则列表（自定义订阅不生效）"
      columnsState={{
        persistenceType: "localStorage",
        persistenceKey: "ruleColumns"
      }}
      rowKey={"_id"}
      search={false} pagination={{
        hideOnSinglePage: true
      }} actionRef={actionRef} columns={columns as any}
      toolBarRender={() => {
        return [<Button key="addRule" type="primary" onClick={() => setShowAddModal
          (true)}>新增</Button>]
      }}
      request={async () => {
        const { data, status } = await getRule();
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
          const { status } = await addRule(vals)
          if (status == "success") {
            message.success("添加成功");
            actionRef.current.reload();
            return true;
          } else {
            message.error("添加失败");
            return false;
          }
        } else {
          const { status } = await updateRule(curObj._id, vals);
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
      <ProFormText name="content" required tooltip="一次写一个" label="规则内容" rules={[{ required: true, message: "请填写规则" }]} />
    </ModalForm>
  </>
}