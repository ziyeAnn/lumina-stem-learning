import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';

loader.config({ monaco });

export default function CodeEditor({ value, onChange, onRun }) {
  return (
    <Editor
      height="100%"
      language="python"
      theme="light"
      value={value}
      onChange={value => onChange(value || '')}
      onMount={editor => {
        editor.addCommand(
          monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter,
          () => onRun(),
        );
      }}
      options={{
        fontSize: 14,
        fontFamily: "'SFMono-Regular', Consolas, monospace",
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        padding: { top: 18 },
        tabSize: 4,
        smoothScrolling: true,
      }}
    />
  );
}
