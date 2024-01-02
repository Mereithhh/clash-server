import AceEditor from 'react-ace';
import 'ace-builds/src-noconflict/theme-github';// monokai的主题样式
import 'ace-builds/src-noconflict/mode-yaml'
import 'ace-builds/src-noconflict/snippets/yaml'
import 'ace-builds/src-noconflict/ext-language_tools'; // 代码联想
export default function YamlEditor({ code, onChange }: { code: string, onChange: (v: string) => void }) {
  return (
    <AceEditor
      mode='yaml'
      theme="github"
      name="app_code_editor"
      fontSize={14}
      showPrintMargin
      height="calc(85vh - 100px)"
      width="100%"
      showGutter
      onChange={value => {
        onChange(value)
      }}
      value={code}
      wrapEnabled
      highlightActiveLine  //突出活动线
      enableSnippets  //启用代码段
      setOptions={{
        enableBasicAutocompletion: true,   //启用基本自动完成功能
        enableLiveAutocompletion: true,   //启用实时自动完成功能 （比如：智能代码提示）
        enableSnippets: true,  //启用代码段
        showLineNumbers: true,
        tabSize: 2,
      }}
    />
  );
}