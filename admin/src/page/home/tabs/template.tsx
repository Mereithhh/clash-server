import { useRef, useState } from "react";
import YamlEditor from "../../../components/YamlEditor";

export default function TemplateTab() {
  const [code, setCode] = useState("")
  const [curObj, setCurObj] = useState<any>({});
  return <>
    <YamlEditor code={code} onChange={setCode} />
  </>
}