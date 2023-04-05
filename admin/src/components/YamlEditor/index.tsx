import { Input } from "antd";

export default function YamlEditor({ code, onChange }: { code: string, onChange: (v: string) => void }) {
  return (
    <Input.TextArea value={code} onChange={(e) => onChange(e.target.value)} autoSize={{ minRows: 15, maxRows: 15, }} />
  );
}