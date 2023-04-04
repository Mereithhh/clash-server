import { ModalForm, ProFormTextArea } from "@ant-design/pro-components"
import { Modal, message } from "antd";
import qrcode from "qrcode";
export const QRCodeModal = ({ show, setShow }: { show: boolean, setShow: (s: boolean) => void }) => {
  return <ModalForm modalProps={{
    destroyOnClose: true,
    width: '450px'
  }} open={show} onOpenChange={(s) => { setShow(s) }} onFinish={async (vals) => {
    qrcode.toDataURL(vals.input, (err, url) => {
      if (err) {
        message.error(err.message)
      } else {
        console.log(url);
        // 全屏幕展示图片
        Modal.info({
          title: "二维码",
          width: '320px',
          content: <img src={url} width={200} height={200} />,
          centered: true,
          maskClosable: true,
          footer: null,
        })

      }
    });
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