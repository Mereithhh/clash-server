import { ModalForm, ProFormText, ProTable } from "@ant-design/pro-components";
import { addPlane, deletePlane, getPlanes, updatePlane } from "../../../utils/api";
import { Button, Modal, Space, message } from "antd";
import { useRef, useState } from "react";
import { copyToClipboard } from "../../../utils/copy";

export default function PlaneTab() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [curObj, setCurObj] = useState<any>({})
  const actionRef: any = useRef();
  const columns = [
    {
      title: "ID",
      dataIndex: "_id",
      width: 250
    }, {
      title: "名称",
      dataIndex: "name"
    }, {
      title: "链接",
      dataIndex: "link",
      render: (text: string) => {
        return <a onClick={() => copyToClipboard(text)}>{text} </a>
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
                const { status } = await deletePlane(record._id);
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
        persistenceKey: "planeColumns"
      }}
      headerTitle="机场管理（自定义订阅不生效）"
      rowKey={"_id"}
      search={false} pagination={{
        hideOnSinglePage: true
      }} actionRef={actionRef} columns={columns as any}
      toolBarRender={() => {
        return [<Button key="addPlane" type="primary" onClick={() => setShowAddModal
          (true)}>新增</Button>]
      }}
      request={async () => {
        const { data, status } = await getPlanes();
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
          const { status } = await addPlane(vals);
          if (status == "success") {
            message.success("添加成功");
            actionRef.current.reload();
            return true;
          } else {
            message.error("添加失败");
            return false;
          }
        } else {
          const { status } = await updatePlane(curObj._id, vals);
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
      <ProFormText name="link" required label="订阅链接" rules={[{ required: true, message: "请填写订阅链接" }]} />
    </ModalForm>
  </>
}