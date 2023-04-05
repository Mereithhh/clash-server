import { useEffect, useRef, useState } from "react";
import YamlEditor from "../../../components/YamlEditor";
import { Button, Space, message } from "antd";
import { getTemplate, updateTemplate } from "../../../utils/api";

export default function HomeTemplateTab() {
  const [code, setCode] = useState("")
  const [id, setId] = useState("")
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [id])
  const onKeyDown = (ev: KeyboardEvent) => {

    if (ev.key.toLowerCase() == "s") {
      if (ev.ctrlKey || ev.metaKey) {
        ev.preventDefault();
        save();
      }
    }
  }
  const reload = async () => {
    const { data } = await getTemplate('home');
    setId(data._id);
    setCode(data.content)
  }
  useEffect(() => {
    reload()
  }, [])
  const save = async () => {
    await updateTemplate(id, { content: code })
    message.success("更新成功！")
    reload()
  }
  return <>
    <div style={{
      width: "100%",
      display: "flex",
      justifyContent: "end",
      marginBottom: "24px"
    }}>
      <Space>
        <Button onClick={() => reload()}>刷新</Button>
        <Button type="primary" onClick={async () => {
          save()
        }}>保存</Button>
      </Space>
    </div>
    <YamlEditor code={code} onChange={setCode} />
  </>
}