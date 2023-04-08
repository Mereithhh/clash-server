import { ProForm, ProFormDigit } from "@ant-design/pro-components"
import { Button, Card, Space, message } from "antd"
import { getConfigByType, updateConfigByType } from "../../../utils/api"
import { useEffect } from "react";

export const ConfigTab = () => {
  const [form] = ProForm.useForm();
  const reload = async () => {
    const { data } = await getConfigByType("urlTestConfig")
    form.setFieldsValue(data)
  }
  useEffect(() => {
    reload();
  }, [])
  return <Card title="延迟策略设置" extra={<Space><Button type="primary" onClick={() => form.submit()}>保存</Button><Button onClick={() => reload()}>刷新</Button></ Space>}>
    <ProForm
      form={form}
      onFinish={async (vals) => {
        await updateConfigByType("urlTestConfig", vals)
        message.success("更新成功")
        reload();
      }}
    >
      <ProFormDigit label="测试间隔（s）" name="interval" tooltip="控制 url-test 和 fallback 类型的分组，每隔多少秒进行一次延迟/连通性检测。" />
      <ProFormDigit label="容忍延迟（ms）" name="tolerance" tooltip="控制 url-test 类型的分组，延迟差值至少达到多少毫秒后才自动切换到新节点。" />

    </ProForm>
  </Card>
}