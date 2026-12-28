import { useState } from 'react';
import { Copy, Check, Terminal } from 'lucide-react';
import './LessonReader.css';

function CodeExample({ example }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(example.code);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
      setCopied(false);
    }
  }

  return (
    <div className="lesson-code-example">

      <h4>{example.title}</h4>

      <div className="lesson-code-block">

        <div className="lesson-code-header">
          <span>{example.language}</span>

          <button
            type="button"
            className="lesson-copy-button"
            onClick={handleCopy}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'Copied!' : 'Copy code'}
          </button>
        </div>

        <pre>
          <code>{example.code}</code>
        </pre>

      </div>

      {copyError && (
        <p role="alert" className="lesson-copy-error">
          Unable to copy automatically. Please select and copy the code.
        </p>
      )}

      {example.expected_output && (
        <div className="lesson-output">

          <div className="lesson-output-heading">
            <Terminal size={17} />
            <strong>Expected output</strong>
          </div>

          <pre>{example.expected_output}</pre>

        </div>
      )}

      <div className="lesson-code-explanation">
        <h4>How it works</h4>
        <p>{example.explanation}</p>
      </div>

    </div>
  );
}

export default CodeExample;