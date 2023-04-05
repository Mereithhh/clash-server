import Editor from "react-simple-code-editor";
export default function YamlEditor({ code, onChange }: { code: string, onChange: (v: string) => void }) {
  return (
    <Editor
      value={code}
      onValueChange={onChange}
      highlight={code => code}
      padding={10}
      style={{
        fontFamily: '"Fira code", "Fira Mono", monospace',
        fontSize: 12,
      }}
    />
  );
}