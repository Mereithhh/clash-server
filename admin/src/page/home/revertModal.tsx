import { ModalForm, ProFormTextArea } from "@ant-design/pro-components"
import { Modal } from "antd";
import { revertByClashString } from "../../utils/revert";
export const RevertModal = ({ show, setShow }: { show: boolean, setShow: (s: boolean) => void }) => {
  return <ModalForm
    title="根据 clash 配置反向计算延迟和上下行速度"
    modalProps={{
      destroyOnClose: true,
      width: '450px'
    }} open={show} onOpenChange={(s) => { setShow(s) }} onFinish={async (vals) => {
      const input = vals.input;
      const { delay, upload, download } = revertByClashString(input);
      Modal.info({
        title: "计算结果",
        width: '320px',
        content: <div>
          <p>延迟：{delay}ms</p>
          <p>上行速度：{upload}Mbps</p>
          <p>下行速度：{download}Mbps</p>
        </div>,
        centered: true,
        maskClosable: true,
        footer: null,
      })
      return true;
    }} >
    <ProFormTextArea fieldProps={{
      autoSize: {
        minRows: 10,
        maxRows: 20
      }
    }} label="输入" name="input" required rules={[{ required: true, message: "这是必填项" }]} />
  </ModalForm>
}